import '@blocknote/core/fonts/inter.css'
import {
  Component,
  type DragEvent,
  lazy,
  type ReactNode,
  Suspense,
  useCallback,
  useRef,
  useState,
} from 'react'
import { ACCEPT, type Imported, importFile, startWorker } from './convert'

// Everything else on the page shows before the editor's script has arrived. The converter starts
// downloading only after that, so the two do not share the connection.
const Editor = lazy(() => import('./Editor.tsx').finally(startWorker))

/** Keeps the rest of the page when the editor's script does not arrive or the editor breaks. */
class EditorBoundary extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onFail()
  }

  render() {
    if (!this.state.failed) return this.props.children
    return <p role="alert">The editor could not be loaded. Reload the page to try again.</p>
  }
}

type Status = { kind: 'idle' | 'busy' | 'done' | 'error'; text: string }

const IDLE: Status = { kind: 'idle', text: 'Drop a DOCX, ODT, Markdown or HTML file, or choose one.' }

const NO_EDITOR: Status = {
  kind: 'error',
  text: 'The editor could not be loaded, so the file cannot be shown. Reload the page to try again.',
}

export default function App() {
  const [blocks, setBlocks] = useState<Imported['blocks']>()
  const [status, setStatus] = useState<Status>(IDLE)
  const [dragging, setDragging] = useState(false)
  // Counts imports, so a file that finishes after a newer one was chosen is not shown.
  const latest = useRef(0)
  // Set once the editor failed: a converted file would have nowhere to show.
  const noEditor = useRef(false)

  const showError = useCallback((error: unknown) => {
    setStatus({ kind: 'error', text: error instanceof Error ? error.message : String(error) })
  }, [])

  async function load(file: File | undefined) {
    if (!file) return
    if (noEditor.current) {
      setStatus(NO_EDITOR)
      return
    }
    const call = ++latest.current
    setStatus({ kind: 'busy', text: `Converting ${file.name}…` })
    try {
      const { blocks, ms, from } = await importFile(file)
      if (call !== latest.current) return
      // The editor can fail while the file is converting, as the converter does not wait for it.
      if (noEditor.current) {
        setStatus(NO_EDITOR)
        return
      }
      setBlocks(blocks)
      const count = `${blocks.length} ${blocks.length === 1 ? 'block' : 'blocks'}`
      setStatus({
        kind: 'done',
        text: `${file.name} (${from}): ${count} in ${ms.toFixed(1)} ms, converted on this device.`,
      })
    } catch (error) {
      if (call !== latest.current) return
      showError(error)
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
      <EditorBoundary
        onFail={() => {
          noEditor.current = true
          // A file converted just before the failure is not shown either.
          setStatus((status) => (status.kind === 'busy' || status.kind === 'done' ? NO_EDITOR : status))
        }}
      >
        <Suspense fallback={<div className="bn-container" aria-busy="true" />}>
          <Editor blocks={blocks} onError={showError} />
        </Suspense>
      </EditorBoundary>
    </main>
  )
}
