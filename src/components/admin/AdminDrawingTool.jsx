import { useRef, useState } from 'react';
import { MAP, MAX_INTERMENTS, STATUS, TYPES, capacityOf } from '../../constants';
import { signedArea } from '../../lib/geometry';
import { validateLots } from '../../lib/lotsApi';

export function useAdminDrawing() {
  const [points, setPoints] = useState(null);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState('');

  function finish() {
    if (points.length < 3 || Math.abs(signedArea(points)) < 1) {
      setError('Add at least three corners that enclose an area.');
      return;
    }
    setDraft({ points });
    setPoints(null);
    setError('');
  }

  return {
    draft, setDraft, error, setError,
    start() { setDraft(null); setPoints([]); setError(''); },
    reset() { setDraft(null); setPoints(null); setError(''); },
    drawing: points && {
      points, finish,
      add(point) {
        const [x, y] = point;
        if (x < 0 || x > MAP.width || y < 0 || y > MAP.height) return;
        const rounded = point.map((value) => Number(value.toFixed(2)));
        setPoints((previous) => previous.some(([px, py]) => px === rounded[0] && py === rounded[1])
          ? previous : [...previous, rounded]);
      },
      undo() { setPoints((previous) => previous.slice(0, -1)); },
    },
  };
}

function downloadLots(lots) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(lots, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'lots.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function AdminDrawingTool({ lots, onChange, admin }) {
  const input = useRef(null);
  const { drawing, draft, setDraft, error, setError, reset, start } = admin;
  const [notice, setNotice] = useState('');

  function commit(lot) {
    const next = draft.originalId
      ? lots.map((current) => current.id === draft.originalId ? lot : current)
      : [...lots, lot];
    try {
      onChange(validateLots(next));
      reset();
      setNotice(`Saved lot ${lot.id}.`);
    } catch (problem) {
      setError(problem.message);
    }
  }

  async function importFile(event) {
    const [file] = event.target.files;
    event.target.value = '';
    if (!file) return;
    try {
      const imported = validateLots(JSON.parse(await file.text()));
      onChange(imported);
      reset();
      setNotice(`Imported ${imported.length} lots.`);
    } catch (problem) {
      setError(`Import failed. ${problem.message}`);
    }
  }

  return (
    <section aria-labelledby="admin-heading" className="card p-5">
      <h2 id="admin-heading" className="font-display text-2xl">Trace lots</h2>
      <p className="mt-1 text-sm text-muted">Draw corners on the map, then double-click the final corner or choose Finish polygon. Export your work before reloading.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {drawing ? <>
          <button type="button" className="primary-button" onClick={drawing.finish}>Finish polygon</button>
          <button type="button" className="secondary-button" onClick={drawing.undo} disabled={!drawing.points.length}>Undo vertex</button>
          <button type="button" className="secondary-button" onClick={reset}>Cancel drawing</button>
        </> : <button type="button" className="primary-button" onClick={() => { setNotice(''); start(); }} disabled={Boolean(draft)}>Draw a lot</button>}
        <button type="button" className="secondary-button" onClick={() => downloadLots(lots)}>Export JSON</button>
        <button type="button" className="secondary-button" onClick={() => input.current.click()}
          disabled={Boolean(drawing || draft)}>Import JSON</button>
        <input ref={input} type="file" accept=".json,application/json" hidden onChange={importFile} />
      </div>
      {drawing && <p role="status" className="mt-3 text-sm">{drawing.points.length} vertices</p>}
      {error && <p role="alert" className="mt-3 font-medium text-amber">{error}</p>}
      {notice && <p role="status" className="mt-3 text-sm text-forest">{notice}</p>}
      {draft && <form className="mt-4 rounded-lg border border-line p-4" onSubmit={(event) => {
        event.preventDefault();
        const fields = Object.fromEntries(new FormData(event.currentTarget));
        const deceased = fields.deceased.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
          const [name, born, died] = line.split(';').map((part) => part.trim());
          return { name, born: born || null, died: died || null };
        });
        commit({ ...fields, row: Number(fields.row), number: Number(fields.number), interments: Number(fields.interments),
          price: fields.price === '' ? null : Number(fields.price), deceased, points: draft.points });
      }}>
        <h3 className="mb-3 font-semibold">{draft.originalId ? 'Edit lot details' : 'New lot details'}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            ['id', 'Lot ID', 'text'], ['section', 'Section', 'text'], ['row', 'Row', 'number'],
            ['number', 'Number', 'number'], ['interments', `Interments (0–${MAX_INTERMENTS}; niches 0–1)`, 'number'],
            ['price', 'Price (PHP)', 'number'], ['notes', 'Notes', 'text'],
          ].map(([name, label, type]) => (
            <label key={name} className={`block text-sm font-semibold ${name === 'notes' ? 'sm:col-span-2' : ''}`}>{label}
              <input className="field mt-1 w-full" name={name} type={type} defaultValue={draft[name] ?? (name === 'interments' ? 0 : '')}
                min={['price', 'interments'].includes(name) ? 0 : 1} max={name === 'interments' ? MAX_INTERMENTS : undefined} step={name === 'price' ? '0.01' : '1'}
                required={!['price', 'notes'].includes(name)} />
            </label>
          ))}
          {Object.entries({ status: Object.keys(STATUS), type: TYPES }).map(([name, choices]) => (
            <label key={name} className="block text-sm font-semibold capitalize">{name}
              <select className="field mt-1 w-full capitalize" name={name} defaultValue={draft[name] ?? choices[0]}>
                {choices.map((choice) => <option key={choice} value={choice}>{STATUS[choice]?.label ?? choice}</option>)}
              </select>
            </label>
          ))}
          <label className="block text-sm font-semibold sm:col-span-2">Interred, one per line
            <span className="block text-xs font-normal text-muted">Name; born YYYY-MM-DD; died YYYY-MM-DD</span>
            <textarea className="field mt-1 w-full font-mono text-xs" name="deceased" rows={4}
              defaultValue={(draft.deceased ?? []).map(({ name, born, died }) => [name, born ?? '', died ?? ''].join('; ')).join('\n')} />
          </label>
        </div>
        <div className="mt-4 flex gap-2">
          <button type="submit" className="primary-button">Save lot</button>
          <button type="button" className="secondary-button" onClick={reset}>Cancel</button>
        </div>
      </form>}
      <h3 className="mb-2 mt-5 text-sm font-semibold">{lots.length} lots in this map</h3>
      <ul className="max-h-72 divide-y divide-line overflow-y-auto rounded-lg border border-line">
        {lots.map((lot) => <li key={lot.id} className="flex flex-wrap items-center justify-between gap-x-2 px-3 py-1">
          <span className="text-sm"><strong>{lot.id}</strong> · {STATUS[lot.status].label} · {lot.interments}/{capacityOf(lot.section)}</span>
          <div className="flex">
            <button type="button" className="min-h-11 px-3 text-sm font-semibold text-forest" aria-label={`Edit lot ${lot.id}`}
              disabled={Boolean(drawing || draft)} onClick={() => {
                setNotice(''); setError(''); setDraft({ ...lot, originalId: lot.id });
              }}>Edit</button>
            <button type="button" className="min-h-11 px-3 text-sm font-semibold text-amber" aria-label={`Delete lot ${lot.id}`}
              disabled={Boolean(drawing || draft)} onClick={() => {
                if (window.confirm(`Delete lot ${lot.id} from this map?`)) {
                  onChange(lots.filter(({ id }) => id !== lot.id));
                  setNotice(`Deleted lot ${lot.id}.`);
                }
              }}>Delete</button>
          </div>
        </li>)}
      </ul>
    </section>
  );
}
