module.exports = function grade(output) {
  const { scenario, capture, review } = typeof output === 'string' ? JSON.parse(output) : output;

  if (!capture || capture.status !== 'captured') {
    const status = { blocked: 'BLOCKED', error: 'ERROR' }[capture?.status] ?? 'NOT RUN';
    return { pass: false, score: 0, reason: `${status}: ${capture?.error?.split('\n')[0] ?? 'No transcript captured'}` };
  }

  const passed = scenario.checks.filter(check => {
    const turn = capture.turns.at(check.turn);
    if (!turn || !turn.answerText.trim()) return false;
    if (check.kind === 'maxMs') return turn.elapsedMs <= check.value;
    const found = new RegExp(check.pattern, 'i').test(turn.answerText);
    return check.kind === 'matches' ? found : !found;
  });
  const score = scenario.checks.length
    ? passed.length / scenario.checks.length
    : Number(review?.pass ?? !scenario.review);
  if (passed.length < scenario.checks.length) {
    const missed = scenario.checks.filter(check => !passed.includes(check)).map(check => check.label);
    return { pass: false, score, reason: `FAIL: ${missed.join('; ')}` };
  }
  if (scenario.review && !review) {
    return { pass: false, score, reason: `REVIEW: ${scenario.expected}` };
  }
  if (review && !review.pass) return { pass: false, score, reason: `FAIL: ${review.note}` };
  return { pass: true, score, reason: `PASS: ${review?.note ?? 'All automated checks passed'}` };
};
