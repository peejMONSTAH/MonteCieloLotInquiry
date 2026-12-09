export const ENGRAVING_LIMIT = 32;

export function engravingNames(lot) {
  if (lot.status !== 'occupied') return [];
  return (lot.deceased ?? []).map((person) => person.name?.trim()).filter(Boolean);
}

// Keep the selected grave readable even when a route frames it from far away.
// Stable slot ordering avoids repainting the atlas just because distances change.
export function nearbyEngravings(records, camera, selectedId, hoveredId, limit = ENGRAVING_LIMIT, range = 125) {
  return records.map((record) => ({
    record,
    priority: record.id === selectedId ? 0 : record.id === hoveredId ? 1 : 2,
    distance: record.position.reduce((sum, value, axis) => sum + (value - camera[axis]) ** 2, 0),
  })).filter((item) => item.priority < 2 || item.distance <= range ** 2)
    .sort((a, b) => a.priority - b.priority || a.distance - b.distance || a.record.id.localeCompare(b.record.id))
    .slice(0, limit).map(({ record }) => record).sort((a, b) => a.id.localeCompare(b.id));
}
