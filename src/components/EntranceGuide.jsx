import GuidePanel, { GuideIcon } from './GuidePanel';

const ARRIVAL = [
  { title: 'Enter on the right', body: 'Keep right around the island and use the lane marked ENTRANCE.' },
  { title: 'Pass the guardhouse', body: 'Slow down at the gate. The guards can help you find a block or niche wall.' },
  { title: 'Continue to the chapel', body: 'Follow the tree-lined avenue for about 100 m. Keep right around the chapel roundabout, going counterclockwise.' },
  { title: 'Use the exit lane to leave', body: 'On your way out, follow the lane marked EXIT ONLY on the other side of the island.' },
];

export default function EntranceGuide({ totals, blocks, onClose, onAction }) {
  const lots = Object.values(totals).reduce((sum, count) => sum + count, 0);
  const facts = [
    [lots.toLocaleString(), 'Lots'],
    [(totals.available ?? 0).toLocaleString(), 'Available'],
    [blocks, 'Blocks'],
    ['2', 'Niche walls'],
  ];

  return (
    <GuidePanel id="entrance-guide" label="Main entrance" icon="gate" title="Welcome to Monte Cielo"
      description="Follow the avenue past the chapel to reach every lot and niche."
      facts={facts} onClose={onClose} onAction={onAction}>
      {(act) => <>
        <div className="landmark-panel__section-heading">
          <h3>Arriving by car</h3><span>Keep right</span>
        </div>
        <ol className="landmark-timeline">
          {ARRIVAL.map((step, i) => <li key={step.title}>
            <span className="landmark-timeline__number" aria-hidden="true">{i + 1}</span>
            <div><h4>{step.title}</h4><p>{step.body}</p></div>
          </li>)}
        </ol>
        <details className="landmark-details">
          <summary><span><GuideIcon kind="pin" />Around the grounds</span><GuideIcon kind="chevron" /></summary>
          <div className="landmark-details__body">
            <dl>
              <div><dt>Chapel</dt><dd>On the roundabout, just inside the gate.</dd></div>
              <div><dt>Blocks</dt><dd>Lettered lawn blocks on both sides of the avenue.</dd></div>
              <div><dt>Niches</dt><dd>Blocks N and P are niche walls.</dd></div>
            </dl>
            <button type="button" className="landmark-panel__text-action" onClick={() => act('chapel')}>
              <GuideIcon kind="chapel" width="17" height="17" />Visit the chapel
            </button>
          </div>
        </details>
      </>}
    </GuidePanel>
  );
}
