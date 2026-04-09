---
status: active
version: 1
---

# Open-Source Readiness

Prepare the MIST codebase for public release under MIT licence.

## Critical — Must fix before open-sourcing

- [x] Add MIT LICENSE file
- [x] Fix XSS in Preview component (`app/components/Preview.tsx`) — sanitise `marked.parse()` output with DOMPurify
- [x] Add README.md with project description, setup instructions, and contributor guide
- [x] Remove hardcoded Cloudflare account ID from `wrangler.jsonc` — use env var
- [x] Make Fathom analytics configurable via `VITE_FATHOM_SITE_ID` / `VITE_FATHOM_DOMAINS` env vars (`app/components/Fathom.tsx`)
- [x] Replace personal footer links with GitHub link and MIT badge (`app/routes/home.tsx`)

## Important — Should fix

- [x] Delete dead code: `app/welcome/` directory (template boilerplate)
- [x] Delete dead code: `app/components/DownloadButton.tsx` (unused, duplicates ShareButton)
- [x] Clean up unsafe double casts in `agents/document.ts` — extracted `sqlBlob()` helper
- [x] Replace sync-state polling with `onSyncedChange` callback on `YjsProvider`
- [x] Remove stale `@types/marked` dependency from `package.json`
- [x] Fix incomplete test mock in `tests/helpers/document-context.tsx` — added `isOnboarding` and `clearDocument`

## Minor — Nice to have

- [x] Align base font size: updated design system skill to say 14px (matches `app/app.css`)
- [x] Remove unused `DEFAULT_DOCUMENT_TITLE` (`app/shared/constants.ts`)
- [x] Remove unused `ThreadData.anchor` field and all references
- [x] Tidy dark theme CSS — added missing `.preview a` override for explicit dark mode
- [x] Add `.claude/` to `.gitignore` and untrack committed files
