import test from 'node:test';
import assert from 'node:assert/strict';
import { ENGRAVING_LIMIT, engravingNames, nearbyEngravings } from '../src/lib/engraving.js';

test('only occupied graves receive inscriptions, preserving all recorded names', () => {
  const deceased = [' María José Dela Cruz ', 'Luzviminda R. Buenaventura', 'Rogelio S. Santos', 'Consuelo P. Dizon']
    .map((name) => ({ name }));
  assert.deepEqual(engravingNames({ status: 'occupied', deceased }), deceased.map(({ name }) => name.trim()));
  for (const status of ['available', 'reserved', 'partial']) {
    assert.deepEqual(engravingNames({ status, deceased }), []);
  }
  assert.deepEqual(engravingNames({ status: 'occupied' }), []);
  assert.deepEqual(engravingNames({ status: 'occupied', deceased: [{}, { name: ' ' }] }), []);
});

test('nearby inscriptions stay within the atlas budget and retain a distant selected or hovered grave', () => {
  const records = Array.from({ length: 60 }, (_, i) => ({ id: `lot-${String(i).padStart(2, '0')}`, position: [i, 0, 0] }));
  const result = nearbyEngravings(records, [0, 0, 0], 'lot-59', 'lot-58');
  assert.equal(result.length, ENGRAVING_LIMIT);
  assert(result.some(({ id }) => id === 'lot-59'));
  assert(result.some(({ id }) => id === 'lot-58'));
  assert(!result.some(({ id }) => id === 'lot-30'));
  assert.deepEqual(nearbyEngravings(records, [0, 0, 0], null, null, 32, 2).map(({ id }) => id), ['lot-00', 'lot-01', 'lot-02']);
  assert.deepEqual(nearbyEngravings(records, [1000, 0, 0], 'lot-59', null).map(({ id }) => id), ['lot-59']);
});

test('atlas slots remain stable when the camera moves within the same group', () => {
  const records = [{ id: 'B', position: [1, 0, 0] }, { id: 'A', position: [-1, 0, 0] }];
  assert.deepEqual(nearbyEngravings(records, [-2, 0, 0]), nearbyEngravings(records, [2, 0, 0]));
});
