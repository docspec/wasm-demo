import type { PartialBlock } from '@blocknote/core'
import type { ConvertRequest, ConvertResponse } from './convert.worker'

/** File extension to DocSpec input format name. */
const FORMATS: Record<string, string> = {
  docx: 'docx',
  odt: 'odt',
  md: 'markdown',
  markdown: 'markdown',
  html: 'html',
  htm: 'html',
}

export const ACCEPT = Object.keys(FORMATS)
  .map((extension) => `.${extension}`)
  .join(',')

let worker: Worker | undefined

// The worker catches everything while converting, so an error event means it never started.
// It can fire before any file is chosen and is not repeated, so it is remembered here.
let failed: Error | undefined

/** Starts the worker, which downloads the converter. Does nothing when it is already running. */
export function startWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('./convert.worker.ts', import.meta.url), { type: 'module' })
    worker.addEventListener('error', (event) => {
      failed = new Error(event.message || 'The converter could not be started.')
    })
  }
  return worker
}

export type Imported = { blocks: PartialBlock[]; ms: number; from: string }

// The worker answers without saying which request it is answering, so requests take turns.
let queue: Promise<unknown> = Promise.resolve()

/** Converts a file to BlockNote blocks on this device. One conversion at a time. */
export async function importFile(file: File): Promise<Imported> {
  // A name without a dot has no extension: a file called "docx" is not a DOCX file.
  const extension = file.name.includes('.') ? (file.name.split('.').pop() ?? '').toLowerCase() : ''
  // Own keys only: "constructor" and "__proto__" are on every object.
  const from = Object.hasOwn(FORMATS, extension) ? FORMATS[extension] : undefined
  if (!from) {
    const problem = extension
      ? `Unsupported file type ".${extension}"`
      : `"${file.name}" has no file extension`
    throw new Error(`${problem}. Use ${ACCEPT.replaceAll(',', ', ')}.`)
  }
  const bytes = new Uint8Array(await file.arrayBuffer())
  const worker = startWorker()
  const run = () =>
    new Promise<ConvertResponse>((resolve, reject) => {
      if (failed) {
        reject(failed)
        return
      }
      // Aborting removes both listeners, whichever of them fired.
      const settled = new AbortController()
      const { signal } = settled
      const onMessage = (event: MessageEvent<ConvertResponse>) => {
        settled.abort()
        resolve(event.data)
      }
      // The listener added in `startWorker` came first, so it has set `failed` by now.
      const onError = () => {
        settled.abort()
        reject(failed)
      }
      worker.addEventListener('message', onMessage, { signal })
      worker.addEventListener('error', onError, { signal })
      worker.postMessage({ bytes, from } satisfies ConvertRequest, [bytes.buffer])
    })
  // Runs after the request before it has settled, whether that one worked or not.
  const response = await (queue = queue.then(run, run))
  if (!response.ok) {
    throw new Error(response.error)
  }
  let blocks: unknown
  try {
    blocks = JSON.parse(response.json)
  } catch {
    throw new Error('DocSpec returned output that is not valid JSON')
  }
  if (!Array.isArray(blocks)) {
    throw new Error('DocSpec returned something other than a list of blocks')
  }
  // Only the list is checked; a block the editor rejects fails when it is inserted.
  return { blocks: blocks as PartialBlock[], ms: response.ms, from }
}
