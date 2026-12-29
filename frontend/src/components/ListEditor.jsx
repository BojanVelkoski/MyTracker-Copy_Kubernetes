import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';

/** Editable list of text fields with an add button (meals, supplements). */
export default function ListEditor({ items, onChange, placeholder, addLabel, variant }) {
  const shown = items.length ? items : [''];
  const refs = useRef([]);
  const [focusIndex, setFocusIndex] = useState(null);

  useEffect(() => {
    if (focusIndex != null) {
      refs.current[focusIndex]?.focus();
      setFocusIndex(null);
    }
  }, [focusIndex]);

  const set = (i, value) => onChange(shown.map((v, j) => (j === i ? value : v)));
  const insertAfter = (i) => {
    const next = [...shown];
    next.splice(i + 1, 0, '');
    onChange(next);
    setFocusIndex(i + 1);
  };
  const remove = (i) => {
    onChange(shown.filter((_, j) => j !== i));
    setFocusIndex(Math.max(0, i - 1));
  };

  return (
    <div className={`list-editor ${variant}`}>
      {shown.map((value, i) => (
        <div className={`list-row ${value ? 'filled' : ''}`} key={i}>
          <span className="list-marker">{variant === 'numbered' ? i + 1 : ''}</span>
          <input
            ref={(el) => (refs.current[i] = el)}
            value={value}
            placeholder={placeholder}
            onChange={(e) => set(i, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                insertAfter(i);
              } else if (e.key === 'Backspace' && value === '' && shown.length > 1) {
                e.preventDefault();
                remove(i);
              }
            }}
          />
          {(shown.length > 1 || value) && (
            <button className="list-remove" title="Избриши" onClick={() => (shown.length > 1 ? remove(i) : set(0, ''))}>
              <Icon name="x" size={14} />
            </button>
          )}
        </div>
      ))}
      <button className="list-add" onClick={() => insertAfter(shown.length - 1)}>
        <Icon name="plus" size={16} /> {addLabel}
      </button>
    </div>
  );
}
