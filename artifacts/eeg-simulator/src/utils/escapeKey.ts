import { useEffect, useRef } from 'react';

/**
 * Escape closes one thing: the layer opened last. Each panel used to listen on the
 * window by itself, so one press ran every listener at once: it closed an info panel
 * AND left the lesson under it, and on a phone closed an info sheet and the sheet
 * beneath it. Layers here register in the order they open, so the last one in the
 * stack is the one on top.
 */
const stack: Array<{ current: () => void }> = [];

const onKey = (e: KeyboardEvent) => {
  if (e.key !== 'Escape' || e.defaultPrevented || stack.length === 0) return;
  e.preventDefault();
  stack[stack.length - 1].current();
};

/** While `active`, Escape runs `onEscape` if this is the topmost open layer. */
export function useEscape(onEscape: () => void, active = true) {
  const ref = useRef(onEscape);
  ref.current = onEscape;
  useEffect(() => {
    if (!active) return;
    const entry = { current: () => ref.current() };
    if (stack.length === 0) window.addEventListener('keydown', onKey);
    stack.push(entry);
    return () => {
      stack.splice(stack.indexOf(entry), 1);
      if (stack.length === 0) window.removeEventListener('keydown', onKey);
    };
  }, [active]);
}
