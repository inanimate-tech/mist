# Comment Threads: Inline Anchors, Sidebar Panels, Roundtripping

## Context

CriticMarkup comments (`{>>text<<}`) and highlights (`{==text==}{>>text<<}`) work inline. We need threaded discussions: reply to comments, resolve them, and see conversations in the right sidebar. Threads must also roundtrip through export/import so a downloaded `.md` file can be re-uploaded with threads intact.

CriticMarkup has no threading/ID concept. Threads are a layer on top: inline `{>>text<<}` stays format-compatible, thread metadata lives in a Y.Map (live editing) and YAML frontmatter (export/import).

## Key Requirements

1. **CriticMarkup compatible** — inline comments stay as `{>>text<<}` and `{==text==}{>>text<<}`
2. **Threads in right sidebar** — each inline comment gets a panel with replies
3. **Multiplayer** — thread data synced via Yjs Y.Map
4. **Roundtripping** — download `.md` with serialized threads in YAML frontmatter, upload on homepage to restore
5. **Obsidian/Pandoc compatible** — standard YAML frontmatter format
6. **iA Annotations coexistence** — frontmatter (top) for threads, annotations (bottom) for attribution — separate concerns, no conflict

## Architecture

### Live editing: Yjs relative positions for matching

Yjs relative positions are CRDT pointers that auto-track through concurrent edits. When a comment is created:

1. Compute Yjs relative position via `Y.createRelativePositionFromTypeIndex(yText, charIndex)`
2. Serialize with `Y.relativePositionToJSON(rpos)` and store in thread Y.Map entry
3. On render, resolve all positions via `Y.createAbsolutePositionFromRelativePosition(doc, rpos)` to get current char index
4. Match to the `{>>...<<}` at that position

This is automatic — no manual position tracking. The relative position moves with the text through any concurrent edit.

### Thread data model

**Y.Map** — `doc.getMap("threads")`:
```
threadId (UUID) → JSON string {
  id: string,
  commentText: string,
  highlightText?: string,
  author: UserInfo,
  createdAt: number,
  resolved: boolean,
  anchor: object,           // Y.relativePositionToJSON() result
  replies: ThreadReply[]
}
```

JSON strings in Y.Map — concurrent reply conflict is low-risk for comments. Can upgrade to nested Y types later.

### Export format: YAML frontmatter

```yaml
---
mist:
  threads:
    - comment: "This needs more detail"
      highlight: "The introduction paragraph"
      author: Jane
      color: "#E57373"
      created: 2026-02-08T14:30:00Z
      resolved: false
      replies:
        - author: Bob
          color: "#64B5F6"
          text: "I'll expand this"
          created: 2026-02-08T15:15:00Z
---

# My Document

{==The introduction paragraph==}{>>This needs more detail<<}
```

- **Top**: YAML frontmatter under `mist.threads` key — Obsidian shows as Properties, Pandoc preserves, Hugo/Jekyll ignore unknown keys
- **Bottom** (future): iA Writer annotations — separate section, no conflict
- **Import matching**: by `comment` field text against `{>>...<<}` in document body. For duplicates, match in document order vs array order.

### Orphan handling

When a comment is accepted/rejected (removed from text), the thread's relative position becomes invalid. Auto-resolve orphaned threads on editor update — don't delete (conversation history preserved).

---

## Step 1: Types

**`app/shared/types.ts`** — add:

```ts
export interface ThreadReply {
  id: string;
  author: UserInfo;
  text: string;
  createdAt: number;
}

export interface ThreadData {
  id: string;
  commentText: string;
  highlightText?: string;
  author: UserInfo;
  createdAt: number;
  resolved: boolean;
  anchor: object | null;    // serialized Yjs RelativePosition
  replies: ThreadReply[];
}
```

## Step 2: Export/import library (TDD)

**New file: `app/lib/thread-serialization.ts`** — pure functions, no React/Yjs.

**Tests first: `tests/unit/lib/thread-serialization.test.ts`**:

Export tests:
- Document with no threads → no frontmatter added
- Document with one thread → correct YAML frontmatter
- Document with thread + replies → replies serialized
- Resolved thread → `resolved: true` in output
- Thread with highlight → `highlight` field present
- Existing frontmatter preserved (non-mist keys kept)
- Multiple threads → sorted by document order

Import tests:
- Frontmatter with one thread → ThreadData parsed, matched to inline comment
- Frontmatter with replies → replies array restored
- Missing `mist.threads` key → empty threads array
- No frontmatter → empty threads array
- Thread with no matching inline comment → returned as orphan
- Duplicate comment texts → matched by array/document order
- Malformed YAML → graceful error handling
- Highlight+comment pair → `highlightText` populated

Edge cases:
- Comment text containing YAML special chars (`:`, `#`, `"`, newlines)
- Very long comment text
- Thread with empty replies array
- Thread referencing highlight that was edited/removed
- Document with CriticMarkup but no comment type (additions/deletions only)
- Frontmatter with extra unknown keys under `mist` → preserved on roundtrip

Functions:

```ts
function serializeThreads(markdown: string, threads: ThreadData[]): string
function deserializeThreads(markdown: string): { body: string; threads: Omit<ThreadData, 'anchor'>[] }
function stripFrontmatter(markdown: string): string
function parseFrontmatter(markdown: string): Record<string, unknown>
```

## Step 3: Comment scanning + thread matching (TDD)

**New file: `app/lib/comment-threads.ts`** — pure functions (takes PM doc shape, not React).

**Tests first: `tests/unit/lib/comment-threads.test.ts`**:
- Finds point comments `{>>text<<}`, returns position + text
- Finds range comments `{==highlight==}{>>comment<<}`, bundles highlight text
- Multiple comments across paragraphs, sorted by position
- Empty document → empty array
- Matching: thread matched to comment by `commentText`
- Matching with duplicates: document order vs `createdAt` order
- Orphan detection: thread with no matching comment

Functions:

```ts
interface DocumentComment {
  commentText: string;
  highlightText?: string;
  position: number;       // PM pos of {>> start
  endPosition: number;    // PM pos after <<}
}

function scanDocumentComments(doc): DocumentComment[]
function matchThreadsToComments(threads, comments): (ThreadData & { position?: number })[]
function findOrphanedThreads(threads, comments): ThreadData[]
```

Uses existing `parseCriticRanges()` from `app/lib/critic-markup.ts`.

## Step 4: Thread sync tests + useThreads hook

**Tests: `tests/unit/lib/thread-sync.test.ts`** — MockSocket/MockServer pattern from `critic-sync.test.ts`:
- Client A creates thread → Client B sees it
- Client A adds reply → Client B sees updated thread
- Client A resolves thread → Client B sees resolved state
- Threads survive disconnect/reconnect
- Concurrent thread creation from both clients
- Client A deletes thread → removed from Client B

**New file: `app/lib/useThreads.ts`** — React hook:

```ts
function useThreads({ doc, editor, user }): {
  threads: (ThreadData & { position?: number })[];
  createThread(commentText: string, highlightText?: string): string;
  addReply(threadId: string, text: string): void;
  resolveThread(threadId: string): void;
  deleteThread(threadId: string): void;
  activeThreadId: string | null;
  setActiveThreadId(id: string | null): void;
}
```

- Observes `doc.getMap("threads")` for remote changes
- Scans editor on `update` events, matches threads to positions
- Auto-resolves orphaned threads
- Stores Yjs relative position anchors when creating threads

## Step 5: Modify CommentInput

**`app/components/CommentInput.tsx`** — add `onCommentCreated` prop:

```ts
onCommentCreated?: (commentText: string, highlightText?: string) => void;
```

Called in `handleSubmit` after inserting CriticMarkup. Parent wires to `createThread`.

## Step 6: ThreadPanel + ThreadList components

**`app/components/ThreadPanel.tsx`** — individual thread:
- Author colour dot + name + relative timestamp (`text-xs text-muted`)
- Highlight context (if present): snippet with `cm-highlight` bg, truncated 80 chars
- Comment text in regular weight
- Replies stacked: colour dot + name + text + timestamp
- Reply input: text input, Enter to submit, Escape to cancel
- Resolve/Reopen button (`text-xs uppercase tracking-wider`)
- Active thread: `border-l-2 border-coral`

**`app/components/ThreadList.tsx`** — container:
- Header: comment count (`text-xs uppercase tracking-wider text-muted`)
- Empty: "No comments yet" in `text-muted`
- Threads separated by `border-t border-border`
- Resolved threads hidden behind "Show resolved (N)" toggle

## Step 7: Download button

**`app/components/DownloadButton.tsx`** — next to share button in header:
- Gets editor text + threads from props
- Calls `serializeThreads()` to produce markdown with YAML frontmatter
- Triggers browser download as `{docId}.md`
- Styled consistently with ShareButton

## Step 8: Upload on homepage

**`app/routes/home.tsx`** — add to existing upload/drag-drop flow:
- When a `.md` file is uploaded, call `deserializeThreads()` on the content
- Create the document with the body text
- After Yjs doc is initialised, populate the threads Y.Map with deserialized thread data
- Navigate to `/docs/{id}`

## Step 9: Wire into route + editor click

**`app/routes/docs.$id.tsx`**:
- Instantiate `useThreads` hook
- Wire `CommentInput.onCommentCreated` → `createThread`
- Add `ThreadList` to sidebar (scrollable flex-1 area)
- Add `DownloadButton` to header
- Make sidebar `overflow-y-auto`

**`app/components/Editor.tsx`** — add `CommentClickHandler` extension:
- ProseMirror plugin with `handleClick`
- If click is inside `{>>...<<}`, extract comment text + position, call `onCommentClick`
- Route wires to `setActiveThreadId`

**`app/app.css`** — add `.cm-comment-active` for highlighted comment when thread is selected.

---

## Files Changed

| File | Action |
|------|--------|
| `app/shared/types.ts` | **Modify** — add `ThreadData`, `ThreadReply` |
| `app/lib/thread-serialization.ts` | **Create** — YAML frontmatter export/import |
| `tests/unit/lib/thread-serialization.test.ts` | **Create** — export/import tests + edge cases |
| `app/lib/comment-threads.ts` | **Create** — doc scanning + matching |
| `tests/unit/lib/comment-threads.test.ts` | **Create** — scan/match tests |
| `app/lib/useThreads.ts` | **Create** — React hook, Y.Map sync, relative positions |
| `tests/unit/lib/thread-sync.test.ts` | **Create** — multiplayer sync tests |
| `app/components/CommentInput.tsx` | **Modify** — add `onCommentCreated` prop |
| `app/components/ThreadPanel.tsx` | **Create** — thread UI |
| `app/components/ThreadList.tsx` | **Create** — thread list container |
| `app/components/DownloadButton.tsx` | **Create** — export `.md` with frontmatter |
| `app/components/Editor.tsx` | **Modify** — add click handler extension |
| `app/routes/docs.$id.tsx` | **Modify** — wire everything |
| `app/routes/home.tsx` | **Modify** — import with thread deserialization |
| `app/app.css` | **Modify** — `.cm-comment-active` |

## Verification

1. `npm run test` — all pass (new + existing)
2. `npm run typecheck` — clean
3. `npm run lint` — clean
4. Manual: create comment → thread appears in sidebar
5. Manual: reply to thread → reply visible to both clients
6. Manual: resolve thread → collapses, hidden behind toggle
7. Manual: accept comment → thread auto-resolves
8. Manual: click comment in editor → thread highlights in sidebar
9. Manual: download → open file → valid YAML frontmatter + markdown body
10. Manual: upload exported file → document + threads restored
11. Manual: open exported file in Obsidian → frontmatter shown as Properties
