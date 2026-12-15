import type { PartialBlock } from '@blocknote/core'
import { BlockNoteView } from '@blocknote/mantine'
import '@blocknote/mantine/style.css'
import { useCreateBlockNote } from '@blocknote/react'
import { useEffect } from 'react'

/** The editor. Loaded on its own because it is most of the page's script. Shows `blocks` when they change. */
export default function Editor({ blocks }: { blocks: PartialBlock[] | undefined }) {
  const editor = useCreateBlockNote()

  useEffect(() => {
    // BlockNote needs at least one block.
    if (blocks) editor.replaceBlocks(editor.document, blocks.length ? blocks : [{ type: 'paragraph' }])
  }, [editor, blocks])

  return <BlockNoteView editor={editor} theme="light" />
}
