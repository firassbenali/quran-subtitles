// Turns the engine's position events into what the screen shows. Keeps the last place while unsure.
export function follow(previous, event) {
  if (event.type !== 'position') return previous;
  const top = event.observed[0];
  if (event.state === 'locked' && top) return { status: 'following', ...top.word };
  if (previous.surah) return { ...previous, status: 'searching' };
  return { status: 'listening' };
}
