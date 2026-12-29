import Icon from './Icon.jsx';

/** Sidebar header: brand, user, and the Календар / Тетратка switch. */
export default function LeftNav({ section, onNav, onLogout, user }) {
  const initial = (user?.username || '?').slice(0, 1).toUpperCase();
  return (
    <div className="side-head">
      <div className="brand-row">
        <div className="brand">
          <span className="brand-mark"><Icon name="book" size={17} /></span>
          <span className="brand-name">Дневник</span>
        </div>
        <div className="user-mini" title={user?.username}>
          <span className="avatar">{initial}</span>
          {onLogout && (
            <button className="icon-btn ghost sm" title="Одјави се" onClick={onLogout}>
              <Icon name="logout" size={16} />
            </button>
          )}
        </div>
      </div>
      <div className={`segmented seg-${section}`}>
        <span className="seg-indicator" />
        <button className={section === 'calendar' ? 'active' : ''} onClick={() => onNav('calendar')}>
          <Icon name="calendar" size={16} /> Календар
        </button>
        <button className={section === 'notebook' ? 'active' : ''} onClick={() => onNav('notebook')}>
          <Icon name="book" size={16} /> Тетратка
        </button>
      </div>
    </div>
  );
}
