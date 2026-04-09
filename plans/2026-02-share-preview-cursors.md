# Share Button, Preview, and Multiplayer Cursors

## Context

Core editor is working. Three features needed next: share button with clipboard copy, markdown preview toggle, and fixing multiplayer cursor visibility.

## 1. Share Button

**Header button** that copies the current URL to clipboard. Shows a tick on success. Dropdown with two disabled future options.

### Implementation
- New component `app/components/ShareButton.tsx`
- Click handler: `navigator.clipboard.writeText(window.location.href)`
- State: `copied` boolean, resets after 2 seconds
- Dropdown with "Share read-only" and "Private" (both disabled/strikethrough)
- Lightweight custom dropdown (no ShadCN — not installed, overkill for 2 disabled items)
- Add to header in `app/routes/docs.$id.tsx`

## 2. Preview Toggle

**Rendered markdown view** replacing the editor content when toggled.

### Implementation
- Install `marked` for markdown-to-HTML rendering
- New component `app/components/Preview.tsx` — renders HTML from markdown source
- State in doc route: `previewActive` boolean
- Three trigger mechanisms:
  - **Click/tap** the preview button → toggle
  - **Hold P key** (when editor not focused) → show while held
  - **Hover** preview button for 500ms → show while hovering
- Preview button: large tap target in bottom-right of right sidebar
- When active, the left column shows rendered HTML instead of the TipTap editor
- Preview uses friendly serif/sans fonts (system serif stack), larger line height
- Extract text from Y.Doc (`doc.getText("default").toString()`) for rendering

### Files
- `app/components/Preview.tsx` — rendered markdown display
- `app/components/PreviewToggle.tsx` — tap target button with hover/key logic
- `app/routes/docs.$id.tsx` — state management, conditional rendering

## 3. Multiplayer Cursors Fix

**Bug:** Cursors don't appear for other users. Root cause: `yjs-provider.ts` line 112 filters out local awareness changes with `origin === "local"`, preventing cursor positions from being sent to the server.

### Fix
- In `yjs-provider.ts`, the `onAwarenessChange` callback should send awareness updates to the server regardless of origin. The `origin` check should only prevent echoing updates that came FROM the server (origin === `this`), not local changes.
- Change: `if (origin === "local") return;` → `if (origin === this) return;`

### Test
- Update existing yjs-provider tests to verify local awareness changes ARE sent over the socket
- Add test: setting local awareness state triggers a send

## Verification

1. `npm run typecheck` — clean
2. `npm run lint` — clean
3. `npm test` — all pass
4. Manual: share button copies URL, tick appears, dropdown shows disabled items
5. Manual: preview toggle works via click, P key hold, and hover
6. Manual: two browser tabs show each other's cursors with colours
