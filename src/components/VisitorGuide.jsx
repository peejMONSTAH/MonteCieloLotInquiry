import GuidePanel, { GuideIcon } from './GuidePanel';

const STEPS = [
  { title: 'Search for a loved one', body: 'Choose Loved one in the sidebar and type a name. Suggestions include life dates and lot details to help you find the right person.', action: 'person', label: 'Search by name' },
  { title: 'Follow the walking route', body: 'The map draws a route from the gate with directions, distance and walking time. Keep right around the chapel roundabout, going counterclockwise.' },
  { title: 'Find a lot by its ID', body: 'Choose Lot ID and enter a number such as A1-01-02. The map takes you to the lot and opens its details.' },
  { title: 'Explore the blocks', body: 'Select a block, then a lot to see its interments, price and inquiry options. Blocks N and P are niche walls.' },
];

const TIPS = [
  ['Drag', 'to move around the map'],
  ['Right-drag', 'or two fingers to rotate and tilt'],
  ['Scroll', 'or pinch to zoom'],
];

export default function VisitorGuide({ onClose, onAction }) {
  return (
    <GuidePanel id="visitor-guide" label="Visitor guide" icon="chapel" title="Welcome to the chapel"
      description="At the roundabout, just inside the gate. Every block is a short walk away."
      onClose={onClose} onAction={onAction}>
      {(act) => <>
        <div className="landmark-panel__section-heading"><h3>Finding your way</h3></div>
        <ol className="landmark-timeline">
          {STEPS.map((step, index) => <li key={step.title}>
            <span aria-hidden="true" className="landmark-timeline__number">{index + 1}</span>
            <div>
              <h4>{step.title}</h4><p>{step.body}</p>
              {step.action && <button type="button" onClick={() => act(step.action)} className="landmark-panel__text-action">{step.label}</button>}
            </div>
          </li>)}
        </ol>
        <details className="landmark-details">
          <summary><span><GuideIcon kind="pin" />Moving around the map</span><GuideIcon kind="chevron" /></summary>
          <div className="landmark-details__body"><dl>
            {TIPS.map(([key, text]) => <div key={key}><dt>{key}</dt><dd>{text}</dd></div>)}
          </dl></div>
        </details>
      </>}
    </GuidePanel>
  );
}
