# Core Editor Implementation Plan

## Context

The scaffolding phase is complete. We need to build the core editor: a TipTap multiplayer markdown editor backed by Yjs and Cloudflare Durable Objects. This covers the 5 "Core Editor" tasks from the stand-up plan, plus the minimal routing and homepage needed to reach the editor.

## Approach

**Plain text editor with markdown decorations.** The document model is plain text (paragraphs of text, no rich-text marks). Markdown syntax is displayed visually through ProseMirror decorations — `**bold**` shows "bold" in bold weight with `**` greyed out. Yjs syncs the text content, which IS the markdown source.

**Custom Yjs sync over Agents SDK WebSocket.** No y-websocket dependency. The DocumentAgent implements the y-protocols sync protocol server-side. A custom `YjsProvider` class bridges the `useAgent` WebSocket with Yjs client-side.

## Steps

### 1. Install packages

```
npm install yjs y-protocols @tiptap/react @tiptap/pm @tiptap/core \
  @tiptap/extension-document @tiptap/extension-paragraph @tiptap/extension-text \
  @tiptap/extension-collaboration @tiptap/extension-collaboration-cursor \
  @tiptap/y-tiptap lib0
```

If `@tiptap/extension-collaboration-caret` exists (v3 rename), use that instead of `collaboration-cursor`.

### 2. Update shared constants and types

**`app/shared/constants.ts`** — add:
- `generateDocumentId()` — 8-char random lowercase alphanumeric
- `USER_COLOURS` — array of 8 cursor colours `{ color, light }`
- `MSG_SYNC = 0`, `MSG_AWARENESS = 1` protocol type constants

**`app/shared/types.ts`** — add:
- `UserInfo { name: string; color: string; colorLight: string }`

### 3. Markdown decorations (TDD) — `app/lib/markdown-decorations.ts`

ProseMirror plugin that scans text nodes for markdown patterns and creates `Decoration.inline()`:
- `**bold**` → content gets `md-bold` class, delimiters get `md-delimiter`
- `*italic*` → `md-italic` + `md-delimiter`
- `` `code` `` → `md-code` + `md-delimiter`
- `~~strike~~` → `md-strikethrough` + `md-delimiter`
- `# heading` → `md-heading-delimiter` on the `#` chars

Export `MARKDOWN_PATTERNS` for testing. Test regex patterns in `tests/unit/lib/markdown-decorations.test.ts`.

### 4. Yjs provider — `app/lib/yjs-provider.ts`

Class that takes a WebSocket + Y.Doc + Awareness:
- Sets `binaryType = "arraybuffer"` on socket
- On open: sends SyncStep1
- On binary message: dispatches via `syncProtocol.readSyncMessage` / `awarenessProtocol.applyAwarenessUpdate`
- On doc update: sends sync update over socket
- On awareness change: sends awareness update over socket
- `destroy()` cleans up all listeners

Test in `tests/unit/lib/yjs-provider.test.ts` with mock WebSocket.

### 5. DocumentAgent — `agents/document.ts`

Full rewrite with Yjs sync:
- `ensureInitialised()` — creates Y.Doc, loads state from SQLite, sets up update listener
- SQLite table: `doc_state (key TEXT PRIMARY KEY, value BLOB)`
- `onConnect` — sends SyncStep1 + current awareness to new client
- `onMessage` — binary: dispatch sync/awareness protocol; text: handle JSON control messages
- Doc update listener: persist to SQLite + broadcast to other clients
- `onClose` — clean up awareness
- `onRequest` — POST to create doc (sets `exists` flag), GET to check existence

### 6. Design tokens — `app/app.css` + `app/root.tsx`

Update CSS with design system tokens:
- System sans-serif (remove Inter), IBM Plex Mono
- Softened black/white: `--color-ink: #1a1a1a`, `--color-paper: #fafafa`
- Display-p3 accents: coral, chartreuse
- 13px base font size
- Editor and markdown decoration CSS classes

Update root.tsx: swap Inter font link for IBM Plex Mono.

### 7. Document route — `app/routes/docs.$id.tsx`

- Loader: validate ID format, check existence via DO fetch, throw 404 if missing
- Two-column layout: flexible left (editor), fixed right (sidebar placeholder)
- Thin divider between columns
- Header strip with connection status

Add to `app/routes.ts`: `route("docs/:id", "routes/docs.$id.tsx")`

### 8. Editor component — `app/components/Editor.tsx`

TipTap editor with minimal schema:
- Extensions: Document, Paragraph, Text, Collaboration (bound to Y.Doc), CollaborationCursor (bound to Awareness), markdownDecorations
- No StarterKit, no marks in schema
- React hook `useYjsEditor(docId)` in `app/lib/useYjsEditor.ts` composes useAgent + YjsProvider

### 9. ConnectionStatus component — `app/components/ConnectionStatus.tsx`

Following hawthorn pattern: tracks socket readyState, renders coloured dot + uppercase text. Adapted for mist design tokens.

### 10. Homepage — update `app/routes/home.tsx`

Replace template welcome page with:
- "New document" button → generates ID, POSTs to agent `/create`, navigates to `/docs/{id}`
- Minimal layout matching design system

### 11. Integration test + polish

- `npm run dev` manual verification: create doc, edit, open in 2 tabs, see cursors, refresh persists
- Run typecheck, lint, test
- Commit

## Key files

| File | Action |
|------|--------|
| `agents/document.ts` | Rewrite — Yjs sync + SQLite persistence |
| `app/lib/yjs-provider.ts` | New — WebSocket-to-Yjs bridge |
| `app/lib/useYjsEditor.ts` | New — React hook composing useAgent + provider |
| `app/lib/markdown-decorations.ts` | New — ProseMirror decoration plugin |
| `app/components/Editor.tsx` | New — TipTap editor |
| `app/components/ConnectionStatus.tsx` | New — socket status indicator |
| `app/routes/docs.$id.tsx` | New — document page |
| `app/routes/home.tsx` | Modify — new doc button |
| `app/routes.ts` | Modify — add docs route |
| `app/root.tsx` | Modify — font links |
| `app/app.css` | Modify — design tokens + editor styles |
| `app/shared/constants.ts` | Modify — ID gen, colours, protocol constants |
| `app/shared/types.ts` | Modify — UserInfo type |
| `tests/unit/lib/markdown-decorations.test.ts` | New |
| `tests/unit/lib/yjs-provider.test.ts` | New |

## Verification

1. `npm run typecheck` — clean
2. `npm run lint` — clean
3. `npm test` — all pass with coverage thresholds met
4. `npm run dev` — create document from homepage, edit markdown, see decorations, open in 2 tabs for multiplayer with cursors, refresh to verify persistence
