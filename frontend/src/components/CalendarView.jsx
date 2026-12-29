import { addDays, formatLong, todayIso, weekdayName } from '../dates';
import { useDates } from '../store';
import LeftNav from './LeftNav.jsx';
import MiniCalendar from './MiniCalendar.jsx';
import DayImages from './DayImages.jsx';
import SaveStatus from './SaveStatus.jsx';
import Icon from './Icon.jsx';
import { MealsField, NotesField, SupplementsField } from './DayFields.jsx';

function Section({ kind, icon, title, children, extra }) {
  return (
    <section className={`card section ${kind}`}>
      <header className="section-head">
        <span className="section-icon"><Icon name={icon} size={17} /></span>
        <h2>{title}</h2>
        {extra}
      </header>
      {children}
    </section>
  );
}

export default function CalendarView({ date, setDate, section, onNav, onSummary, onLogout, user }) {
  const dates = useDates();
  const today = todayIso();
  return (
    <div className="page cal-page">
      <aside className="sidebar">
        <LeftNav section={section} onNav={onNav} onLogout={onLogout} user={user} />

        <div className="day-switcher">
          <button className="icon-btn round" onClick={() => setDate(addDays(date, -1))} title="Претходен ден">
            <Icon name="chevronLeft" size={20} />
          </button>
          <div className="day-title">
            <div className="weekday">{weekdayName(date)}</div>
            <div className="date-line">
              {formatLong(date)}
              {date === today
                ? <span className="chip chip-mint">Денес</span>
                : <button className="chip chip-link" onClick={() => setDate(today)}>Оди на денес</button>}
            </div>
          </div>
          <button className="icon-btn round" onClick={() => setDate(addDays(date, 1))} title="Следен ден">
            <Icon name="chevronRight" size={20} />
          </button>
        </div>

        <div className="side-card">
          <MiniCalendar selected={date} onSelect={setDate} marked={dates} />
        </div>

        <div className="side-card grow">
          <DayImages date={date} />
        </div>

        <button className="btn btn-primary btn-block btn-lg" onClick={() => onSummary(date)}>
          <Icon name="sparkles" size={18} /> Сумирај месец
        </button>
      </aside>

      <div className="cal-content">
        <div className="cal-main">
          <Section kind="notes" icon="pen" title="Белешки" extra={<SaveStatus />}>
            <NotesField date={date} />
          </Section>
          <Section kind="meals" icon="utensils" title="Оброци">
            <div className="section-scroll"><MealsField date={date} /></div>
          </Section>
        </div>
        <Section kind="supplements" icon="pill" title="Суплементи">
          <div className="section-scroll"><SupplementsField date={date} /></div>
        </Section>
      </div>
    </div>
  );
}
