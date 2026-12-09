import { useEffect, useId, useRef, useState } from 'react';
import { lotShareUrl } from '../lib/lotLinks';

function ShareIcon({ download = false }) {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {download ? <><path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5" /></>
      : <><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4" /></>}
  </svg>;
}

export default function LotShare({ lot }) {
  const id = useId();
  const input = useRef(null);
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState(null);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const url = lotShareUrl(lot.id);
  const ready = code?.url === url;

  useEffect(() => {
    if (!open) return undefined;
    let active = true;
    setFailed(false);
    import('qrcode').then((module) => (module.default ?? module).toDataURL(url, {
      width: 768, margin: 4, errorCorrectionLevel: 'M', color: { dark: '#14302a', light: '#ffffff' },
    })).then((data) => { if (active) setCode({ url, data }); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [open, url]);

  async function copyLink() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(url);
      setMessage('Link copied.');
    } catch {
      input.current?.focus({ preventScroll: true });
      input.current?.select();
      try {
        setMessage(document.execCommand('copy') ? 'Link copied.' : 'The link is selected. Copy it to share.');
      } catch { setMessage('The link is selected. Copy it to share.'); }
    }
  }

  async function share() {
    try {
      await navigator.share({ title: `Monte Cielo · Lot ${lot.id}`,
        text: `Lot ${lot.id} and walking directions from the main gate.`, url });
    } catch (error) {
      if (error.name !== 'AbortError') setMessage('Use Copy link to share this lot.');
    }
  }

  return <div className="lot-share">
    <button type="button" className="secondary-button w-full" aria-expanded={open} aria-controls={`${id}-content`}
      onClick={() => { setOpen((value) => !value); setMessage(''); }}>
      <ShareIcon />Share lot &amp; directions
    </button>
    {open && <section id={`${id}-content`} aria-label={`Share Lot ${lot.id}`} className="lot-share__content animate-fade">
      <div className="lot-share__heading"><h3>Lot {lot.id}</h3><span>Block {lot.section}</span></div>
      <p>Scan to open this lot and its walking directions from the main gate.</p>
      <div className="lot-share__qr">
        {ready ? <img src={code.data} width="192" height="192" alt={`QR code for Lot ${lot.id} and directions from the main gate`} />
          : <p role="status">{failed ? 'QR code unavailable. You can still copy the link below.' : 'Creating QR code…'}</p>}
      </div>
      <label className="lot-share__link-label" htmlFor={`${id}-link`}>Link to this lot</label>
      <input ref={input} id={`${id}-link`} className="field w-full text-sm" readOnly value={url} onFocus={(event) => event.target.select()} />
      <div className="lot-share__buttons">
        <button type="button" className="primary-button" onClick={copyLink}>Copy link</button>
        {ready ? <a className="secondary-button" href={code.data} download={`monte-cielo-${lot.id.toLowerCase()}-directions.png`}><ShareIcon download />Download QR</a>
          : <button type="button" className="secondary-button" disabled>Download QR</button>}
      </div>
      {typeof navigator.share === 'function' && <button type="button" className="ghost-button w-full justify-center mt-2" onClick={share}><ShareIcon />Share…</button>}
      <p role="status" aria-live="polite" className="lot-share__message">{message}</p>
    </section>}
  </div>;
}
