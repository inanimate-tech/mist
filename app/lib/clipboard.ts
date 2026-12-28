import { Fragment, Slice, type ResolvedPos } from "@tiptap/pm/model";

export function parseClipboardText(text: string, context: ResolvedPos): Slice {
  const { schema } = context.doc.type;
  const marks = context.marks();
  // ProseMirror's default parser collapses consecutive line breaks.
  const paragraphs = text.split(/\r\n?|\n/).map((line) =>
    schema.nodes.paragraph.create(null, line ? schema.text(line, marks) : null),
  );
  return Slice.maxOpen(Fragment.fromArray(paragraphs));
}
