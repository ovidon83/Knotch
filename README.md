# ACE QA automation

[Take-home submission, Parts 1–5](SUBMISSION.md)

## Playwright

Use Node.js 22.22.1 or later.

```sh
npm ci
npx playwright install chromium
npm test
```

The Playwright suite targets the direct Zillow ACE URL. The first live chat check and live history cases are skipped in default runs and CI.

| When | Command | Coverage |
|---|---|---|
| Local, after a change | `npm test` | Happy |
| Before and after merge | `npm run test:release` | Happy + Critical |
| Nightly or full local run | `npm run test:all` | Happy + Critical + General |

Open the latest local report with `npx playwright show-report`.

The specs cover the initial view, role-based views, and chat controls. The [checklist](SUBMISSION.md#part-2-automation) lists the expected behavior. Page objects in `tests/pages/` own locators and shared UI actions. Specs keep the sample data and assertions. Shared Zillow expectations and destinations live in `tests/support/zillow.ts`. The Zillow host iframe is a separate manual check.

### Live chat browser checks

After confirming approval and the remaining session count, temporarily change the selected live cases from `test.skip` to `test`. Run locally with `npm run test:all -- --timeout=120000` and restore the skips before committing. The first-chat check and eight history cases use up to 16 live submissions and one offline attempt. Each test creates its own chats. The source-link case needs the live answer to provide a Zillow link.

## Chat evals

1. Review the cases in `evals/cases.json`. The pilot is E01, E02, E03, and E19. Confirm approval and the remaining session count before capture.
2. Set `ACE_LIVE_SESSIONS_REMAINING` to the verified count, run `npm run eval:capture -- --pilot`, and confirm in the terminal. The pilot submits four prompts. To capture one case, pass its ID in place of `--pilot`. With no selector, capture reserves up to 23 submissions for the full set.
3. Use the run folder printed by capture. Run `npm run eval:score -- eval-results/<run>`, then `npx promptfoo view .promptfoo` to review results. Filter by `pilot = Yes` or by `priority = Critical`. Compare the finished replies and screenshots against the expected behavior.
4. Record verdicts in the run folder's `review.json`, keyed by case and trial. For example, `{"E01:1":{"pass":true,"note":"The answer leads with free to start and correctly describes the optional boost."}}`. Run scoring again. It uses saved replies and consumes zero ACE sessions. The Markdown report is in `scores/<timestamp>/report.md`.
5. Keep the reviewed run as the baseline, including genuine ACE failures. Fix capture or grading errors before drawing conclusions. After a change to the model, prompts, retrieval, or reference content, compare against the baseline with the same cases and rubric.

## AI use

I used Codex to draft and simplify the tests, build the Promptfoo harness, and structure the writeup. I checked the Playwright suite against ACE and verified the scoring workflow with sample transcripts.
