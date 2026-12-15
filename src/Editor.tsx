import type { PartialBlock } from '@blocknote/core'
import { BlockNoteView } from '@blocknote/mantine'
import '@blocknote/mantine/style.css'
import { useCreateBlockNote } from '@blocknote/react'
import { useEffect } from 'react'

type Props = {
  blocks: PartialBlock[] | undefined
  /** Called when the editor rejects `blocks`. Must stay the same function, or the blocks are shown again. */
  onError: (error: unknown) => void
}

/** The editor. Loaded on its own because it is most of the page's script. Shows `blocks` when they change. */
export default function Editor({ blocks, onError }: Props) {
  const editor = useCreateBlockNote()

  useEffect(() => {
    if (!blocks) return
    try {
      // BlockNote needs at least one block.
      editor.replaceBlocks(editor.document, blocks.length ? blocks : [{ type: 'paragraph' }])
    } catch (error) {
      onError(error)
    }
  }, [editor, blocks, onError])

  return <BlockNoteView editor={editor} theme="light" />
}
