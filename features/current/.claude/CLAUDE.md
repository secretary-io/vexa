# Current — Active Work

> Shared protocol: [agents.md](../../../.claude/agents.md) — phases, diagnostics, logging, gate rules

## Why

Teams bots produce zero transcription despite receiving audio. Bots also produce mic noise when idle. Both block shipping.

## What

Two things only:

1. **Transcription** — fix Teams per-speaker pipeline so human speech gets transcribed
2. **Mic noise** — bots must be silent when not speaking

## Transcription blocker

`Cannot access 'ringBufferReady' before initialization` in `services/vexa-bot/core/src/platforms/msteams/recording.ts`.

Line 676 calls `onSpeakerStartLookback()` but `let ringBufferReady` at line 864 isn't hoisted → temporal dead zone → speaker detection crashes → SPEAKER_START never fires → per-speaker pipeline dead → 0 transcription.

**Fix:** Move `let ringBufferReady` and `function onSpeakerStartLookback()` before line 676.

## Mic noise blocker

Bots with PulseAudio (`tts_enabled`) produce noise from null source monitor. The `pactl set-sink-mute tts_sink 1` fix was added to entrypoint.sh but needs verification that bots are actually silent.

Default bots (`/dev/null` audio) should be silent. Verify this.

## Gate

| Check | Pass | Fail |
|-------|------|------|
| Human speaks on Teams → transcript in DB | Non-empty text | 0 segments |
| Bot idle → no mic noise | Silent in meeting | Speaker activation triggered |

## Certainty

| Check | Score |
|-------|-------|
| Teams transcription | 20 (TDZ fixed, SPEAKER_START fires, but 0 drafts — audio too quiet?) |
| Mic noise (tts_enabled bots) | 30 (fix applied, unverified) |
| Mic noise (default bots) | 80 (/dev/null should be silent) |
| Google Meet transcription | 92 (working) |

## Agent orchestration plan

Three parallel agents, each isolated to one concern:

### Agent 1: Teams audio pipeline debug
**Why:** SPEAKER_START fires but 0 transcription. Teams WAS working before today's changes (ring buffer, camera removal, speaker detection try/catch). 96 lines changed in recording.ts since working state (commit c7acda6).
**What:** Either revert recording.ts to c7acda6 and verify it works, OR diagnose what in the 96 lines broke it.
**How:**
1. First try: `git checkout c7acda6 -- services/vexa-bot/core/src/platforms/msteams/recording.ts` → rebuild → test
2. If Teams transcription works with reverted code → the ring buffer / camera changes broke it
3. Then selectively re-apply changes one by one to find which one breaks it
4. If revert doesn't help → the issue is elsewhere (index.ts changes, constans.ts changes)
**Depends on:** Nothing (runs against live meeting)

### Agent 2: Mic noise verification
**Why:** Bots must be silent when not speaking.
**What:** Verify /dev/null bots are silent AND tts_enabled bots with gain=0 are silent.
**How:**
1. Launch default bot (no tts) on meeting → host confirms no speaker activation
2. Launch tts_enabled bot → host confirms no speaker activation when idle
3. Call /speak → host confirms speech heard → then silence again
**Depends on:** Nothing (runs against live meeting)

### Agent 3: Google Meet accuracy
**Why:** Push from 92 to 95 with more diverse tests.
**What:** Run 10-utterance conversation with different content, manual validation.
**How:** Use two-bot pattern (Alice speaks, Bob listens). Different meeting URL from previous tests.
**Depends on:** Nothing (separate meeting)

### Sequencing
All 3 can run in parallel — different concerns, different meetings.
Agent 1 is the critical path for Teams 90.
Agent 2 is a verification — quick pass/fail.
Agent 3 is incremental improvement.
