/**
 * The app's clock. The demo panel can set it to the evening of the sample story (22 Dec 2026, 7 pm).
 * Time still passes from there.
 */
const KEY = 'splitmate:clock';
export const STORY_NOW = new Date(2026, 11, 22, 19, 0).getTime();

let offset = 0;
let frozen: number | null = null;
try {
  const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { offset?: number; frozen?: number } | null;
  offset = saved?.offset ?? 0;
  frozen = saved?.frozen ?? null;
} catch { /* No storage: use the real time. */ }

export const now = () => frozen ?? Date.now() + offset;
export const onStoryDate = () => offset !== 0 || frozen !== null;
export function setClock(to: number | null) {
  frozen = null;
  offset = to === null ? 0 : to - Date.now();
  try { localStorage.setItem(KEY, JSON.stringify({ offset })); } catch { /* Fine without. */ }
}
