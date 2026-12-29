import { useEffect, useState } from 'react';
import { api } from '../api';
import { MONTHS_SHORT, formatDate, monthTitle, weekdayName } from '../dates';
import LeftNav from './LeftNav.jsx';
import Carousel from './Carousel.jsx';
import ImageViewer from './ImageViewer.jsx';
import Icon from './Icon.jsx';

/** Generated again every time "Сумирај месец" is pressed (the parent gives it a new key). */
export default function SummaryView({ year, month, section, onNav, onLogout, user }) {
  const [ym, setYm] = useState({ y: year, m: month });
  const [days, setDays] = useState(null);
  const [error, setError] = useState('');
  const [viewer, setViewer] = useState(null);

  useEffect(() => {
    setDays(null);
    setError('');
    api.summary(ym.y, ym.m).then(setDays).catch((e) => setError(e.message));
  }, [ym]);

  const shift = (n) => {
    const d = new Date(ym.y, ym.m - 1 + n, 1);
    setYm({ y: d.getFullYear(), m: d.getMonth() + 1 });
  };

  const pictures = days?.reduce((n, d) => n + d.imageIds.length, 0) ?? 0;

  return (
    <div className="page summary-page">
      <aside className="sidebar">
        <LeftNav section={section} onNav={onNav} onLogout={onLogout} user={user} />
        <div className="side-note">
          <Icon name="sparkles" size={18} />
          <p>Ова е сумиран преглед на месецот. Се генерира одново секој пат кога ќе стиснеш <b>Сумирај месец</b>.</p>
          <p>Со клик на <b>Календар</b> или <b>Тетратка</b> се враќаш назад.</p>
        </div>
        {days && (
          <div className="stats">
            <div className="stat"><b>{days.length}</b><span>дена со записи</span></div>
            <div className="stat"><b>{pictures}</b><span>слики</span></div>
          </div>
        )}
      </aside>

      <main className="summary-main">
        <header className="summary-head">
          <div>
            <div className="eyebrow">Сумиран месец</div>
            <h1>{monthTitle(ym.y, ym.m)}</h1>
          </div>
          <div className="summary-nav">
            <button className="icon-btn round" onClick={() => shift(-1)} title="Претходен месец"><Icon name="chevronLeft" /></button>
            <button className="icon-btn round" onClick={() => shift(1)} title="Следен месец"><Icon name="chevronRight" /></button>
          </div>
        </header>

        <div className="summary-scroll">
          {error && <div className="error"><Icon name="alert" size={16} /> {error}</div>}
          {days === null && !error && <div className="empty-state"><span className="spinner lg" /><p>Се генерира…</p></div>}
          {days?.length === 0 && (
            <div className="empty-state">
              <span className="empty-icon"><Icon name="calendar" size={28} /></span>
              <h3>Нема записи за овој месец</h3>
              <p>Кога ќе додадеш белешки, оброци или слики, тие ќе се појават тука.</p>
            </div>
          )}
          <div className="timeline">
            {days?.map((d, i) => (
              <article key={d.date} className={`card summary-day accent-${i % 3}`}>
                <div className="date-badge">
                  <span className="dnum">{d.date.slice(8)}</span>
                  <span className="dmon">{MONTHS_SHORT[Number(d.date.slice(5, 7)) - 1]}</span>
                </div>
                <div className="sd-body">
                  <div className="sd-title">&lt;{formatDate(d.date)}&gt; <span>{weekdayName(d.date)}</span></div>
                  {d.notes?.trim() && (
                    <div className="sd-row notes"><Icon name="pen" size={16} /><p className="pre">{d.notes}</p></div>
                  )}
                  {d.meals.length > 0 && (
                    <div className="sd-row meals"><Icon name="utensils" size={16} />
                      <p>{d.meals.map((m, j) => <span key={j} className="meal">{m}</span>)}</p>
                    </div>
                  )}
                  {d.supplements.length > 0 && (
                    <div className="sd-row supplements"><Icon name="pill" size={16} /><p>{d.supplements.join(', ')}.</p></div>
                  )}
                  {d.imageIds.length > 0 && (
                    <Carousel ids={d.imageIds} onOpen={(idx) => setViewer({ ids: d.imageIds, idx })} />
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </main>
      {viewer && <ImageViewer ids={viewer.ids} start={viewer.idx} onClose={() => setViewer(null)} />}
    </div>
  );
}
