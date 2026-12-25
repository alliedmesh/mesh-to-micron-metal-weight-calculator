import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SIEVES, sieveToMicron, micronToSieve, wovenMesh, solidWeight, holeGrid,
  perforatedSheet, wedgeWirePanel, perforatedDxf,
} from '../src/index.js';

const close = (a, b, tolerance) => assert.ok(Math.abs(a - b) <= tolerance, `${a} is not within ${tolerance} of ${b}`);

test('standard sieves', () => {
  assert.equal(sieveToMicron(100), 150);
  assert.equal(sieveToMicron(200), 75);
  assert.equal(sieveToMicron(325), 45);
  assert.equal(sieveToMicron(101), null);
  for (const [n] of SIEVES) assert.equal(micronToSieve(sieveToMicron(n)).number, n);
  assert.deepEqual(micronToSieve(149), { number: 100, micron: 150 });
  assert.equal(micronToSieve(5), null);
});

test('woven mesh: same mesh number, different wire', () => {
  for (const [wire, opening, open, weight] of [[0.08, 174, 46.9, 0.33], [0.1, 154, 36.8, 0.53], [0.11, 144, 32.1, 0.65], [0.125, 129, 25.8, 0.85]]) {
    const r = wovenMesh({ mesh: 100, wire });
    close(r.opening, opening, 0.5);
    close(r.openArea, open, 0.05);
    close(r.weight, weight, 0.005);
  }
  assert.throws(() => wovenMesh({ mesh: 100, wire: 0.3 }), RangeError);
});

test('solid shapes against hand calculation', () => {
  close(solidWeight('plate', { width: 1000, length: 1000, thickness: 2 }), 15.7, 1e-9);
  close(solidWeight('pipe', { outside: 114.3, wall: 3, length: 1000 }), Math.PI * 3 * 111.3 * 1000 * 7850 / 1e9, 1e-9);
  close(solidWeight('tube', { a: 50, b: 50, wall: 2, length: 1000 }), 384 * 7850 / 1e6, 1e-9);
  close(solidWeight('bar', { diameter: 20, length: 1000 }), 2.466, 0.001);
  close(solidWeight('square', { side: 20, length: 1000 }), 3.14, 1e-9);
  close(solidWeight('hex', { flats: 20, length: 1000 }), 2.719, 0.001);
  close(solidWeight('angle', { a: 50, b: 50, thickness: 5, length: 1000 }), 475 * 7850 / 1e6, 1e-9);
  assert.throws(() => solidWeight('pipe', { outside: 10, wall: 6, length: 1 }), RangeError);
  assert.throws(() => solidWeight('bar', { length: 1000 }), RangeError);
  assert.throws(() => solidWeight('star', { length: 1000 }), RangeError);
});

test('every hole lies inside the plain edge and none overlap', () => {
  for (const pattern of ['triangle', 'straight', 'square']) {
    for (const [width, length, hole, pitch, margin] of [[200, 300, 5, 8, 10], [101, 97, 3, 5, 0], [50, 50, 10, 15, 7]]) {
      const g = holeGrid({ width, length, hole, pitch, margin, pattern });
      const at = [];
      for (let j = 0; j < g.rows; j++) for (let i = 0; i < (j % 2 ? g.perOddRow : g.perRow); i++) at.push([g.x0 + i * pitch + (j % 2 ? g.shift : 0), g.y0 + j * g.rowPitch]);
      assert.equal(at.length, g.count);
      for (const [x, y] of at) {
        assert.ok(x - hole / 2 >= margin - 1e-6 && x + hole / 2 <= width - margin + 1e-6);
        assert.ok(y - hole / 2 >= margin - 1e-6 && y + hole / 2 <= length - margin + 1e-6);
      }
      for (let a = 0; a < at.length; a++) for (let b = a + 1; b < at.length; b++) assert.ok(Math.hypot(at[a][0] - at[b][0], at[a][1] - at[b][1]) >= pitch - 1e-6);
    }
  }
});

test('perforated sheet', () => {
  const r = perforatedSheet({ width: 1000, length: 2000, thickness: 2, hole: 5, pitch: 8, margin: 10 });
  close(r.openArea, 35.43, 0.01);
  close(r.solid, 31.72, 1e-9);
  close(r.weight, r.solid * (1 - r.openAreaOfSheet / 100), 1e-9);
  assert.ok(r.openAreaOfSheet < r.openArea);
  assert.throws(() => perforatedSheet({ width: 100, length: 100, thickness: 1, hole: 5, pitch: 5 }), RangeError);
});

test('wedge wire panel', () => {
  const r = wedgeWirePanel({ width: 1000, length: 1000, slot: 0.5, face: 1.8, height: 2.9, barThickness: 3, barHeight: 22, barSpacing: 50 });
  close(r.openArea, 21.74, 0.01);
  close(r.weight, (0.72 * 1.8 * 2.9 / 2.3 + 66 / 50) * 7.93, 1e-9);
});

test('DXF has one circle for each hole', () => {
  const o = { width: 200, length: 300, hole: 5, pitch: 8, margin: 10 };
  const dxf = perforatedDxf(o);
  assert.equal(dxf.match(/^CIRCLE\r$/gm).length, holeGrid(o).count);
  assert.ok(dxf.endsWith('EOF\r\n'));
  assert.equal(perforatedDxf({ ...o, pattern: 'square' }).match(/^POLYLINE\r$/gm).length, holeGrid({ ...o, pattern: 'square' }).count);
});
