import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { ConvertRequest, ConvertResponse } from './convert.worker.ts'

// Stands in for the real worker. Each test sets how a request is answered.
let answer: (worker: EventTarget, request: ConvertRequest) => void
globalThis.Worker = class extends EventTarget {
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

test('a worker error rejects the import, and the next import still runs', async () => {
  answer = (worker) => worker.dispatchEvent(Object.assign(new Event('error'), { message: 'boom' }))
  await assert.rejects(importFile(new File(['A'], 'a.md')), { message: 'boom' })

  answer = (worker) => reply(worker, { ok: true, json: '[]', ms: 1 })
  assert.deepEqual((await importFile(new File(['B'], 'b.md'))).blocks, [])
})
