import { create } from 'zustand';

export interface Toast { text: string; undo?: () => void; id: number }
export const useToast = create<{ toast: Toast | null }>(() => ({ toast: null }));
let timer = 0, n = 0;
/** A short message at the bottom. It leaves after 4 seconds; with Undo it stays 8, and pauses while it has focus. */
export function say(text: string, undo?: () => void) {
  clearTimeout(timer);
  useToast.setState({ toast: { text, undo, id: ++n } });
  timer = window.setTimeout(hush, undo ? 8000 : 4000);
}
export function hush() { clearTimeout(timer); useToast.setState({ toast: null }); }
export const holdToast = () => clearTimeout(timer);
