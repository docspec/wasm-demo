import '@blocknote/core/fonts/inter.css'
import { BlockNoteView } from '@blocknote/mantine'
import '@blocknote/mantine/style.css'
import { useCreateBlockNote } from '@blocknote/react'
import { type DragEvent, useRef, useState } from 'react'
import { ACCEPT, importFile } from './convert'

type Status = { kind: 'idle' | 'busy' | 'done' | 'error'; text: string }

const IDLE: Status = { kind: 'idle', text: 'Drop a DOCX, ODT, Markdown or HTML file, or choose one.' }

export default function App() {
  const editor = useCreateBlockNote()
  const [status, setStatus] = useState<Status>(IDLE)
  const [dragging, setDragging] = useState(false)
  // Counts imports, so a file that finishes after a newer one was chosen is not shown.
  const latest = useRef(0)

  async function load(file: File | undefined) {
    if (!file) return
    const call = ++latest.current
    setStatus({ kind: 'busy', text: `Converting ${file.name}…` })
    try {
      const { blocks, ms, from } = await importFile(file)
      if (call !== latest.current) return
      // BlockNote needs at least one block.
      editor.replaceBlocks(editor.document, blocks.length ? blocks : [{ type: 'paragraph' }])
      const count = `${blocks.length} ${blocks.length === 1 ? 'block' : 'blocks'}`
      setStatus({
        kind: 'done',
        text: `${file.name} (${from}): ${count} in ${ms.toFixed(1)} ms, converted on this device.`,
      })
    } catch (error) {
      if (call !== latest.current) return
      setStatus({ kind: 'error', text: error instanceof Error ? error.message : String(error) })
    }
  }

  function onDrop(event: DragEvent) {
    event.preventDefault()
    setDragging(false)
    void load(event.dataTransfer.files[0])
  }

  return (
    <main
      className={dragging ? 'dragging' : undefined}
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
    >
      <header>
        <h1>DocSpec in the browser</h1>
        <p>
          Import a document into the editor. The conversion runs in WebAssembly in this tab; the file is never
          uploaded.
        </p>
        <div className="toolbar">
          <label className="button">
            Choose a file
            <input
              type="file"
              accept={ACCEPT}
              onChange={(event) => {
                void load(event.target.files?.[0])
                event.target.value = ''
              }}
            />
          </label>
          <output className={status.kind} aria-live="polite">
            {status.text}
          </output>
        </div>
      </header>
      <BlockNoteView editor={editor} theme="light" />
    </main>
  )
}
