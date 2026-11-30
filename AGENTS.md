# ACE test suite

- Write named, independent visitor scenarios. Use `@happy` for core journeys that justify a hotfix if broken, `@critical` for urgent regressions, and `@general` for broader coverage.
- Prefer roles and accessible names scoped to the relevant area. Use web-first assertions and wait for the outcome. Use a small helper when it removes real repetition.
- Assert the effect of an action. Check navigation requests for listing and sales handoffs. Keep the browser suite and CI read-only.
- Use the direct ACE URL for regression. Verify the Zillow host integration separately. Run `npm run typecheck` and the affected specs. Inspect the first failure trace before changing an expectation.
- Run live chat only after Ovi approves the run and confirms the remaining session count. The first live chat check is skipped. For the live history suite, Ovi sets `ACE_RUN_LIVE_CHAT_TESTS=1` and the verified budget. For eval capture, Ovi supplies the terminal confirmation. Keep transcripts and raw traces out of Git.
