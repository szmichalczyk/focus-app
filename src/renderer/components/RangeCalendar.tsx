import { useState } from 'react';
import { addDays, addMonths, startOfDay, startOfMonth, startOfWeek } from '@/renderer/lib/time';
import { Icon } from '@/renderer/components/Icon';
import { LoButton } from '@/renderer/components/LoButton';

/** A range of whole days: `from` is the first day, `to` the day after the last one. */
export interface DayRange {
  from: number;
  to: number;
}

const toDateInput = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const fromDateInput = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return y && m && d ? new Date(y, m - 1, d).getTime() : NaN;
};

/** Mo … Su in the system language, from a known Monday. */
const WEEKDAYS = Array.from({ length: 7 }, (_, i) =>
  new Date(2024, 0, 1 + i).toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2),
);
const monthTitle = (t: number) => new Date(t).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
const dayName = (t: number) => new Date(t).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

function Month({
  month,
  start,
  end,
  today,
  onPick,
  onHover,
}: {
  month: number;
  start: number | null;
  /** The last day, picked or (while choosing) hovered. */
  end: number | null;
  today: number;
  onPick: (day: number) => void;
  onHover: (day: number | null) => void;
}) {
  const first = startOfWeek(month);
  const m = new Date(month).getMonth();
  const lo = start !== null && end !== null ? Math.min(start, end) : start;
  const hi = start !== null && end !== null ? Math.max(start, end) : start;
  // Six weeks always, so both months are the same height and nothing jumps while paging.
  const days = Array.from({ length: 42 }, (_, i) => addDays(first, i));
  return (
    <div className="fo-cal-month" role="grid" aria-label={monthTitle(month)} onMouseLeave={() => onHover(null)}>
      <div className="fo-cal-week fo-cal-head" role="row">
        {WEEKDAYS.map((w) => (
          <span key={w} role="columnheader">
            {w}
          </span>
        ))}
      </div>
      {[0, 1, 2, 3, 4, 5].map((w) => (
        <div key={w} className="fo-cal-week" role="row">
          {days.slice(w * 7, w * 7 + 7).map((d) => {
            const outside = new Date(d).getMonth() !== m;
            const edge = d === lo || d === hi;
            // The band only joins days of this month; days shown from the next/previous month stay plain.
            const inRange = !outside && lo !== null && hi !== null && d >= lo && d <= hi;
            const col = (new Date(d).getDay() + 6) % 7;
            const prevIn = inRange && col > 0 && d !== lo && new Date(addDays(d, -1)).getMonth() === m;
            const nextIn = inRange && col < 6 && d !== hi && new Date(addDays(d, 1)).getMonth() === m;
            return (
              <div key={d} className="fo-cal-cell" data-band={inRange && lo !== hi} data-join-l={prevIn} data-join-r={nextIn} role="gridcell">
                <button
                  type="button"
                  className="fo-cal-day"
                  data-outside={outside}
                  data-edge={!outside && edge}
                  data-today={d === today}
                  aria-label={dayName(d)}
                  aria-pressed={!outside && edge}
                  tabIndex={outside ? -1 : 0}
                  onClick={() => onPick(d)}
                  onMouseEnter={() => onHover(d)}
                  onFocus={() => onHover(d)}
                >
                  {new Date(d).getDate()}
                </button>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/**
 * Two months side by side: click the first day, then the last (a second click before the first swaps them). While
 * the last day is open, hovering previews the range. The dates below can be typed too.
 */
export function RangeCalendar({ value, onApply, onCancel }: { value: DayRange; onApply: (r: DayRange) => void; onCancel: () => void }) {
  const today = startOfDay(Date.now());
  const [start, setStart] = useState<number | null>(value.from);
  const [end, setEnd] = useState<number | null>(addDays(value.to, -1));
  const [hover, setHover] = useState<number | null>(null);
  // The left month; a range inside one month still shows the next one beside it.
  const [view, setView] = useState(() => startOfMonth(value.from));

  const choosing = start !== null && end === null;
  const shownEnd = choosing ? hover : end;

  const pick = (d: number) => {
    if (!choosing) {
      setStart(d);
      setEnd(null);
      return;
    }
    if (d < start!) {
      setEnd(start);
      setStart(d);
    } else setEnd(d);
    setHover(null);
  };

  const lo = start !== null && end !== null ? Math.min(start, end) : start;
  const hi = start !== null && end !== null ? Math.max(start, end) : null;
  const typed = (which: 'from' | 'to', s: string) => {
    const t = fromDateInput(s);
    if (!Number.isFinite(t)) return;
    if (which === 'from') {
      setStart(t);
      if (end !== null && end < t) setEnd(t);
      setView(startOfMonth(t));
    } else {
      setEnd(t);
      if (start === null || start > t) setStart(t);
      if (t >= addMonths(view, 2) || t < view) setView(startOfMonth(addMonths(t, -1)));
    }
  };
  const count = lo !== null && hi !== null ? Math.round((hi - lo) / 86_400_000) + 1 : 0;

  return (
    <form
      className="fo-cal"
      onSubmit={(e) => {
        e.preventDefault();
        if (lo !== null) onApply({ from: lo, to: addDays(hi ?? lo, 1) });
      }}
    >
      <div className="fo-cal-months">
        {[0, 1].map((i) => {
          const month = addMonths(view, i);
          return (
            <div key={i} className="fo-cal-pane">
              <div className="fo-cal-nav">
                {i === 0 ? (
                  <button type="button" className="fo-cal-arrow" aria-label="Previous month" onClick={() => setView((v) => addMonths(v, -1))}>
                    <Icon name="chevron.left" aria-hidden="true" />
                  </button>
                ) : (
                  <span className="fo-cal-arrow-space" />
                )}
                <span className="fo-cal-title">{monthTitle(month)}</span>
                {i === 1 ? (
                  <button type="button" className="fo-cal-arrow" aria-label="Next month" onClick={() => setView((v) => addMonths(v, 1))}>
                    <Icon name="chevron.right" aria-hidden="true" />
                  </button>
                ) : (
                  <span className="fo-cal-arrow-space" />
                )}
              </div>
              <Month month={month} start={start} end={shownEnd} today={today} onPick={pick} onHover={setHover} />
            </div>
          );
        })}
      </div>
      <div className="fo-cal-foot">
        <input type="date" className="lo-input fo-cal-input" aria-label="From" value={start !== null ? toDateInput(lo!) : ''} onChange={(e) => typed('from', e.target.value)} />
        <span className="fo-dash">–</span>
        <input type="date" className="lo-input fo-cal-input" aria-label="To" value={hi !== null ? toDateInput(hi) : ''} onChange={(e) => typed('to', e.target.value)} />
        <span className="fo-cal-count">{choosing ? 'Pick the last day' : count === 1 ? '1 day' : `${count} days`}</span>
        <LoButton onClick={onCancel}>Cancel</LoButton>
        <LoButton variant="primary" type="submit" disabled={lo === null}>
          Apply
        </LoButton>
      </div>
    </form>
  );
}
