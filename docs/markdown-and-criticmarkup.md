# Markdown and CriticMarkup

How MIST stores, imports, and exports document content.

## Goal

All content lives in a single markdown file: the document text, formatting, suggested edits, comments, and thread metadata. The file is the canonical format. Success means **round-tripping with no loss**: download a document, upload it again, download it again — the two downloads are identical.

## Markdown

MIST documents are plain markdown. The editor stores text as a ProseMirror document (via TipTap) and renders markdown formatting — bold, italic, code, links, headings, lists, blockquotes — as visual decorations. The underlying text retains the markdown characters (`**bold**`, `# heading`, etc.) rather than converting to rich-text nodes.

This means:

- The markdown you type is the markdown you get back on download.
- No AST conversion or lossy formatting round-trip.
- Preview mode renders the markdown to HTML using [marked](https://marked.js.org/) and sanitises it with [DOMPurify](https://github.com/cure53/DOMPurify).

### Limitations

- The editor is paragraph-based. Each line is a ProseMirror paragraph node. There is no concept of nested block structures (e.g. a list item containing a blockquote) at the editor level — these render correctly in preview but are flat paragraphs in the editor.
- No support for tables, footnotes, or extended markdown syntax.

## CriticMarkup

Suggested edits use [CriticMarkup](https://criticmarkup.com/), a plain-text convention for tracking changes in markdown files. MIST supports four of the five CriticMarkup types.

### Supported syntax

| Type | Syntax | Example |
|------|--------|---------|
| Addition | `{++ ++}` | `{++new text++}` |
| Deletion | `{-- --}` | `{--removed text--}` |
| Comment | `{>> <<}` | `{>>This needs a citation<<}` |
| Highlight | `{== ==}` | `{==highlighted passage==}` |

### Not supported

| Type | Syntax | Alternative |
|------|--------|-------------|
| Substitution | `{~~old~>new~~}` | Use `{--old--}{++new++}` |

Importing a file with substitution syntax returns a 400 error with a message explaining the alternative.

### How it works internally

CriticMarkup is stored as **ProseMirror marks** in the editor, not as literal delimiter text. The delimiters (`{++`, `++}`, etc.) are rendered as non-editable widget decorations.

- **On import** (`critic-parser.ts`): delimiters are stripped, clean text is inserted, and marks are applied at the correct positions via Yjs `format()`.
- **On export** (`critic-serializer.ts`): the serializer walks the document, finds marks, and wraps marked text in the appropriate delimiters.
- **Parsing** uses the [`critic-markup`](https://www.npmjs.com/package/critic-markup) npm package for additions, deletions, substitutions, and comments. Highlights are parsed separately (the package doesn't handle standalone highlights).

### Suggest mode

When suggest mode is active, typing and deleting produce CriticMarkup marks instead of direct edits:

- **Typing new text** applies a `criticAddition` mark.
- **Deleting text** applies a `criticDeletion` mark (the text remains visible but struck through).
- **Deleting inside an existing addition** removes the added text normally (shrinks the addition).
- **Deleting already-deleted text** is a no-op.

Mode is stored in the Yjs document state and syncs across all connected clients.

### Highlight + comment pairing

A highlight can be paired with a comment to annotate a specific passage:

```
{==highlighted text==}{>>This is the comment about the highlighted text<<}
```

The parser splits this into two adjacent marks: a highlight and a comment. The comment links to a thread (see below) while the highlight marks the passage being discussed.

### Accept and reject

Each suggestion (addition or deletion) can be accepted or rejected:

- **Accept addition**: the mark is removed, text stays.
- **Reject addition**: the text is removed.
- **Accept deletion**: the text is removed.
- **Reject deletion**: the mark is removed, text stays.

## Comments and threads

Comment threads are stored in **YAML frontmatter** under the `mist` key. The frontmatter is prepended on download and stripped on upload.

### Format

```yaml
---
mist:
  threads:
    - comment: "This needs a citation"
      highlight: "highlighted passage"
      author: "Alice"
      color: "#e06c75"
      created: "2026-04-09T12:00:00.000Z"
      resolved: false
      replies:
        - author: "Bob"
          color: "#61afef"
          text: "Added a citation to Smith 2024"
          created: "2026-04-09T12:30:00.000Z"
---

Document content with {==highlighted passage==}{>>This needs a citation<<} goes here.
```

### How threads connect to marks

Threads are matched to `criticComment` marks in the document by comparing the `comment` field in the frontmatter with the text content of the comment mark. When a highlight is present, the `highlight` field records which passage the comment refers to.

On import, threads from frontmatter are stored in a Yjs `Y.Map("threads")` for real-time sync between clients. Each thread gets an `imported-{i}` ID.

### Thread fields

| Field | Required | Description |
|-------|----------|-------------|
| `comment` | yes | The comment text (matches `{>>text<<}` in the body) |
| `highlight` | no | The highlighted passage (matches `{==text==}` in the body) |
| `author` | yes | Display name |
| `color` | yes | Author's cursor/avatar colour |
| `created` | yes | ISO 8601 timestamp |
| `resolved` | yes | Whether the thread is resolved |
| `replies` | no | Array of reply objects (author, color, text, created) |

### Standalone comments

A comment without a highlight appears as a point marker in the document:

```
Some text{>>A note about this point in the document<<} continues here.
```

### Preserving other frontmatter

Any existing YAML frontmatter keys outside `mist` are preserved through the round-trip. MIST only reads and writes the `mist` key.

## Round-trip contract

The export/import cycle should produce identical output:

1. **Download** serializes: ProseMirror marks to CriticMarkup delimiters, threads to YAML frontmatter.
2. **Upload** parses: CriticMarkup delimiters to marks, YAML frontmatter to threads.
3. **Download again** serializes the same state.

The two downloaded files should be byte-identical. If they are not, it is a bug.

### Known edge cases

- **Substitution syntax** is rejected on import — it must be manually converted to `{--old--}{++new++}` before uploading.
- **Multi-paragraph CriticMarkup** is not supported. Each line is parsed independently, so a deletion that spans two paragraphs should be two separate deletions.
- **Mark precedence on export**: if a text node has multiple CriticMarkup marks (which shouldn't happen — marks exclude each other), the serializer uses the first match in order: addition > deletion > comment > highlight.

## References

- [CriticMarkup spec](https://criticmarkup.com/)
- [`critic-markup` npm package](https://www.npmjs.com/package/critic-markup)
- [Yjs CRDT](https://yjs.dev/)
- [TipTap editor](https://tiptap.dev/)
