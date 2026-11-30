# Build log

- 2026-11-29. Consolidated Parts 1–5 and the automation README. Added sequential browser capture and Promptfoo scoring. Formal live evals are pending.
- 2026-11-30. Simplified browser regression and CI around the direct ACE URL. Added editable chat entry and role-switch coverage. Nine browser tests passed. [PR #1](https://github.com/ovidon83/Knotch/pull/1).
- 2026-11-30. Aligned scenario priorities and commands on `knotch/refine-test-priorities`. Verified 4 Happy, 6 release, and 9 full regression selections. All 9 passed against direct ACE.
- 2026-11-30. Separated ACE readiness from CTA navigation and role-content checks on `knotch/finalize-browser-scenarios`. Verified 4 Happy and 6 release selections. All 9 scenarios passed against direct ACE.
- 2026-11-30. Reduced local smoke to two tests, added one mobile case, and added the opt-in E17 chat smoke on `knotch/tighten-smoke-and-regression`. All nine read-only scenarios passed against direct ACE. The chat guard and reply checks were verified with local samples.
- 2026-11-30. Named and tagged E17 as the live Happy chat check and inlined the primary link checks on `knotch/clarify-live-smoke`. Type checking and all five release tests passed. The named live test skipped without approval.
- 2026-11-30. Moved the live Happy chat check into a named Playwright spec and reused its capture for E17. Five read-only release checks passed, the live case skipped without approval, and the shared capture saved one local sample response.
- 2026-11-30. Placed the opt-in chat response Happy test in the initial-view spec and removed the typing-only case. Eight read-only checks passed and the live test skipped. The full eval configuration still selects 20 attempts.
- 2026-11-30. Simplified the initial-view link click and made the touch-emulated mobile case a standalone test. Eight checks passed and the live chat case skipped.
- 2026-11-30. Separated Playwright and eval test discovery, removed the live tag, and reused the saved E17 result. Eight read-only tests passed, the smoke skipped by default, and Promptfoo scored a saved sample.
- 2026-11-30. Decoupled the browser first-chat check from eval capture. The browser suite passed eight checks and skipped first chat by default. Eval discovery found all 20 attempts, and offline scoring passed with a saved sample.
- 2026-11-30. Aligned Playwright coverage with the three component areas. Verified 3 Happy, 4 Critical, and 8 General scenarios against the checklist. The full local run passed 14 checks and skipped the live chat check.
- 2026-11-30. Expanded the initial-view Happy checks, simplified the live skip, and added eight controlled chat scenarios against the real ACE UI. Verified history, navigation, and recovery with fixture responses. No live prompts were sent.
- 2026-11-30. Combined the chat controls and history specs, removed chat interception, and verified that the default browser suite passes with live cases skipped.
- 2026-11-30. Flattened the chat spec and marked each live case with plain `test.skip`. TypeScript passed. The chat spec had two passing read-only tests and eight skipped live tests.
- 2026-11-30. Added the visible empty-state assertion to Clear all. Confirmed the empty-state copy in a fresh ACE view, and passed TypeScript and both read-only chat checks. All live chat cases remained skipped.
- 2026-11-30. Moved the three ACE views to page objects and reused Chat in eval capture. TypeScript passed, Playwright reported 14 passed and nine live cases skipped, and eval discovery found all 20 attempts.
- 2026-11-30. Restored one guest-readiness wait for six chat scenarios. The single live run passed New chat, Delete, Clear all, and Back. It reached the reply checks for Reopen and Source link. Adjusted those checks from the traces and verified TypeScript and the read-only chat checks. Offline recovery and scrolling remain skipped.
