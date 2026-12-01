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

1. Review the 19 cases in `evals/cases.json` and confirm approval before capture.
2. Set `ACE_LIVE_SESSIONS_REMAINING` to the verified count, run `npm run eval:capture`, and confirm in the terminal. To capture one case, pass its ID, for example `npm run eval:capture -- E17`.
3. Use the run folder printed by capture. Run `npm run eval:score -- eval-results/<run>`, then `npx promptfoo view .promptfoo` to review results. Filter by `priority = Critical` to review release-critical cases. Compare each finished reply with the expected behavior. Check the screenshot for readable content, easy-to-find guidance, and cards or links that agree with the reply.
4. Record a single verdict for the content and UI in the run folder's `review.json`, keyed by case and trial. For example, `{"E01:1":{"pass":true,"note":"Confirms both homes can be listed for free."}}`. Leave the verdict pending if evidence is missing. Run scoring again. It uses saved replies and consumes zero ACE sessions. The Markdown report is in `scores/<timestamp>/report.md`.
5. Keep the reviewed run as the baseline, including genuine ACE failures. Fix capture or grading errors before drawing conclusions. After a change to the model, prompts, retrieval, or reference content, compare against the baseline with the same cases and rubric.

### Optional local judge

With Node 22.22 or later, install the optional SDK in this checkout and sign in to Codex with ChatGPT. Run the judge on the same folder you passed to `eval:score`.

```sh
npm install --no-save --package-lock=false @openai/codex-sdk@0.169.1
codex login
npm run eval:judge -- eval-results/<reviewed-run>
```

Promptfoo sends the saved answer text and rubric to the judge model. The command sends zero ACE messages and saves a comparison in `judge/<timestamp>/report.md`. Review disagreements using the original replies and screenshots. The judge has no effect on the baseline verdicts or CI.

## AI use

I used Codex to draft and simplify the tests, build the Promptfoo harness, and structure the writeup. I checked the Playwright suite against ACE and verified the scoring workflow with sample transcripts.
