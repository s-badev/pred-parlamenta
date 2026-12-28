export const STEP_MS = 1000 / 60;
const MAX_STEPS = 5;

/**
 * Фиксирана стъпка: симулацията върви с 60 стъпки в секунда на всеки екран.
 * Връща каква част от следващата стъпка е минала (0-1), за плавно рисуване на 120 и 144 Hz.
 * След замръзване на таба наваксва най-много 5 стъпки, вместо да превърти мача.
 */
export function createStepper(step: () => void) {
  let left = 0;
  return (deltaMs: number): number => {
    left = Math.min(left + Math.max(0, deltaMs), STEP_MS * MAX_STEPS);
    // Малкият толеранс пази 60 Hz екран от пропуснат кадър заради закръгляне.
    while (left >= STEP_MS - 0.01) {
      left -= STEP_MS;
      step();
    }
    return Math.max(0, left / STEP_MS);
  };
}

export function startLoop(frame: (deltaMs: number) => void): () => void {
  let id = 0;
  let last: number | null = null;
  const tick = (now: number) => {
    id = requestAnimationFrame(tick);
    frame(last === null ? STEP_MS : now - last);
    last = now;
  };
  id = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(id);
}
