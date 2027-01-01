/**
 * Scrolling with a finger must not switch or dim anything.
 * Sliders jump to the finger as soon as it lands, before the browser knows it is a scroll: their events
 * are held back until the finger moves sideways, or lifts without having moved (a tap).
 * Lights and rooms also ignore the click of a finger that moved, or that only stopped a scrolling page.
 */
const SLOP = 8;
/** A page that scrolled this recently was still moving when the finger landed. */
const FLING_MS = 120;
const TILES = '.light-tile, .room-row, .light-group-heading';

interface Touch { x: number; y: number; moved: boolean; fling: boolean; scrolls: number; slider?: HTMLInputElement; value: string; open: boolean; }

/** One scroll listener for all cards, added with the first. */
let lastScroll = -Infinity;
let scrolls = 0;
let watching = false;
const onScroll = () => { lastScroll = performance.now(); scrolls++; };

export function guardTouches(root: ShadowRoot): void {
  if (!watching) { watching = true; document.addEventListener('scroll', onScroll, { capture: true, passive: true }); }
  let touch: Touch | undefined;
  const scrolled = (t: Touch) => t.fling || t.scrolls !== scrolls;
  const release = (slider: HTMLInputElement) => {
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    slider.dispatchEvent(new Event('change', { bubbles: true }));
  };
  root.addEventListener('pointerdown', event => {
    const e = event as PointerEvent;
    touch = undefined;
    if (e.pointerType !== 'touch') return;
    const target = e.composedPath()[0];
    const slider = target instanceof HTMLInputElement && target.type === 'range' ? target : undefined;
    touch = { x: e.clientX, y: e.clientY, moved: false, fling: performance.now() - lastScroll < FLING_MS, scrolls, slider, value: slider?.value ?? '', open: false };
  }, true);
  root.addEventListener('pointermove', event => {
    const e = event as PointerEvent;
    if (!touch) return;
    const dx = Math.abs(e.clientX - touch.x), dy = Math.abs(e.clientY - touch.y);
    if (Math.max(dx, dy) <= SLOP) return;
    touch.moved = true;
    if (touch.slider && !touch.open && dx > dy) { touch.open = true; touch.slider.dispatchEvent(new Event('input', { bubbles: true })); }
  }, true);
  root.addEventListener('pointerup', () => {
    const t = touch;
    if (t?.slider && !t.open && !t.moved && !scrolled(t)) { t.open = true; release(t.slider); }
  }, true);
  root.addEventListener('pointercancel', () => {
    if (touch?.slider && !touch.open) touch.slider.value = touch.value;
  }, true);
  for (const type of ['input', 'change']) root.addEventListener(type, e => {
    if (touch?.slider && !touch.open && e.target === touch.slider) e.stopImmediatePropagation();
  }, true);
  root.addEventListener('click', e => {
    const t = touch;
    // A click from the keyboard has no finger behind it.
    if (!t || (e as MouseEvent).detail === 0) return;
    if ((t.moved || scrolled(t)) && e.composedPath().some(n => n instanceof Element && n.matches(TILES))) { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
}
