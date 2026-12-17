// Sorumlu: Recep — DEMO ödeme ekranı (gerçek para çekilmez, kart bilgisi KAYDEDİLMEZ)
// Kart bilgisi sadece bu bileşenin hafızasında durur; backend'e yalnızca requestId gider.
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { errorMessage } from '../../api/client';
import { Button, Card, Input, Loading } from '../../components';
import { REQUEST_STATUS, formatPrice } from '../listings/shared';

const EMPTY_CARD = { holder: '', number: '', expiry: '', cvv: '' };

// AA/YY biçimi, geçerli ay ve geçmemiş tarih kontrolü
function expiryError(value) {
  const m = /^(\d{2})\/(\d{2})$/.exec(value);
  if (!m) return 'Son kullanma tarihi AA/YY biçiminde olmalı';
  const month = Number(m[1]);
  const year = Number(m[2]);
  if (month < 1 || month > 12) return 'Son kullanma ayı 01 ile 12 arasında olmalı';
  const now = new Date();
  const curYear = now.getFullYear() % 100;
  const curMonth = now.getMonth() + 1;
  if (year < curYear || (year === curYear && month < curMonth)) return 'Kartın son kullanma tarihi geçmiş';
  return '';
}

export default function Payment() {
  const { requestId } = useParams();
  const navigate = useNavigate();

  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paying, setPaying] = useState(false);
  const [done, setDone] = useState(false);
  const [card, setCard] = useState(EMPTY_CARD);

  useEffect(() => {
    setLoading(true);
    api.get(`/requests/${requestId}`)
      .then(({ data }) => setRequest(data))
      .catch((err) => setError(errorMessage(err, 'Talep yüklenemedi')))
      .finally(() => setLoading(false));
  }, [requestId]);

  // Kart numarası: yalnızca rakam, 16 hane, 4'erli gruplar
  const onNumber = (e) => {
    const digits = e.target.value.replace(/\D/g, '').slice(0, 16);
    setCard({ ...card, number: digits.replace(/(.{4})/g, '$1 ').trim() });
  };
  const onExpiry = (e) => {
    const d = e.target.value.replace(/\D/g, '').slice(0, 4);
    setCard({ ...card, expiry: d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d });
  };
  const onCvv = (e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, '').slice(0, 3) });

  const digits = card.number.replace(/\s/g, '');
  // Ekranda gösterilen maskeli önizleme: •••• •••• •••• 1234
  const masked = digits.length === 0
    ? '•••• •••• •••• ••••'
    : `•••• •••• •••• ${digits.slice(-4).padStart(4, '•')}`;

  const pay = async (e) => {
    e.preventDefault();
    setError('');
    if (card.holder.trim().length < 3) return setError('Kart üzerindeki isim en az 3 karakter olmalı');
    if (digits.length !== 16) return setError('Kart numarası 16 haneli olmalı');
    const expErr = expiryError(card.expiry);
    if (expErr) return setError(expErr);
    if (!/^\d{3}$/.test(card.cvv)) return setError('CVV 3 haneli olmalı');

    setPaying(true);
    try {
      // Sadece requestId gider; tutarı backend ilan fiyatından alır.
      await api.post('/payments', { requestId: request.id });
      setCard(EMPTY_CARD);
      setDone(true);
    } catch (err) {
      setError(errorMessage(err, 'Ödeme yapılamadı'));
    } finally {
      setPaying(false);
    }
  };

  if (loading) return <Loading />;

  // Ödeme sonrası başarı ekranı
  if (done) {
    return (
      <div style={{ maxWidth: 480, margin: '36px auto' }}>
        <Card title="✅ Ödeme başarılı">
          <p>
            <b>{request.listing_title}</b> için ödemen alındı, koçun <b>{request.coach_name}</b>'a bildirim gitti.
            <br />
            <small className="text-muted">Demo ödeme: gerçek para çekilmedi.</small>
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Button variant="accent" onClick={() => navigate(`/chat?user=${request.coach_id}`)}>
              💬 Koçunla mesajlaş
            </Button>
            <Button variant="primary" onClick={() => navigate('/plan')}>
              📅 Çalışma planına git
            </Button>
            <Button variant="secondary" onClick={() => navigate('/requests')}>
              Taleplerime dön
            </Button>
          </div>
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
    const st = REQUEST_STATUS[request.status]?.label || request.status;
    return (
      <div style={{ maxWidth: 460, margin: '36px auto' }}>
        <Card title="Bu talep ödenemez">
          <p>Talebin durumu: <b>{st}</b>. Ödeme yalnızca koçun onayladığı taleplerde yapılır.</p>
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
          Tutar: <b>{formatPrice(request.listing_price)}</b>
        </p>

        <div className="alert" style={{ fontFamily: 'monospace', letterSpacing: 2 }}>
          {masked}
          <br />
          <small style={{ letterSpacing: 0 }}>
            {card.holder.trim().toLocaleUpperCase('tr-TR') || 'KART SAHİBİ'} · {card.expiry || 'AA/YY'}
          </small>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={pay} autoComplete="off">
          <Input label="Kart üzerindeki isim" value={card.holder} maxLength={60}
            onChange={(e) => setCard({ ...card, holder: e.target.value })} autoComplete="off" />
          <Input label="Kart numarası" placeholder="1234 5678 9012 3456" inputMode="numeric"
            value={card.number} onChange={onNumber} autoComplete="off" />
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ flex: 1 }}>
              <Input label="Son kullanma" placeholder="AA/YY" inputMode="numeric" value={card.expiry}
                onChange={onExpiry} autoComplete="off" />
            </div>
            <div style={{ flex: 1 }}>
              <Input label="CVV" type="password" placeholder="•••" maxLength={3} inputMode="numeric"
                value={card.cvv} onChange={onCvv} autoComplete="off" />
            </div>
          </div>
          <Button type="submit" variant="accent" loading={paying} style={{ width: '100%' }}>
            {formatPrice(request.listing_price)} öde
          </Button>
        </form>
      </Card>
    </div>
  );
}
