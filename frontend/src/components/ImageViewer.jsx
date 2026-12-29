import { useEffect, useRef, useState } from 'react';
import { imageUrl } from '../api';
import Icon from './Icon.jsx';

/** Opens a picture over 90% of the screen; the strip on the right scrolls through all pictures. */
export default function ImageViewer({ ids, start = 0, onClose }) {
  const [index, setIndex] = useState(start);
  const stripRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') setIndex((i) => Math.min(ids.length - 1, i + 1));
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ids.length, onClose]);

  useEffect(() => {
    stripRef.current?.children[index]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [index]);

  if (!ids.length) return null;
  return (
    <div className="viewer-backdrop" onMouseDown={onClose}>
      <div className="viewer" onMouseDown={(e) => e.stopPropagation()}>
        <div className="viewer-main">
          <img key={ids[index]} src={imageUrl(ids[index])} alt="" />
          {index > 0 && (
            <button className="viewer-arrow left" onClick={() => setIndex(index - 1)} title="Претходна">
              <Icon name="chevronLeft" size={26} />
            </button>
          )}
          {index < ids.length - 1 && (
            <button className="viewer-arrow right" onClick={() => setIndex(index + 1)} title="Следна">
              <Icon name="chevronRight" size={26} />
            </button>
          )}
          <div className="viewer-count">{index + 1} / {ids.length}</div>
        </div>
        {ids.length > 1 && (
          <div className="viewer-strip" ref={stripRef}>
            {ids.map((id, i) => (
              <img key={id} src={imageUrl(id)} alt="" className={i === index ? 'active' : ''}
                   onClick={() => setIndex(i)} />
            ))}
          </div>
        )}
        <button className="viewer-close" onClick={onClose} title="Затвори (Esc)"><Icon name="x" size={22} /></button>
      </div>
    </div>
  );
}
