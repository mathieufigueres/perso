# Spec: Demo Flow v1

## Goal
Let a prospect see the core promise in action without needing a real integration.

## Flow
1. Prospect clicks "See it in action"
2. A simulated timeline plays out:
   - A lead calls and it's missed (timestamp)
   - SpaResponder sends an auto-reply text within ~1 minute (timestamp), message shown
   - The lead replies and books an appointment
3. Timeline stays on screen so the prospect can re-read the messages

## Constraints
- Fully client-side, no real SMS sent
- Should take well under 15 seconds to play so a prospect doesn't lose interest
- Copy in the simulated texts should feel like a real med spa (warm, not corporate)
