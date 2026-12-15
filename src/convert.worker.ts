// Runs DocSpec off the main thread: convert() is synchronous.
import init, { convert } from './wasm/docspec_wasm.js'

export type ConvertRequest = { bytes: Uint8Array; from: string }
export type ConvertResponse =
  | { ok: true; json: string; ms: number }
  | { ok: false; error: string }

const ready = init()

self.onmessage = async ({ data }: MessageEvent<ConvertRequest>) => {
  let response: ConvertResponse
  try {
    await ready
    const start = performance.now()
    const output = convert(data.bytes, data.from, 'blocknote')
    const ms = performance.now() - start
    response = { ok: true, json: new TextDecoder().decode(output), ms }
  } catch (error) {
    response = { ok: false, error: error instanceof Error ? error.message : String(error) }
  }
  self.postMessage(response)
}
