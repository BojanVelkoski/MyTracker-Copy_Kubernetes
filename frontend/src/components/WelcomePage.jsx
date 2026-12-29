import MiniCalendar from './MiniCalendar.jsx';
import Icon from './Icon.jsx';
import { formatLong, todayIso, weekdayName } from '../dates';
import { useDates } from '../store';

export default function WelcomePage({ user, onPick, onAuth, onLogout }) {
  const dates = useDates();
  const today = todayIso();
  return (
    <div className="welcome">
      <div className="blob b1" /><div className="blob b2" /><div className="blob b3" />

      <header className="welcome-top">
        <div className="brand">
          <span className="brand-mark"><Icon name="book" size={17} /></span>
          <span className="brand-name">Дневник</span>
        </div>
        <div className="auth-buttons">
          {user ? (
            <>
              <span className="user-chip"><span className="avatar">{user.username.slice(0, 1).toUpperCase()}</span>{user.username}</span>
              <button className="btn btn-ghost" onClick={onLogout}><Icon name="logout" size={16} /> Одјави се</button>
            </>
          ) : (
            <>
              <button className="btn btn-ghost" onClick={() => onAuth('register')}>Регистрирај се</button>
              <button className="btn btn-primary" onClick={() => onAuth('login')}>Најави се</button>
            </>
          )}
        </div>
      </header>

      <section className="hero">
        <div className="hero-eyebrow"><Icon name="sun" size={15} /> {weekdayName(today)}, {formatLong(today)}</div>
        <h1 className="hero-title"><span className="hl">Добредојде</span>{user ? `, ${user.username}` : ''}</h1>
        <p className="hero-sub">Твојот личен дневник — белешки, оброци, суплементи и спомени, на едно место.</p>
      </section>

      <section className="welcome-main">
        <div className="card welcome-cal">
          <MiniCalendar selected={null} onSelect={onPick} marked={user ? dates : []} size="lg" />
        </div>
        <div className="tip-bubble">
          <span className="tip-icon"><Icon name="sparkles" size={18} /></span>
          <p>Избери датум или стисни на денешен датум за да започниш</p>
        </div>
      </section>

      <button className="btn btn-primary btn-xl" onClick={() => onPick(today)}>
        <Icon name="calendar" size={20} /> Денешен датум
      </button>
    </div>
  );
}
