import { STATUS } from '../constants';

export default function Legend({ statuses }) {
  return (
    <ul aria-label="Map legend" className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
      {statuses.map((status) => {
        const { label, symbol, color, text } = STATUS[status];
        return (
          <li key={status} className="flex items-center gap-2 text-xs font-medium text-ink">
            <span aria-hidden="true" className="grid h-4 w-4 place-items-center rounded-[5px] text-[10px] font-bold leading-none"
              style={{ backgroundColor: color, color: text }}>{symbol}</span>{label}
          </li>
        );
      })}
    </ul>
  );
}
