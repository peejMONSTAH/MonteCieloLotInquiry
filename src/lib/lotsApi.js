import { MAP, STATUS, TYPES, capacityOf, intermentRange } from '../constants';
import { signedArea } from './geometry';

export function validateLots(input) {
  if (!Array.isArray(input)) throw new Error('Expected an array of lots.');
  const ids = new Set();
  return input.map((lot, index) => {
    const { id, section, row, number, status, type, price, points, notes = '' } = lot ?? {};
    // Older files have no interment count: a full (occupied) lot holds its capacity, any other lot none.
    const capacity = capacityOf(typeof section === 'string' ? section.trim() : '');
    const interments = lot?.interments ?? (status === 'occupied' ? capacity : 0);
    const validPoints = Array.isArray(points) && points.length >= 3 &&
      points.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite) &&
        p[0] >= 0 && p[0] <= MAP.width && p[1] >= 0 && p[1] <= MAP.height) &&
      new Set(points.map((p) => p.join(','))).size === points.length && Math.abs(signedArea(points)) >= 1;
    if (typeof id !== 'string' || !id.trim() || typeof section !== 'string' || !section.trim() ||
        ![row, number].every((value) => Number.isSafeInteger(value) && value > 0) ||
        !Object.hasOwn(STATUS, status) || !TYPES.includes(type) ||
        !(price === null || Number.isFinite(price) && price >= 0) || typeof notes !== 'string' ||
        !validPoints) {
      throw new Error(`Lot ${index + 1} has invalid details or polygon coordinates.`);
    }
    if (!Number.isSafeInteger(interments) || interments < 0 || interments > capacity) {
      throw new Error(`Lot ${id.trim()} must have 0 to ${capacity} ${capacity === 1 ? 'interment' : 'interments'}.`);
    }
    const [min, max] = intermentRange(status, capacity);
    if (min > max) {
      throw new Error(`Lot ${id.trim()} holds ${capacity} interment, so it cannot be ${STATUS[status].label.toLowerCase()}.`);
    }
    if (interments < min || interments > max) {
      const allowed = min === max ? `${min}` : `${min} to ${max}`;
      throw new Error(`Lot ${id.trim()} is ${STATUS[status].label.toLowerCase()}, so it needs ${allowed} interments, not ${interments}.`);
    }
    const deceased = lot.deceased ?? [];
    const isDate = (value) => value === null || value === undefined || (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value));
    if (!Array.isArray(deceased) || deceased.length > interments || !deceased.every((person) =>
      person && typeof person.name === 'string' && person.name.trim() && isDate(person.born) && isDate(person.died) &&
      !(person.born && person.died && person.died < person.born))) {
      throw new Error(`Lot ${id.trim()} needs at most ${interments} named interments, each with a name and YYYY-MM-DD dates.`);
    }
    const key = id.trim().toUpperCase();
    if (ids.has(key)) throw new Error(`Duplicate lot ID: ${id.trim()}`);
    ids.add(key);
    return { id: id.trim(), section: section.trim(), row, number, status, type, price, interments,
      deceased: deceased.map(({ name, born = null, died = null }) => ({ name: name.trim(), born, died })), points, notes };
  });
}

export async function getLots() {
  const { default: data } = await import('../data/lots.json');
  return validateLots(data);
}
