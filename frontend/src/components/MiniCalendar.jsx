import { useEffect, useMemo, useState } from 'react';
import { MONTHS, WEEKDAYS_SHORT, fromIso, toIso, todayIso } from '../dates';
import Icon from './Icon.jsx';

/** Month grid, Monday first. marked = dates that have content (shown with a dot). */
export default function MiniCalendar({ selected, onSelect, marked = [], size }) {
  const initial = fromIso(selected || todayIso());
  const [view, setView] = useState({ y: initial.getFullYear(), m: initial.getMonth() });

  useEffect(() => {
    if (!selected) return;
    const d = fromIso(selected);
    setView({ y: d.getFullYear(), m: d.getMonth() });
  }, [selected]);

  const markedSet = useMemo(() => new Set(marked), [marked]);
  const today = todayIso();

  const cells = [];
  const first = new Date(view.y, view.m, 1);
  const offset = (first.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(view.y, view.m + 1, 0).getDate();
  const prevDays = new Date(view.y, view.m, 0).getDate();
  for (let i = offset; i > 0; i--) cells.push({ iso: toIso(new Date(view.y, view.m - 1, prevDays - i + 1)), out: true });
  for (let d = 1; d <= daysInMonth; d++) cells.push({ iso: toIso(new Date(view.y, view.m, d)) });
  for (let d = 1; cells.length % 7; d++) cells.push({ iso: toIso(new Date(view.y, view.m + 1, d)), out: true });

  const shift = (n) => {
    const d = new Date(view.y, view.m + n, 1);
    setView({ y: d.getFullYear(), m: d.getMonth() });
  };

  return (
    <div className={`mini-cal ${size === 'lg' ? 'lg' : ''}`}>
      <div className="mini-cal-head">
        <span className="mini-cal-title">{MONTHS[view.m]} <span>{view.y}</span></span>
        <div className="mini-cal-nav">
          <button className="icon-btn ghost sm" onClick={() => shift(-1)} title="Претходен месец">
            <Icon name="chevronLeft" size={16} />
          </button>
          <button className="icon-btn ghost sm" onClick={() => shift(1)} title="Следен месец">
            <Icon name="chevronRight" size={16} />
          </button>
        </div>
      </div>
      <div className="mini-cal-grid">
        {WEEKDAYS_SHORT.map((w, i) => (
          <div key={w} className={`wd ${i >= 5 ? 'weekend' : ''}`}>{w}</div>
        ))}
        {cells.map(({ iso, out }, i) => (
          <button
            key={iso}
            className={[
              'day',
              out ? 'out' : '',
              i % 7 >= 5 ? 'weekend' : '',
              iso === selected ? 'selected' : '',
              iso === today ? 'today' : '',
              markedSet.has(iso) ? 'marked' : '',
            ].join(' ')}
            onClick={() => onSelect(iso)}
          >
            {Number(iso.slice(8))}
          </button>
        ))}
      </div>
    </div>
  );
}
