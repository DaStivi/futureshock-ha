import { afterAll, describe, expect, test } from 'bun:test';
import { GlobalRegistrator } from '@happy-dom/global-registrator';

// A minimal DOM for this file only; src modules are imported after it exists.
GlobalRegistrator.register({ url: 'http://localhost/' });
afterAll(() => GlobalRegistrator.unregister());
const { guardTouches } = await import('../src/touch-guard');

const setup = () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = '<div class="light-tile"><span></span><input type="range" min="1" max="100" value="40"></div>';
  guardTouches(root);
  const tile = root.querySelector('.light-tile')!, slider = root.querySelector('input')!, seen: string[] = [];
  for (const type of ['input', 'change']) slider.addEventListener(type, () => seen.push(`${type} ${slider.value}`));
  tile.addEventListener('click', () => seen.push('click'));
  const fire = (el: Element, type: string, x = 0, y = 0) => el.dispatchEvent(Object.assign(new Event(type, { bubbles: true, composed: true }), { pointerType: 'touch', clientX: x, clientY: y, detail: 1 }));
  return { tile, slider, seen, fire };
};

describe('touch guard', () => {
  test('a slider under a scrolling finger keeps its value and sends nothing', () => {
    const { slider, seen, fire } = setup();
    fire(slider, 'pointerdown');
    slider.value = '90';
    fire(slider, 'input');
    fire(slider, 'pointermove', 2, -40);
    fire(slider, 'pointercancel');
    fire(slider, 'change');
    expect(seen).toEqual([]);
    expect(slider.value).toBe('40');
  });
  test('a tap on the slider sets it', () => {
    const { slider, seen, fire } = setup();
    fire(slider, 'pointerdown');
    slider.value = '90';
    fire(slider, 'input');
    fire(slider, 'pointerup');
    expect(seen).toEqual(['input 90', 'change 90']);
  });
  test('a finger that moved does not click a light', () => {
    const { tile, seen, fire } = setup();
    const span = tile.querySelector('span')!;
    fire(span, 'pointerdown');
    fire(span, 'pointermove', 0, 30);
    fire(span, 'click');
    expect(seen).toEqual([]);
    fire(span, 'pointerdown');
    fire(span, 'click');
    expect(seen).toEqual(['click']);
  });
});
