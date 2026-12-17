import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { ConvertRequest, ConvertResponse } from './convert.worker.ts'

// Stands in for the real worker. Each test sets how a request is answered.
let answer: (worker: EventTarget, request: ConvertRequest) => void
const workers: EventTarget[] = []
globalThis.Worker = class extends EventTarget {
  constructor() {
    super()
    workers.push(this)
  }
  postMessage(request: ConvertRequest) {
    answer(this, request)
  }
} as unknown as typeof Worker

const { importFile } = await import('./convert.ts')

function reply(worker: EventTarget, data: ConvertResponse) {
  worker.dispatchEvent(new MessageEvent('message', { data }))
}

test('overlapping imports each get their own result', async () => {
  // Echoes the file's text back as one paragraph, a little later.
  answer = (worker, { bytes }) => {
    const json = JSON.stringify([{ type: 'paragraph', content: new TextDecoder().decode(bytes) }])
    setTimeout(() => reply(worker, { ok: true, json, ms: 1 }), 10)
  }
  const [a, b] = await Promise.all([importFile(new File(['A'], 'a.md')), importFile(new File(['B'], 'b.md'))])
  assert.equal(a.blocks[0].content, 'A')
  assert.equal(b.blocks[0].content, 'B')
})

test('a worker that fails before the first import rejects every import', async () => {
  // The query gives this test its own copy of the module, and so its own worker. A variable, as
  // TypeScript cannot resolve the query.
  const copy = './convert.ts?fails-early'
  const fresh = (await import(copy)) as typeof import('./convert.ts')
  answer = () => assert.fail('the worker was asked')
  // The page starts the worker once the editor has arrived, before any file is chosen.
  fresh.startWorker().dispatchEvent(Object.assign(new Event('error'), { message: 'no script' }))
  await assert.rejects(fresh.importFile(new File(['A'], 'a.md')), { message: 'no script' })
  await assert.rejects(fresh.importFile(new File(['B'], 'b.md')), { message: 'no script' })
})

test('the format follows the file extension, whatever its case', async () => {
  let from = ''
  answer = (worker, request) => {
    from = request.from
    reply(worker, { ok: true, json: '[]', ms: 1 })
  }
  for (const [name, format] of [
    ['report.DOCX', 'docx'],
    ['letter.odt', 'odt'],
    ['notes.md', 'markdown'],
    ['notes.markdown', 'markdown'],
    ['page.html', 'html'],
    ['page.htm', 'html'],
  ]) {
    assert.equal((await importFile(new File([''], name))).from, format)
    assert.equal(from, format, `${name} is sent to the worker as ${format}`)
  }
})

test('an unsupported file type is refused before the worker is asked', async () => {
  answer = () => assert.fail('the worker was asked')
  await assert.rejects(
    importFile(new File([''], 'photo.png')),
    /^Error: Unsupported file type "\.png"\. Use \.docx, /,
  )
})

test('an extension that names a property every object has is still unsupported', async () => {
  answer = () => assert.fail('the worker was asked')
  for (const extension of ['constructor', '__proto__']) {
    await assert.rejects(
      importFile(new File([''], `notes.${extension}`)),
      new RegExp(`^Error: Unsupported file type "\\.${extension}"\\. `),
    )
  }
})

test('a file name without an extension is refused as such', async () => {
  answer = () => assert.fail('the worker was asked')
  await assert.rejects(
    importFile(new File([''], 'README')),
    /^Error: "README" has no file extension\. Use \.docx, /,
  )
  // Not a DOCX file, though the whole name is a known extension.
  await assert.rejects(importFile(new File([''], 'docx')), /^Error: "docx" has no file extension\. /)
})

test('an error from the converter rejects with its message', async () => {
  const error = 'parse error: not a valid ZIP archive'
  answer = (worker) => reply(worker, { ok: false, error })
  await assert.rejects(importFile(new File(['not a zip'], 'broken.docx')), { message: error })
})

test('converter output that is not JSON rejects with a clear message', async () => {
  answer = (worker) => reply(worker, { ok: true, json: '<html>', ms: 1 })
  await assert.rejects(importFile(new File(['# Hi'], 'a.md')), {
    message: 'DocSpec returned output that is not valid JSON',
  })
})

// Last: the error leaves the shared worker failed for good.
test('a worker error rejects the import in flight and every later one', async () => {
  answer = (worker) => worker.dispatchEvent(Object.assign(new Event('error'), { message: 'boom' }))
  await assert.rejects(importFile(new File(['A'], 'a.md')), { message: 'boom' })

  answer = () => {}
  await assert.rejects(importFile(new File(['B'], 'b.md')), { message: 'boom' })
})
