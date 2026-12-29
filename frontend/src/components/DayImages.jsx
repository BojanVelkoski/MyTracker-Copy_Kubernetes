import { useRef, useState } from 'react';
import { imageUrl } from '../api';
import { addDayImages, removeDayImage, useDayImages } from '../store';
import ImageViewer from './ImageViewer.jsx';
import Icon from './Icon.jsx';

/** Drop pictures here to add them to the day; click one to open it big. */
export default function DayImages({ date }) {
  const images = useDayImages(date);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [viewer, setViewer] = useState(null);
  const inputRef = useRef(null);

  const upload = async (files) => {
    const pics = [...files].filter((f) => f.type.startsWith('image/'));
    if (!pics.length) return;
    setBusy(true);
    try { await addDayImages(date, pics); } catch (e) { alert(e.message); }
    setBusy(false);
  };
  const pick = () => inputRef.current.click();

  return (
    <div className="pictures">
      <div className="pictures-head">
        <span className="pictures-title"><Icon name="image" size={16} /> Слики</span>
        {images.length > 0 && <span className="count-pill">{images.length}</span>}
        <button className="icon-btn ghost sm push" onClick={pick} title="Додај слики"><Icon name="plus" size={16} /></button>
      </div>
      <div
        className={`dropzone ${over ? 'over' : ''} ${images.length ? 'has-items' : ''}`}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes('Files')) {
            e.preventDefault();
            setOver(true);
          }
        }}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false); }}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          upload(e.dataTransfer.files);
        }}
      >
        {images.length === 0 ? (
          <button className="dropzone-empty" onClick={pick}>
            <span className="dz-icon"><Icon name="upload" size={20} /></span>
            <b>Повлечи слики тука</b>
            <small>или кликни за да избереш</small>
          </button>
        ) : (
          <div className="thumbs">
            {images.map((img, i) => (
              <div className="thumb" key={img.id}>
                <img src={imageUrl(img.id)} alt={img.filename || ''} onClick={() => setViewer(i)} loading="lazy" />
                <button className="thumb-remove" title="Избриши слика"
                        onClick={() => confirm('Да се избрише сликата?') && removeDayImage(date, img.id)}>
                  <Icon name="x" size={12} strokeWidth={2.6} />
                </button>
              </div>
            ))}
          </div>
        )}
        {(busy || over) && (
          <div className="dz-overlay">{busy ? <><span className="spinner" /> Се прикачува…</> : <><Icon name="upload" /> Пушти за да додадеш</>}</div>
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/*" multiple hidden
             onChange={(e) => { upload(e.target.files); e.target.value = ''; }} />
      {viewer != null && (
        <ImageViewer ids={images.map((i) => i.id)} start={viewer} onClose={() => setViewer(null)} />
      )}
    </div>
  );
}
