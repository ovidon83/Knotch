# ACE test suite

Use `SUBMISSION.md` for the strategy, scenario list, and findings. Regenerate it with `npm run docs` after editing the golden cases.

## Design tests around the visitor

- Start from the affected journey and write the expected outcome before choosing a locator. Prioritize role navigation, chat, and the handoff to a client's primary action. Prove one user outcome per test with the fewest checks that establish it.
- Write a short, independently runnable scenario with a clear name. Use a fresh browser context, test-owned state, and meaningful data. Make tests safe to rerun.
- Assert effects after actions. Verify the selected role led to its expected recommendation, a FAQ click changed its state, or a chat result belongs to the submitted question.
- When testing a link, verify its intended navigation. Intercept destinations when a click could leave the approved surface or start a sensitive flow. Never submit a listing or contact form.
- Test stable behavior with assertions. Capture generated responses for rubric-based evaluation of grounding, relevance, presentation, and other quality criteria. Keep facts and source expectations with the client.

## Playwright conventions

- Prefer scoped role and accessible name locators, labels, then stable test IDs or documented attributes. Use the `aceFrame` fixture for the embed and `page` for the host. Verify live locators on the relevant surface when authorized.
- Require unique targets. Use an explicit scope for shared labels and explain any intended positional choice. Avoid DOM chains, XPath, generated classes, and global text matches.
- Use Playwright actionability and web-first assertions. Wait for an observable state or event and register event waits before the triggering action. Avoid sleeps, forced clicks, blanket timeouts, and retries that conceal failures.
- Keep journeys and expectations readable in the spec. Fixtures manage setup, teardown, and reusable dependencies. Helpers perform repeatable actions or capture evidence. Extract only what has a real reuse case.
- Use the client profile for integration details and expected client-specific data. Add an optional journey only when a client implements it. Keep shared assertions strict for every configured client.
- Use automated accessibility scans as a baseline and retain the report. Check keyboard focus and screen reader behavior manually. Responsive tests should assert that important controls remain reachable and usable.

## Execution and review

- Run `npm run typecheck` and the affected read-only specs. Inspect the trace before changing a selector or expectation. Report what you ran, what failed, and which environment you tested. Distinguish a product defect, a test defect, and an environment block. Preserve the first failure trace when a rerun passes.
- Preserve the acceptance criteria when repairing a test. Document any changed expectation, skip, or accessibility exception with a reason and an issue or owner.
- Use one level per scenario. Local selects `@happy`. Pre-merge and post-deploy add `@critical`. Nightly also adds `@general`. Keep the checklist in sync. Keep chat submission in the separate eval runner. Run production checks as a guest and keep CI read-only. Chat submission requires Ovi's explicit approval for that run and the local interactive `eval:capture` command. Agents must never supply the confirmation or set the approval flag themselves. Leave retries disabled and count each live attempt against the exercise's 50-session cap.
- Keep credentials, private data, and raw live traces out of Git. Publish or share the exercise only with explicit authorization.
