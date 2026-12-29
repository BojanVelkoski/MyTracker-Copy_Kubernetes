import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import { refreshDates, resetStore } from './store';
import { fromIso, todayIso } from './dates';
import WelcomePage from './components/WelcomePage.jsx';
import AuthModal from './components/AuthModal.jsx';
import CalendarView from './components/CalendarView.jsx';
import NotebookView from './components/NotebookView.jsx';
import SummaryView from './components/SummaryView.jsx';

export default function App() {
  const [user, setUser] = useState(undefined); // undefined = checking, null = logged out
  const [started, setStarted] = useState(false);
  const [section, setSection] = useState('calendar');
  const [notebookOpened, setNotebookOpened] = useState(false);
  const [date, setDate] = useState(todayIso());
  const [summary, setSummary] = useState(null); // { year, month, nonce }
  const [authMode, setAuthMode] = useState(null);
  const [pendingDate, setPendingDate] = useState(null);

  useEffect(() => {
    api.me().then(setUser).catch(() => setUser(null));
    const onUnauthorized = () => {
      setUser(null);
      setStarted(false);
    };
    window.addEventListener('mt-unauthorized', onUnauthorized);
    return () => window.removeEventListener('mt-unauthorized', onUnauthorized);
  }, []);

  useEffect(() => {
    if (user) refreshDates();
  }, [user]);

  const start = useCallback((d) => {
    setDate(d);
    setSection('calendar');
    setStarted(true);
  }, []);

  const pick = (d) => {
    if (user) start(d);
    else {
      setPendingDate(d);
      setAuthMode('login');
    }
  };

  const onAuthenticated = (u) => {
    resetStore();
    setUser(u);
    setAuthMode(null);
    if (pendingDate) {
      start(pendingDate);
      setPendingDate(null);
    }
  };

  const logout = async () => {
    try { await api.logout(); } catch { /* ignore */ }
    resetStore();
    setUser(null);
    setStarted(false);
    setNotebookOpened(false);
    setSummary(null);
  };

  const nav = (s) => {
    if (s === 'notebook') setNotebookOpened(true);
    setSection(s);
  };

  const summarize = (iso) => {
    const d = fromIso(iso);
    setSummary({ year: d.getFullYear(), month: d.getMonth() + 1, nonce: Date.now() });
    setSection('summary');
  };

  if (user === undefined) return <div className="loading"><span className="spinner lg" /></div>;

  return (
    <>
      {!started || !user ? (
        <WelcomePage user={user} onPick={pick} onAuth={setAuthMode} onLogout={logout} />
      ) : (
        <div className="app">
          {/* Views stay mounted and only change visibility, so nothing is lost when switching. */}
          <div className={`view ${section === 'calendar' ? 'view-on' : 'view-off'}`}>
            <CalendarView date={date} setDate={setDate} section={section} onNav={nav}
                          onSummary={summarize} onLogout={logout} user={user} />
          </div>
          {notebookOpened && (
            <div className={`view ${section === 'notebook' ? 'view-on' : 'view-off'}`}>
              <NotebookView section={section} onNav={nav} onLogout={logout} user={user} />
            </div>
          )}
          {summary && (
            <div className={`view ${section === 'summary' ? 'view-on' : 'view-off'}`}>
              <SummaryView key={summary.nonce} year={summary.year} month={summary.month}
                           section={section} onNav={nav} onLogout={logout} user={user} />
            </div>
          )}
        </div>
      )}
      {authMode && (
        <AuthModal mode={authMode} setMode={setAuthMode} onClose={() => { setAuthMode(null); setPendingDate(null); }}
                   onAuthenticated={onAuthenticated} />
      )}
    </>
  );
}
