import { useSaveState } from '../store';
import Icon from './Icon.jsx';

const TEXT = { saving: 'Се зачувува…', saved: 'Зачувано', error: 'Не е зачувано' };

export default function SaveStatus({ state: given }) {
  const global = useSaveState();
  const state = given ?? global;
  if (state === 'idle' || !TEXT[state]) return null;
  return (
    <span className={`save-status ${state}`}>
      {state === 'saving' && <span className="spinner" />}
      {state === 'saved' && <Icon name="check" size={14} strokeWidth={2.4} />}
      {state === 'error' && <Icon name="alert" size={14} />}
      {TEXT[state]}
    </span>
  );
}
