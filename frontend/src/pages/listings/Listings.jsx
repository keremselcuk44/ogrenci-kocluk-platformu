// Sorumlu: Recep
import { useEffect, useState } from 'react';
import api from '../../api/client';

export default function Listings() {
  const [items, setItems] = useState([]);
  useEffect(() => { api.get('/listings').then((r) => setItems(r.data)).catch(() => {}); }, []);

  return (
    <div>
      <h2>📢 Koç İlanları</h2>
      {items.map((l) => (
        <div className="card" key={l.id}><b>{l.title}</b><p>{l.description}</p><small>{l.price} ₺</small></div>
      ))}
    </div>
  );
}
