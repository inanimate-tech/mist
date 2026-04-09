# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Start of Session

At the beginning of each session, read the project documents to load context:

- `docs/design-system.md` — visual design, typography, colours, layout
- `docs/technical-architecture.md` — platform, framework stack, directory structure, critical rules
- `skills/ways-of-working.md` — development process, TDD, quality standards, planning
- `skills/goals.md` — product vision and feature requirements

Also check `plans/` for the current active plan.

## Project Overview

MIST is a collaborative markdown editor — a cross between GitHub Gist and Google Docs. Users can quickly share and do multiplayer editing on markdown documents in real-time. Everything is public by URL (no auth yet). Documents persist live with no save button.

## Tech Stack

- **Backend:** Cloudflare Workers + Durable Objects
- **Frontend:** React Router 7 (SSR) + Cloudflare Agents SDK
- **Editor:** TipTap (multiplayer markdown editor)
- **Styling:** Tailwind CSS 4
- **Language:** TypeScript
- **Testing:** Vitest with coverage

## Commands

```bash
npm run dev          # Local development server
npm run build        # Production build
npm run deploy       # Build and deploy to Cloudflare Workers
npm run typecheck    # Full TypeScript type checking
npm run lint         # ESLint
npm run test         # Vitest with coverage
npm run test:watch   # Vitest in watch mode
npm run cf-typegen   # Generate Cloudflare Worker types
```

## Architecture

See `docs/technical-architecture.md` for full details. Key points:

- `agents/` — Server-side Durable Object agents
- `app/` — React Router application (components, routes, lib, shared)
- `workers/` — Cloudflare Worker entry point
- `tests/` — Test suite
- `docs/` — Project documentation (design system, architecture)
- `plans/` — Working plans
- `skills/` — Skill documents for AI coding assistants

**Critical rule:** Client-side React components must **never** import from `agents/`. Use `app/shared/` for types needed by both client and server.
