// Sorumlu: Recep — DEMO ödeme ekranı (gerçek para çekilmez, kart bilgisi KAYDEDİLMEZ)
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../../api/client';
import { Button, Card, Input, Loading } from '../../components';

export default function Payment() {
  const { requestId } = useParams();
  const navigate = useNavigate();

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paying, setPaying] = useState(false);
  const [done, setDone] = useState(false);

  // Kart bilgisi sadece bu bileşenin hafızasında durur, hiçbir yere gönderilmez.
  const [card, setCard] = useState({ holder: '', number: '', expiry: '', cvv: '' });

  useEffect(() => {
    api.get('/requests')
      .then(({ data }) => setRequest(data.find((r) => String(r.id) === String(requestId)) || null))
      .catch(() => setError('Talep yüklenemedi (öğrenci olarak giriş yaptın mı?)'))
      .finally(() => setLoading(false));
  }, [requestId]);

  const onNumber = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
    setCard({ ...card, number: digits.replace(/(.{4})/g, '$1 ').trim() });
  };
  const onExpiry = (e) => {
    const d = e.target.value.replace(/\D/g, '').slice(0, 4);
    setCard({ ...card, expiry: d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d });
  };

  const pay = async (e) => {
    e.preventDefault();
    setError('');
    if (!card.holder.trim()) return setError('Kart üzerindeki isim boş olamaz');
    if (card.number.replace(/\s/g, '').length !== 16) return setError('Kart numarası 16 haneli olmalı');
    if (!/^\d{2}\/\d{2}$/.test(card.expiry)) return setError('Son kullanma tarihi AA/YY olmalı');
    if (!/^\d{3}$/.test(card.cvv)) return setError('CVV 3 haneli olmalı');

    setPaying(true);
    try {
      // Sadece requestId gider; tutarı backend ilan fiyatından alır.
      await api.post('/payments', { requestId: request.id });
      setCard({ holder: '', number: '', expiry: '', cvv: '' });
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.hata || 'Ödeme yapılamadı');
    } finally {
      setPaying(false);
    }
  };

  if (loading) return <Loading />;

  if (done) {
    return (
      <div style={{ maxWidth: 460, margin: '36px auto' }}>
        <Card title="✅ Ödeme başarılı">
          <p>Ödemen alındı, koçuna bildirim gitti. (Demo ödeme: gerçek para çekilmedi.)</p>
          <Button variant="primary" onClick={() => navigate('/requests')}>Taleplerime dön</Button>
        </Card>
      </div>
    );
  }

  if (!request) {
    return (
      <div style={{ maxWidth: 460, margin: '36px auto' }}>
        <div className="alert alert-error">{error || 'Talep bulunamadı'}</div>
        <Button variant="secondary" onClick={() => navigate('/requests')}>Taleplere dön</Button>
      </div>
    );
  }

  if (request.status !== 'APPROVED') {
    return (
      <div style={{ maxWidth: 460, margin: '36px auto' }}>
        <Card title="Bu talep ödenemez">
          <p>Talebin durumu <b>{request.status}</b>. Ödeme sadece onaylanmış taleplerde yapılır.</p>
          <Button variant="secondary" onClick={() => navigate('/requests')}>Taleplere dön</Button>
        </Card>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 460, margin: '36px auto' }}>
      <Card title="💳 Ödeme" subtitle="DEMO: gerçek para çekilmez, kart bilgisi kaydedilmez">
        <p>
          <b>{request.listing_title}</b> ({request.coach_name})
          <br />
          Tutar: <b>{Number(request.listing_price).toLocaleString('tr-TR')} ₺</b>
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={pay} autoComplete="off">
          <Input label="Kart üzerindeki isim" value={card.holder}
            onChange={(e) => setCard({ ...card, holder: e.target.value })} autoComplete="off" />
          <Input label="Kart numarası" placeholder="1234 5678 9012 3456" inputMode="numeric"
            value={card.number} onChange={onNumber} autoComplete="off" />
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ flex: 1 }}>
              <Input label="Son kullanma" placeholder="AA/YY" value={card.expiry}
                onChange={onExpiry} autoComplete="off" />
            </div>
            <div style={{ flex: 1 }}>
              <Input label="CVV" type="password" placeholder="•••" maxLength={3} inputMode="numeric"
                value={card.cvv}
                onChange={(e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, '').slice(0, 3) })}
                autoComplete="off" />
            </div>
          </div>
          <Button type="submit" variant="accent" loading={paying} style={{ width: '100%' }}>
            {Number(request.listing_price).toLocaleString('tr-TR')} ₺ öde
          </Button>
        </form>
      </Card>
    </div>
  );
}