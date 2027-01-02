import { describe, expect, test } from 'bun:test';
import { Box3, BufferAttribute, BufferGeometry, Vector3 } from 'three';
import { projectTexture, triangulate } from '../src/house3d/obj';

describe('model faces', () => {
  // A door frame as one U-shaped face: two posts and a lintel around an opening.
  const corners = [[0, 0], [1, 0], [1, 9], [9, 9], [9, 0], [10, 0], [10, 10], [0, 10]];
  const text = corners.map(([x, y]) => `v ${x} ${y} 0`).join('\n') + '\nf 1 2 3 4 5 6 7 8';

  test('a concave frame is cut into triangles that leave the opening free', () => {
    const faces = triangulate(text).split('\n').filter(l => l.startsWith('f '));
    let area = 0;
    for (const face of faces) {
      const [a, b, c] = face.slice(2).split(' ').map(i => corners[Number(i) - 1]!);
      const signed = ((b![0]! - a![0]!) * (c![1]! - a![1]!) - (c![0]! - a![0]!) * (b![1]! - a![1]!)) / 2;
      expect(signed).toBeGreaterThan(0); // same winding as the face
      area += signed;
    }
    expect(area).toBeCloseTo(100 - 8 * 9);
  });
  test('triangles stay as they are', () => {
    expect(triangulate('v 0 0 0\nv 1 0 0\nv 0 1 0\nf 1/1/1 2/2/1 3/3/1')).toContain('f 1/1/1 2/2/1 3/3/1');
  });
  test('a picture without coordinates is spread across the face it is on', () => {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 1, 300, 0, 1, 300, 200, 1]), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
    projectTexture(g, new Box3(new Vector3(0, 0, 0), new Vector3(300, 200, 1)));
    expect([...g.getAttribute('uv').array]).toEqual([0, 0, 1, 0, 1, 1]);
  });
});
