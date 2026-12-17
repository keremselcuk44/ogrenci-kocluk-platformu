// Sorumlu: Recep — İlan detay sayfası (/listings/:id, herkese açık)
// Ziyaretçi "Talep Gönder"e basınca giriş ekranına gider, giriş sonrası bu sayfaya geri döner.
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import api, { errorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Button, Card, Loading } from '../../components';
import { RequestModal, Toast, formatDate, formatPrice, useToast } from './shared';

export default function ListingDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, hasRole } = useAuth();
  const isStudent = hasRole('student');
  const isCoach = hasRole('coach');

  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reqOpen, setReqOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const { toast, showToast, hideToast } = useToast();

  useEffect(() => {
    setLoading(true);
    setError('');
    api.get(`/listings/${id}`)
      .then(({ data }) => setListing(data))
      .catch((err) => setError(errorMessage(err, 'İlan yüklenemedi')))
      .finally(() => setLoading(false));
  }, [id]);

  const onRequestClick = () => {
    if (!user) {
      navigate('/login', { state: { from: location } });
      return;
    }
    setReqOpen(true);
  };

  if (loading) return <Loading />;

  if (!listing) {
    return (
      <div style={{ maxWidth: 720, margin: '24px auto' }}>
        <div className="alert alert-error">{error || 'İlan bulunamadı'}</div>
        <Link to="/listings" className="btn btn-secondary">← Tüm ilanlar</Link>
      </div>
    );
  }

  const isOwner = isCoach && listing.coach_id === user?.id;

  return (
    <div style={{ maxWidth: 720, margin: '24px auto' }}>
      <Link to="/listings" className="text-muted" style={{ display: 'inline-block', marginBottom: 12 }}>
        ← Tüm ilanlar
      </Link>

      <Card
        title={listing.title}
        subtitle={`Koç: ${listing.coach_name || '—'}`}
        action={<span className="badge">{listing.subject || 'Genel'}</span>}
      >
        <p style={{ whiteSpace: 'pre-line' }}>{listing.description || 'Açıklama yok.'}</p>

        <div className="flex-between" style={{ marginTop: 16 }}>
          <div>
            <b style={{ fontSize: '1.4rem' }}>{formatPrice(listing.price)}</b>
            <br />
            <small className="text-muted">Yayın tarihi: {formatDate(listing.created_at)}</small>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {(!user || isStudent) && !sent && (
              <Button variant="accent" onClick={onRequestClick}>Talep Gönder</Button>
            )}
            {sent && (
              <Link to="/requests" className="btn btn-primary">Taleplerime git →</Link>
            )}
            {isOwner && (
              <Link to="/listings" className="btn btn-secondary">İlanlarımda düzenle</Link>
            )}
          </div>
        </div>

        {!user && (
          <p className="text-muted" style={{ marginBottom: 0 }}>
            Talep göndermek için giriş yapman gerekir; giriş sonrası bu ilana geri dönersin.
          </p>
        )}
        {user && !isStudent && !isOwner && (
          <p className="text-muted" style={{ marginBottom: 0 }}>
            Koçluk talebi yalnızca öğrenci hesaplarıyla gönderilebilir.
          </p>
        )}
      </Card>

      <RequestModal
        listing={reqOpen ? listing : null}
        onClose={() => setReqOpen(false)}
        onSent={() => {
          setReqOpen(false);
          setSent(true);
          showToast('Talebin koça gönderildi. Koç onaylayınca bildirim alacaksın.');
        }}
      />

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}
