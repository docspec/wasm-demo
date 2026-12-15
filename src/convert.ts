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

const worker = new Worker(new URL('./convert.worker.ts', import.meta.url), { type: 'module' })

export type Imported = { blocks: PartialBlock[]; ms: number; from: string }

/** Converts a file to BlockNote blocks on this device. One conversion at a time. */
export async function importFile(file: File): Promise<Imported> {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''
  const from = FORMATS[extension]
  if (!from) {
    throw new Error(`Unsupported file type ".${extension}". Use ${ACCEPT.replaceAll(',', ', ')}.`)
  }
  const bytes = new Uint8Array(await file.arrayBuffer())
  const response = await new Promise<ConvertResponse>((resolve) => {
    worker.onmessage = (event: MessageEvent<ConvertResponse>) => resolve(event.data)
    worker.postMessage({ bytes, from } satisfies ConvertRequest, [bytes.buffer])
  })
  if (!response.ok) {
    throw new Error(response.error)
  }
  const blocks: unknown = JSON.parse(response.json)
  if (!Array.isArray(blocks)) {
    throw new Error('DocSpec returned something other than a list of blocks')
  }
  // Only the list is checked; a block the editor rejects fails when it is inserted.
  return { blocks: blocks as PartialBlock[], ms: response.ms, from }
}
