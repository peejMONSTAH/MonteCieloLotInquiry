import { useState } from 'react';

export default function InquiryForm({ lotId, onCancel }) {
  const [submitted, setSubmitted] = useState(false);
  if (submitted) {
    return (
      <div role="status" className="animate-fade rounded-2xl border border-[#87bfa7]/50 bg-[#87bfa7]/10 p-5 text-center">
        <span aria-hidden="true" className="mx-auto grid h-10 w-10 place-items-center rounded-full bg-[#87bfa7]/25 text-[#156146]">
          <svg width="18" height="18" viewBox="0 0 16 16"><path d="m3.5 8.5 3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </span>
        <p className="mt-3 font-display text-xl font-semibold text-canopy">Thank you</p>
        <p className="mt-1 text-sm text-muted">Inquiry recorded for this demo.</p>
      </div>
    );
  }
  return (
    <form className="animate-fade space-y-3.5 rounded-2xl border border-line p-4" onSubmit={(event) => {
      event.preventDefault();
      console.info('Lot inquiry', { lotId, ...Object.fromEntries(new FormData(event.currentTarget)) });
      setSubmitted(true);
    }}>
      <div>
        <p className="font-display text-xl font-semibold text-canopy">Request information</p>
        <p className="mt-0.5 text-xs text-muted">Demo form. Use sample contact details.</p>
      </div>
      <label className="block text-sm font-medium">Name<input name="name" className="field mt-1.5 w-full" required maxLength={100} autoComplete="name" /></label>
      <label className="block text-sm font-medium">Email or phone<input name="contact" className="field mt-1.5 w-full" required maxLength={150} /></label>
      <label className="block text-sm font-medium">Message<textarea name="message" className="field mt-1.5 w-full resize-none" rows={3} required maxLength={1500}
        defaultValue={`I would like more information about lot ${lotId}.`} /></label>
      <div className="flex gap-2 pt-1">
        <button className="primary-button flex-1" type="submit">Send inquiry</button>
        <button className="secondary-button" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
