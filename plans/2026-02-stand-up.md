---
title: "Stand Up (MVP)"
slug: "2026-02-stand-up"
status: "draft"
owner: "Matt Webb"
version: "0.1"
---

# Problem

Build the smallest possible MVP with a real user experience: create, edit, and share multiplayer markdown documents.

# Requirements

## Goals

- Homepage with document creation (drag-and-drop .md, paste, new document button, type directly)
- Document page at /docs/{id} with multiplayer TipTap editor
- Real-time collaborative editing with cursor/highlight tracking
- Live persistence via Durable Objects (no save button)
- Connection status indicator
- Markdown source display with inline formatting (bold renders bold, formatting chars greyed out)
- Preview functionality (click, press P, or hover to see rendered markdown)
- Share button (copies URL to clipboard; read-only and private options shown but disabled)
- Right-hand sidebar with metadata
- Markdown annotations support (IA Writers standard)
- 404 for non-existent document IDs

## Non-goals

- Authentication or persistent user identity
- Private or read-only document sharing (shown disabled in UI)
- Track changes (noted for future)

## Open questions

- Which TipTap multiplayer packages/strategy to use with Durable Objects
- Which markdown annotation library to use (Markdown XL or alternative)
- Exact right-hand sidebar metadata contents

# Tasks

## Core Editor

- [ ] Research TipTap multiplayer setup backed by Durable Objects
- [ ] Create document Durable Object agent with persistent state
- [ ] Implement TipTap multiplayer editor component
- [ ] Add cursor and highlight tracking with per-user colours
- [ ] Implement markdown source styling (bold rendered, formatting chars greyed)

## Homepage

- [ ] Create homepage route with layout
- [ ] Implement "New document" button (generates unique ID via agent)
- [ ] Implement drag-and-drop .md file upload
- [ ] Implement paste-to-create functionality
- [ ] Implement type-directly interface

## Document Page

- [ ] Create /docs/{id} route
- [ ] Return 404 if Durable Object does not exist for ID
- [ ] Two-column layout: flexible left (editor), fixed right (sidebar)
- [ ] Connection status indicator (top right)
- [ ] Right-hand sidebar with document metadata

## Preview

- [ ] Preview area in bottom-right column — tap/click to toggle rendered markdown
- [ ] Press P (when not focused on editor) to show preview while held
- [ ] Hover preview area for 0.5s to show preview

## Sharing

- [ ] Share button in header — click copies URL to clipboard with tick confirmation
- [ ] Dropdown with disabled "Share read-only" and "Private" options

## Markdown Features

- [ ] Research and integrate extensible markdown library with annotation support
- [ ] Implement Markdown Annotations (IA Writers standard) — contributor tracking area
- [ ] Markdown XL or similar for comments/additions in text

## Changelog

- 2026-02-07: v0.1 created from transcript requirements.
