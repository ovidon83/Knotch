# ACE QA automation

[Take-home submission, Parts 1–5](SUBMISSION.md)

## Setup

```sh
npm ci
npx playwright install chromium
npm run typecheck
```

Use Node.js 22.22.1 or later.

## Deterministic Playwright checks

| When | Command | Coverage |
|---|---|---|
| Local | `npm test` | Happy, against the public Zillow Solutions page |
| PR preview | `npm run test:premerge` | Happy + Critical, against `ACE_PREVIEW_URL` |
| Staging deploy | `npm run test:staging` | Happy + Critical, against `ACE_STAGING_URL` |
| Nightly | `npm run test:nightly` | Happy + Critical + General, desktop and mobile viewport |

Use `-- --list` after a command to see its selection without opening a browser. Use `npx playwright show-report` to view results and failed-test traces. GitHub Actions uses `ACE_PREVIEW_URL_TEMPLATE` with a `{sha}` placeholder and `ACE_STAGING_URL` repository variables. Configure these with approved preview and staging URLs that serve the same Zillow ACE experience.

The specs describe visitor journeys. The Zillow profile holds site-specific labels and destinations. The `aceFrame` fixture gives tests access to the embed. The listing and sales tests click the live CTA and check the navigation request, with the destination response intercepted to keep the test scoped to the handoff. Axe results are attached for triage. CI runs the deterministic suite.

## Chat evals

1. **Capture once.** With approval for that run, set `ACE_LIVE_SESSIONS_REMAINING` to the verified remaining count and run `npm run eval:capture` in a local terminal. Full capture reserves up to 22 prompt submissions against the cumulative 50-session limit. To run one case, use `npm run eval:capture -- E01`. The runner asks for confirmation before opening the browser. It runs as a guest, records attempted submissions, and saves transcripts, first-answer timings, and screenshots when available.
2. **Score and review.** Run `npm run eval:score -- eval-results/<run>` to grade the saved output in Promptfoo. Add a `review.json` in that run folder for rubric cases, keyed by case and trial, for example `{"E01:1":{"pass":true,"note":"Pricing matches the FAQ and the first line answers the question."}}`. The comment is an example of the format. Rerun scoring after review. Each score run writes a `scores/<timestamp>/report.md` and JSON. A run with failing or unresolved trials exits nonzero and still writes its report.
3. **Maintain the golden set.** Edit `evals/cases.json`, then run `npm run docs` to refresh the table in the submission. Each capture saves the dataset it used. Promptfoo reads the saved output through its Echo provider. Scoring uses local checks and human review with no model API key or additional Zillow sessions. Raw runs are gitignored.

## AI use

I used Codex to draft and simplify the Playwright specs, structure the Promptfoo harness and golden set, and organize the findings. The Jira tickets cite evidence from guest exploration. I verified the runner with synthetic responses. Part 3 records the status of the formal live run.
