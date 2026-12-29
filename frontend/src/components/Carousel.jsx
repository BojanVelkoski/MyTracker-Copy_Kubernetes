import { useEffect, useRef, useState } from 'react';
import { imageUrl } from '../api';
import Icon from './Icon.jsx';

export default function Carousel({ ids, onOpen }) {
  const ref = useRef(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const update = () => {
    const el = ref.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  };
  useEffect(() => {
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [ids.length]);

  const scroll = (dir) => ref.current.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <div className="carousel">
      {!edges.start && (
        <button className="carousel-arrow left" onClick={() => scroll(-1)}><Icon name="chevronLeft" /></button>
      )}
      <div className="carousel-track" ref={ref} onScroll={update}>
        {ids.map((id, i) => (
          <img key={id} src={imageUrl(id)} alt="" onClick={() => onOpen(i)} onLoad={update} loading="lazy" />
        ))}
      </div>
      {!edges.end && (
        <button className="carousel-arrow right" onClick={() => scroll(1)}><Icon name="chevronRight" /></button>
      )}
    </div>
  );
}
