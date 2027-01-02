import { describe, expect, test } from 'bun:test';
import { blocks, entityOf, inPolygon, openings, hexColor, movement } from '../src/house3d/sh3d';

describe('3D plan', () => {
  const wall = { id: 'w', level: 'l', x1: 0, y1: 0, x2: 400, y2: 0, thickness: 20, h1: 250, h2: 250 };
  const door = { tag: 'doorOrWindow', name: 'Door', level: 'l', x: 100, y: 0, elevation: 0, width: 90, depth: 20, height: 200, angle: 0, model: '1', mirrored: false, materials: [], cut: { thickness: 1, distance: 0, width: 1, left: 0 } };
  test('a door in the wall leaves a hole with a lintel above it', () => {
    const holes = openings(wall, [door]);
    expect(holes).toEqual([{ from: 55, to: 145, bottom: 0, top: 200 }]);
    expect(blocks(0, 400, 250, holes)).toEqual([{ from: 0, to: 55, bottom: 0, top: 250 }, { from: 55, to: 145, bottom: 200, top: 250 }, { from: 145, to: 400, bottom: 0, top: 250 }]);
  });
  test('a window elsewhere or across the wall cuts nothing', () => {
    expect(openings(wall, [{ ...door, y: 200 }])).toEqual([]);
    expect(openings(wall, [{ ...door, angle: Math.PI / 2 }])).toEqual([]);
  });
  test('entities come from the name or the mapping', () => {
    expect(entityOf('light.bar')).toBe('light.bar');
    expect(entityOf('Lampe Bad')).toBeUndefined();
    expect(entityOf('Lampe Bad', { 'Lampe Bad': 'switch.bad' })).toBe('switch.bad');
  });
  test('helpers', () => {
    expect(inPolygon(5, 5, [[0, 0], [10, 0], [10, 10], [0, 10]])).toBe(true);
    expect(hexColor('FF6B6B6B')).toBe('#6b6b6b');
  });
  test('the leaf of a door drawn open follows its hinge, the frame stays', () => {
    const moved = [{ name: 'sweethome3d_hinge_1', matrix: [0, 0, -1, 0, 0, 1, 0, 0, 1, 0, 0, 0] }];
    expect(movement('sweethome3d_opening_on_hinge_1_door', moved)).toEqual(moved[0]!.matrix);
    expect(movement('sweethome3d_opening_on_hinge_1', moved)).toEqual(moved[0]!.matrix);
    for (const part of ['frame', 'sweethome3d_hinge_1_3', 'sweethome3d_opening_on_hinge_12_door']) expect(movement(part, moved)).toBeUndefined();
  });
});
