import { describe, expect, test } from 'bun:test';
import { toGerman } from '../src/de';
import { chargeState } from '../src/tesla';
describe('local additions', () => {
  test('German words and patterns', () => {
    expect(toGerman('Nothing playing')).toBe('Keine Wiedergabe');
    expect(toGerman('3 lights are on')).toBe('3 Lichter sind an');
    expect(toGerman('Locked · Asleep')).toBe('Verriegelt · Schläft');
  });
  test('tesla_custom binary charging sensor', () => {
    const s = (v: Record<string, string>) => (k: string) => v[k];
    expect(chargeState('tesla', s({ charging: 'on' }) as any)).toBe('charging');
    expect(chargeState('tesla', s({ charging: 'off', plugged: 'off' }) as any)).toBe('disconnected');
  });
});

import { findTodoLists } from '../src/todo';
describe('to-do discovery', () => {
  test('skips hidden and excluded lists', () => {
    const states = { 'todo.b': { attributes: { friendly_name: 'B' } }, 'todo.a': { attributes: {} }, 'todo.h': {}, 'todo.x': {}, 'light.a': {} };
    expect(findTodoLists({ states, entities: { 'todo.h': { hidden: true } } }, ['todo.x'])).toEqual([{ entity: 'todo.a', name: 'a' }, { entity: 'todo.b', name: 'B' }]);
  });
});
