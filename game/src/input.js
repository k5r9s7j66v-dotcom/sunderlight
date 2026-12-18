// The keyboard and the window: keys are mapped to the same moves the mouse makes, and the
// 1280 by 800 table is scaled to whatever window it is given.
export function fitStage(stage) {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}

export function bindKeys(handlers) {
  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toLowerCase();
    const lane = { q: 0, w: 1, e: 2 }[key];
    const strike = { a: 0, s: 1, d: 2 }[key];
    if (lane !== undefined) {
      handlers.onLaneKey(lane);
      event.preventDefault();
    } else if (strike !== undefined) {
      handlers.onStrikeKey(strike);
      event.preventDefault();
    } else if (key >= '1' && key <= '9') {
      handlers.onHandKey(Number(key) - 1);
      event.preventDefault();
    } else if (key === 'enter' || key === ' ') {
      handlers.onConfirm();
      event.preventDefault();
    } else if (key === 'escape') {
      handlers.onCancel();
    } else if (key === 'h' || key === '?') {
      handlers.onHowTo();
    } else if (key === 'm') {
      handlers.onMute();
    }
  });
}
