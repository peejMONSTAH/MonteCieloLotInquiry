const fold = (text) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export const lifeYears = ({ born, died }) => [born, died].map((date) => date?.slice(0, 4) ?? '?').join(' – ');

export function formatDate(date) {
  if (!date) return 'Unknown';
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' });
}

// Flat, searchable list of everyone interred, with the lot each person rests in.
export function buildPeopleIndex(lots) {
  return lots.flatMap((lot) => lot.deceased.map((person, index) => ({
    ...person, key: `${lot.id}#${index}`, lotId: lot.id, section: lot.section, row: lot.row,
    words: fold(person.name).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean),
    folded: fold(person.name),
  })));
}

// Every query word must start a word of the name. Names starting with the query come first.
export function searchPeople(index, query, limit = 8) {
  const terms = fold(query).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const results = [];
  for (const person of index) {
    if (terms.every((term) => person.words.some((word) => word.startsWith(term)))) {
      results.push(person);
    }
  }
  const first = terms[0];
  return results
    .sort((a, b) => Number(!a.folded.startsWith(first)) - Number(!b.folded.startsWith(first))
      || a.name.localeCompare(b.name))
    .slice(0, limit);
}

export { fold };
