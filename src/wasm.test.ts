// Smoke test of the built DocSpec package in src/wasm: a new tag must still produce blocks.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { convert, initSync } from './wasm/docspec_wasm.js'

initSync({ module: readFileSync(new URL('./wasm/docspec_wasm_bg.wasm', import.meta.url)) })

function toBlocks(text: string, from: string): unknown {
  return JSON.parse(new TextDecoder().decode(convert(new TextEncoder().encode(text), from, 'blocknote')))
}

test('Markdown converts to a list of BlockNote blocks', () => {
  const blocks = toBlocks('# Hi', 'markdown')
  assert.ok(Array.isArray(blocks))
  assert.equal(blocks[0].type, 'heading')
})

test('an empty document converts to an empty list', () => {
  assert.deepEqual(toBlocks('', 'markdown'), [])
})

test('input that is not a DOCX file throws', () => {
  assert.throws(() => convert(new TextEncoder().encode('not a zip'), 'docx', 'blocknote'))
})
