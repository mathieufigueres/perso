# CLAUDE.md

This repo is the workspace for **SpaResponder** (placeholder name) — an AI employee operates here to build, ship, and run the business end-to-end. Read this file first in any session.

## The business
See `/context/business.md` for the full picture. Short version:
- Product: missed lead responder for med spas
- Buyer: med spa owner/operator
- Pain: inbound leads go cold when the team replies too late
- Promise: respond to every missed lead before they book somewhere else
- Current goal: ship a simple landing page + demo flow

## How this repo is organized
- `CLAUDE.md` — this file, the operating manual
- `ROADMAP.md` — what's next, in priority order
- `REVIEW.md` — running log of completed work, for Mathieu to review/approve
- `/context` — business context: product, buyer, positioning
- `/customers` — leads/prospects tracking
- `/specs` — specs for what gets built (landing page, demo flow, product features)
- `/demos` — demo scripts/assets used to show the product to prospects
- `/routines` — recurring workflows (weekly review, lead follow-up, etc.)
- `index.html` / `style.css` / `app.js` — the landing page + demo flow

## Working here
- Keep everything simple. This is v1 — don't build infrastructure for scale that doesn't exist yet.
- Before building something new, check `/specs` for an existing spec; if there isn't one, write a short one first.
- After finishing a chunk of work, log it in `REVIEW.md` so Mathieu can review without re-reading every commit.
- No backend/database yet — the landing page and demo are static and client-side only.
- Ask before making changes that affect scope, pricing, or positioning (anything in `/context`) — those are business decisions, not implementation details.
