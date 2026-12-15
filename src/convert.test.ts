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
  // The query gives this test its own copy of the module, and so its own worker.
  const fresh = await import('./convert.ts?fails-early')
  answer = () => {}
  workers.at(-1)?.dispatchEvent(Object.assign(new Event('error'), { message: 'no script' }))
  await assert.rejects(fresh.importFile(new File(['A'], 'a.md')), { message: 'no script' })
  await assert.rejects(fresh.importFile(new File(['B'], 'b.md')), { message: 'no script' })
})

// Last: the error leaves the shared worker failed for good.
test('a worker error rejects the import in flight and every later one', async () => {
  answer = (worker) => worker.dispatchEvent(Object.assign(new Event('error'), { message: 'boom' }))
  await assert.rejects(importFile(new File(['A'], 'a.md')), { message: 'boom' })

  answer = () => {}
  await assert.rejects(importFile(new File(['B'], 'b.md')), { message: 'boom' })
})
