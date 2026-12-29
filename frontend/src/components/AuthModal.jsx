import { useState } from 'react';
import { api } from '../api';
import Icon from './Icon.jsx';

export default function AuthModal({ mode, setMode, onClose, onAuthenticated }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isLogin = mode === 'login';

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = isLogin ? await api.login(username, password) : await api.register(username, password);
      onAuthenticated(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const switchTo = (m) => { setError(''); setMode(m); };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form className="modal" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit}>
        <button type="button" className="icon-btn ghost sm modal-close" onClick={onClose} title="Затвори">
          <Icon name="x" size={16} />
        </button>
        <span className="modal-mark"><Icon name="book" size={22} /></span>
        <h2>{isLogin ? 'Добредојде назад' : 'Создај профил'}</h2>
        <p className="modal-sub">{isLogin ? 'Најави се за да продолжиш со дневникот.' : 'Неколку секунди и почнуваш со пишување.'}</p>

        <div className="auth-switch">
          <button type="button" className={isLogin ? 'active' : ''} onClick={() => switchTo('login')}>Најави се</button>
          <button type="button" className={!isLogin ? 'active' : ''} onClick={() => switchTo('register')}>Регистрирај се</button>
        </div>

        <label className="field">
          <span>Корисничко име</span>
          <input autoFocus value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username"
                 placeholder="на пр. ana" />
        </label>
        <label className="field">
          <span>Лозинка</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                 autoComplete={isLogin ? 'current-password' : 'new-password'}
                 placeholder={isLogin ? '••••••' : 'барем 6 знаци'} />
        </label>
        {error && <div className="error"><Icon name="alert" size={16} /> {error}</div>}
        <button className="btn btn-primary btn-block" disabled={busy}>
          {busy && <span className="spinner light" />} {isLogin ? 'Најави се' : 'Регистрирај се'}
        </button>
      </form>
    </div>
  );
}
