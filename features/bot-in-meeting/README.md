# Bot In Meeting

## Why

Every product feature needs a bot in a real meeting to reach certainty above 90. Mocks cap at 90. This resource provider bridges mock → real.

## What

Delivers: `READY meeting_id=X bot_container=Y` — a bot that is IN a real meeting with audio flowing. Verified from both sides (host + bot).

Composes: browser-control (meeting environment) + bot-lifecycle (state machine) + platform knowledge.

### Documentation
- [Bot Overview](../../docs/bot-overview.mdx)

## How

One sequential process per resource. See `.claude/CLAUDE.md` for the 10-step delivery flow.

Consumer agents request a resource, receive READY, then verify their own feature against it.
