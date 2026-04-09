---
title: "Scaffolding"
slug: "2026-02-scaffolding"
status: "active"
owner: "Matt Webb"
version: "0.2"
---

# Problem

Set up the core technology infrastructure for MIST: Cloudflare Workers, React Router, TipTap, testing, linting, deployment. Nothing application-specific yet.

# Requirements

## Goals

- Working Cloudflare Worker serving React Router with SSR
- Agents SDK integrated with Durable Objects
- Tailwind CSS configured with MIST design tokens
- TypeScript, ESLint, and Vitest configured
- Code coverage enforcement (minimum 80%)
- GitHub Actions running full test suite on every commit
- Reference ~/code/hawthorn-worker for setup patterns

## Non-goals

- Application features or UI
- Authentication

## Open questions

- Exact TipTap packages and multiplayer configuration needed

# Tasks

## Infrastructure

- [x] Initialise npm project with dependencies from hawthorn-worker reference
- [x] Configure wrangler.jsonc for Cloudflare Workers with Durable Objects
- [x] Set up React Router 7 with SSR on Cloudflare Workers
- [x] Configure Vite with Cloudflare plugin, Tailwind, and tsconfig paths
- [x] Create worker entry point (workers/app.ts) with agent routing and React Router SSR
- [ ] Set up Tailwind CSS with MIST design tokens (colours, fonts, base size)

## Quality

- [x] Configure TypeScript with strict settings
- [x] Set up ESLint
- [x] Configure Vitest with coverage thresholds (ramping to 80%)
- [ ] Set up GitHub Actions for test suite on every commit

## Changelog

- 2026-02-07: v0.1 created from transcript requirements.
- 2026-02-07: v0.2 scaffolding implemented. Template from `npm create cloudflare@latest` + hawthorn-worker patterns.
