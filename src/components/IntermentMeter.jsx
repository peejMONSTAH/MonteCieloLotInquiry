import { MAX_INTERMENTS } from '../constants';

// One slot per interment space in a lot; filled slots are used.
export default function IntermentMeter({ count, color, empty = '#e8e3d7', size = 'md' }) {
  const slot = size === 'sm' ? 'h-1.5 w-4' : 'h-2.5 flex-1';
  return (
    <span role="img" aria-label={`${count} of ${MAX_INTERMENTS} interment spaces used`}
      className={`flex gap-1 ${size === 'sm' ? '' : 'w-full'}`}>
      {Array.from({ length: MAX_INTERMENTS }, (_, index) => (
        <span key={index} className={`${slot} rounded-full`} style={{ backgroundColor: index < count ? color : empty }} />
      ))}
    </span>
  );
}
