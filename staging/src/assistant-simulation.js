// Offline-only request rehearsal. It never accesses an AI service or writes data.
const SPORTS = new Set(['football', 'boys-basketball', 'girls-basketball']);
export function simulateAssistant(input) {
  if (!input || typeof input !== 'object' || typeof input.request !== 'string' || !input.request.trim() || input.request.length > 2000)
    throw new Error('Enter a request of 1–2000 characters.');
  const ctx = input.context;
  if (!ctx || !SPORTS.has(ctx.sport) || typeof ctx.opponent !== 'string' || !ctx.opponent.trim() || ctx.opponent.length > 100 || !/^\d{4}-\d{2}-\d{2}$/.test(ctx.date || ''))
    throw new Error('Select a sport and game first.');
  const text = input.request.toLowerCase();
  const isQuestionAboutEditing = /\b(how|when|why|what)\b.{0,40}\b(add|update|populate|enter|save|refresh|build|prepare|create)\b/.test(text);
  const write = !isQuestionAboutEditing && (/\b(add|update|populate|enter|save|refresh|build|prepare|create)\b/.test(text) || /\b(full|complete|entire|in-depth)\b.{0,30}\b(packet|prep|research|analysis)\b/.test(text));
  const ambiguous = !write && /\b(get|find)\b/.test(text) && /\b(stats|roster|statistics)\b/.test(text);
  return {
    simulation: true,
    context: {sport: ctx.sport, opponent: ctx.opponent, date: ctx.date, tab: String(ctx.tab || '').slice(0, 50)},
    action: ambiguous ? 'clarify' : write ? 'update-request' : 'answer-only',
    message: ambiguous ? 'Would you like this in chat or added to the desk?' : write ? 'Simulation only: an update was requested. No research was performed and nothing was saved.' : 'Simulation only: this would be answered in chat. No research was performed and nothing was changed.',
  };
}
