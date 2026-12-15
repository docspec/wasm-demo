// Browser smoke test of the built site in dist/: run `npm run build` first.
// CHROME_PATH names the browser; without it the installed Chrome is used.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { after, before, test } from 'node:test'
import { chromium } from 'playwright-core'

const dist = new URL('../dist/', import.meta.url).pathname
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.wasm': 'application/wasm',
}
const markdown = { name: 'a.md', mimeType: 'text/markdown', buffer: Buffer.from('# Imported\n') }

let browser
before(async () => {
  const path = process.env.CHROME_PATH
  browser = await chromium.launch(path ? { executablePath: path } : { channel: 'chrome' })
})
after(() => browser.close())

/** Opens the site, served from dist/ without a server. `block` matches requests that fail. */
async function open({ block } = {}) {
  const page = await browser.newPage()
  await page.route('http://demo.test/**', async (route) => {
    const path = new URL(route.request().url()).pathname
    if (block?.test(path)) return route.abort()
    const file = join(dist, path === '/' ? 'index.html' : path)
    await route.fulfill({ body: await readFile(file), contentType: types[extname(file)] })
  })
  await page.goto('http://demo.test/')
  await page.waitForSelector(block ? '[role=alert]' : '.bn-editor')
  return page
}

/** Waits for the import to finish and returns the status line's kind and text. */
async function status(page) {
  await page.waitForFunction(() => !document.querySelector('output')?.classList.contains('busy'))
  return { kind: await page.getAttribute('output', 'class'), text: await page.textContent('output') }
}

test('a chosen file is shown in the editor', async () => {
  const page = await open()
  await page.setInputFiles('input[type=file]', markdown)
  assert.equal((await status(page)).kind, 'done')
  assert.equal(await page.innerText('.bn-editor h1'), 'Imported')
})

test('a file dropped on the editor text is imported', async () => {
  const page = await open()
  await page.evaluate(() => {
    const data = new DataTransfer()
    data.items.add(new File(['# Dropped\n'], 'dropped.md', { type: 'text/markdown' }))
    const target = document.querySelector('.bn-block-content')
    for (const type of ['dragenter', 'dragover', 'drop'])
      target.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: data }))
  })
  assert.equal((await status(page)).kind, 'done')
  assert.equal(await page.innerText('.bn-editor h1'), 'Dropped')
})

test('a file chosen when the editor could not load is refused', async () => {
  const page = await open({ block: /\/Editor-.*\.js$/ })
  await page.setInputFiles('input[type=file]', markdown)
  const { kind, text } = await status(page)
  assert.equal(kind, 'error')
  assert.match(text, /could not be loaded, so the file cannot be shown/)
})

test('edits survive the page re-rendering', async () => {
  const page = await open()
  await page.setInputFiles('input[type=file]', markdown)
  assert.equal((await status(page)).kind, 'done')
  await page.click('.bn-editor h1')
  await page.keyboard.press('End')
  await page.keyboard.type(' plus my edit')
  // Dragging over the page re-renders it to show the drop outline.
  await page.dispatchEvent('main', 'dragover')
  await page.waitForTimeout(300)
  assert.equal(await page.innerText('.bn-editor h1'), 'Imported plus my edit')
})
