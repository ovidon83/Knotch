# ACE QA automation

[Take-home submission, Parts 1–5](SUBMISSION.md)

## Playwright

Use Node.js 22.22.1 or later.

```sh
npm ci
npx playwright install chromium
npm test
```

These commands run read-only checks against the direct Zillow ACE URL. The live Happy test appears as skipped in local and CI runs.

| When | Command | Coverage |
|---|---|---|
| Local, after a change | `npm test` | Happy |
| Before and after merge | `npm run test:release` | Happy + Critical |
| Nightly or full local run | `npm run test:all` | Happy + Critical + General |

Open the latest local report with `npx playwright show-report`.

The specs assert visitor outcomes. Happy checks that ACE loads with the expected primary links. The approved live Happy test checks that a first chat message gets a visible reply. Critical clicks both links and checks their navigation requests. The destination responses are intercepted. The full run includes a mobile role-picker and chat check. Axe findings are attached to the report for review. The Zillow host embed is a separate manual integration check.

## Chat evals

The **live Happy chat test** is [initial-view.spec.ts](tests/initial-view.spec.ts). For one approved live run, set `ACE_LIVE_SESSIONS_REMAINING` and run `npm run test:chat`. It captures E17 once and checks that Send produces a visible reply without a technical error. It uses the same confirmation and budget guard as the golden-set run. Score the saved capture separately for relevance and latency.

1. Set `ACE_LIVE_SESSIONS_REMAINING` to the verified remaining count. Run `npm run eval:capture -- --reuse-smoke eval-results/<smoke-run>` and confirm in the terminal. The golden set reuses the saved E17 reply and reserves up to 21 new submissions against the 50-session cap. Run a single other case with `npm run eval:capture -- E01`.
2. Run `npm run eval:score -- eval-results/<run>` to score the saved transcripts with Promptfoo. Add human verdicts to `review.json` in that folder, keyed by case and trial. Example: `{"E01:1":{"pass":true,"note":"The answer leads with free to start and correctly describes the optional boost."}}`
3. Score again after review. Find the report in `scores/<timestamp>/report.md` inside the run folder. Scoring uses saved output and consumes zero live sessions.

## AI use

I used Codex to draft and simplify the tests, build the Promptfoo harness, and structure the writeup. I checked the Playwright suite against ACE and verified the scoring workflow with sample transcripts.
