import { signal } from '@preact/signals';
const msg = signal<{ text: string; undo?: () => void } | null>(null);
let timer = 0;
export function toast(text: string, undo?: () => void) {
  msg.value = { text, undo };
  clearTimeout(timer);
  timer = window.setTimeout(() => { msg.value = null }, undo ? 7000 : 3800);
}
export const Toast = () => (
  <div class="toast" role="status" aria-live="polite" data-on={!!msg.value}>
    {msg.value && <><span>{msg.value.text}</span>{msg.value.undo && <button onClick={() => { msg.value!.undo!(); msg.value = null }}>Deshacer</button>}</>}
  </div>
);
