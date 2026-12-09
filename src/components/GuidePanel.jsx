import { useCallback, useEffect, useRef, useState } from 'react';

export function GuideIcon({ kind, ...props }) {
  const paths = {
    gate: <><path d="M3 19V6h3v13M18 19V6h3v13M6 8h12M6 17h12M9 8v9M12 8v9M15 8v9" /><path d="M2 6h5M17 6h5M2 19h20" /></>,
    chapel: <><path d="m4 10 8-6 8 6v10H4ZM10 20v-6h4v6M12 2v6M10 4h4" /></>,
    search: <><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5 5" /></>,
    pin: <><path d="M19 10c0 5-7 10-7 10S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2.2" /></>,
    chevron: <path d="m8 10 4 4 4-4" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
  };
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[kind]}</svg>;
}

// A non-modal map panel: the map remains interactive while its middle scrolls.
export default function GuidePanel({ id, label, title, description, icon, facts, onClose, onAction, children }) {
  const panel = useRef(null);
  const timer = useRef(null);
  const pending = useRef(false);
  const restoreFocus = useRef(false);
  const previousFocus = useRef(null);
  const callbacks = useRef({ onClose, onAction });
  callbacks.current = { onClose, onAction };
  const [leaving, setLeaving] = useState(false);

  const dismiss = useCallback((action) => {
    if (pending.current) return;
    pending.current = true;
    restoreFocus.current = !action;
    setLeaving(true);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    timer.current = setTimeout(() => {
      if (action) callbacks.current.onAction(action);
      else callbacks.current.onClose();
    }, reduced ? 0 : 200);
  }, []);

  useEffect(() => {
    const element = panel.current;
    if (!previousFocus.current) previousFocus.current = document.activeElement;
    element?.focus({ preventScroll: true });
    const keydown = (event) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        dismiss();
      }
    };
    document.addEventListener('keydown', keydown);
    return () => {
      clearTimeout(timer.current);
      document.removeEventListener('keydown', keydown);
      const previous = previousFocus.current;
      if (restoreFocus.current && previous instanceof HTMLElement && previous.isConnected
        && (element?.contains(document.activeElement) || document.activeElement === document.body)) {
        previous.focus({ preventScroll: true });
      }
    };
  }, [dismiss]);

  return (
    <section ref={panel} role="dialog" tabIndex={-1} aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`} data-map-panel data-state={leaving ? 'leaving' : 'open'}
      className="landmark-panel">
      <div className="landmark-panel__handle" aria-hidden="true" />
      <header className="landmark-panel__header">
        <div className="landmark-panel__topline">
          <span className="landmark-panel__label"><GuideIcon kind={icon} />{label}</span>
          <button type="button" className="landmark-panel__close" onClick={() => dismiss()}
            aria-label={id === 'entrance-guide' ? 'Close entrance information' : 'Close visitor guide'}>
            <GuideIcon kind="close" />
          </button>
        </div>
        <h2 id={`${id}-title`} className="font-display landmark-panel__title">{title}</h2>
        <p id={`${id}-description`} className="landmark-panel__description">{description}</p>
        {facts && <dl className="landmark-panel__facts">
          {facts.map(([value, name]) => <div key={name}>
            <dt>{name}</dt><dd className="font-display">{value}</dd>
          </div>)}
        </dl>}
      </header>
      <div className="landmark-panel__body scroll-slim">{children((action) => dismiss(action))}</div>
      <footer className="landmark-panel__footer">
        <button type="button" className="landmark-panel__primary" onClick={() => dismiss('person')}>
          <GuideIcon kind="search" />Find a loved one
        </button>
        <div className="landmark-panel__secondary">
          <button type="button" onClick={() => dismiss('lot')}>Search by lot ID</button>
          <button type="button" onClick={() => dismiss('explore')}>Explore blocks</button>
        </div>
        <p><GuideIcon kind="pin" width="13" height="13" />General Santos City</p>
      </footer>
    </section>
  );
}
