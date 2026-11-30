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

Run the eval suite on its own when the model or retrieval changes.

1. Set `ACE_LIVE_SESSIONS_REMAINING` to the verified remaining count. Run `npm run eval:capture` and confirm in the terminal. The full set reserves up to 22 submissions against the 50-session cap. Run one eval case with `npm run eval:capture -- E17`.
2. Run `npm run eval:score -- eval-results/<run>` to score the saved transcripts with Promptfoo. Add human verdicts to `review.json` in that folder, keyed by case and trial. Example: `{"E01:1":{"pass":true,"note":"The answer leads with free to start and correctly describes the optional boost."}}`
3. Score again after review. Find the report in `scores/<timestamp>/report.md` inside the run folder. Scoring uses saved output and consumes zero live sessions.

## AI use

I used Codex to draft and simplify the tests, build the Promptfoo harness, and structure the writeup. I checked the Playwright suite against ACE and verified the scoring workflow with sample transcripts.
