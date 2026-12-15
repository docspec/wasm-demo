import type { PartialBlock } from '@blocknote/core'
import { BlockNoteView } from '@blocknote/mantine'
import '@blocknote/mantine/style.css'
import { useCreateBlockNote } from '@blocknote/react'
import { useEffect, useEffectEvent } from 'react'

type Props = {
  blocks: PartialBlock[] | undefined
  /** Called when the editor rejects `blocks`. */
  onError: (error: unknown) => void
}

/** The editor. Loaded on its own because it is most of the page's script. Shows `blocks` when they change. */
export default function Editor({ blocks, onError }: Props) {
  const editor = useCreateBlockNote()
  // Not a dependency: a new function each render must not show the blocks again over the user's edits.
  const reportError = useEffectEvent(onError)

  useEffect(() => {
    if (!blocks) return
    try {
      // BlockNote needs at least one block.
      editor.replaceBlocks(editor.document, blocks.length ? blocks : [{ type: 'paragraph' }])
    } catch (error) {
      reportError(error)
    }
  }, [editor, blocks])

  return <BlockNoteView editor={editor} theme="light" />
}
