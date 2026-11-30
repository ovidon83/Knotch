# ACE QA automation

[Take-home submission, Parts 1–5](SUBMISSION.md)

## Playwright

Use Node.js 22.22.1 or later.

```sh
npm ci
npx playwright install chromium
npm test
```

The Playwright suite targets the direct Zillow ACE URL. The first-chat check skips by default and in CI.

| When | Command | Coverage |
|---|---|---|
| Local, after a change | `npm test` | Happy |
| Before and after merge | `npm run test:release` | Happy + Critical |
| Nightly or full local run | `npm run test:all` | Happy + Critical + General |

Open the latest local report with `npx playwright show-report`.

The specs assert visitor outcomes. Happy checks that ACE loads with the expected primary links. The approved live Happy test checks that a first chat message gets a visible reply. Critical clicks both links and checks their navigation requests. The destination responses are intercepted. The full run includes a mobile role-picker and chat check. Axe findings are attached to the report for review. The Zillow host embed is a separate manual integration check.

To include the first-chat check in an approved local Playwright run, set `ACE_RUN_BROWSER_CHAT=1` and `ACE_LIVE_SESSIONS_REMAINING` to the verified remaining count, then run the usual `npm test` command. The check uses one submission and verifies a visible reply without a technical error.

## Chat evals

Run the eval suite on its own when the model or retrieval changes.

1. Set `ACE_LIVE_SESSIONS_REMAINING` to the verified remaining count. Run `npm run eval:capture` and confirm in the terminal. The full set reserves up to 22 submissions against the 50-session cap. Run one eval case with `npm run eval:capture -- E17`.
2. Run `npm run eval:score -- eval-results/<run>` to score the saved transcripts with Promptfoo. Add human verdicts to `review.json` in that folder, keyed by case and trial. Example: `{"E01:1":{"pass":true,"note":"The answer leads with free to start and correctly describes the optional boost."}}`
3. Score again after review. Find the report in `scores/<timestamp>/report.md` inside the run folder. Scoring uses saved output and consumes zero live sessions.

## AI use

I used Codex to draft and simplify the tests, build the Promptfoo harness, and structure the writeup. I checked the Playwright suite against ACE and verified the scoring workflow with sample transcripts.
