import { useDay } from '../store';
import ListEditor from './ListEditor.jsx';

export function NotesField({ date }) {
  const [day, update] = useDay(date);
  return (
    <textarea className="notes-area" value={day?.notes ?? ''} disabled={!day}
              placeholder="Како помина денот? Запиши мисли, настани, идеи…"
              onChange={(e) => update({ notes: e.target.value })} />
  );
}

export function MealsField({ date }) {
  const [day, update] = useDay(date);
  if (!day) return null;
  return <ListEditor items={day.meals} variant="numbered" placeholder="На пр. овесна каша со овошје"
                     addLabel="Додај оброк" onChange={(meals) => update({ meals })} />;
}

export function SupplementsField({ date }) {
  const [day, update] = useDay(date);
  if (!day) return null;
  return <ListEditor items={day.supplements} variant="bullets" placeholder="Enter supplement"
                     addLabel="Додај суплемент" onChange={(supplements) => update({ supplements })} />;
}
