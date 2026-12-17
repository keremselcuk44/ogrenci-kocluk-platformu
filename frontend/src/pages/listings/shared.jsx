// Sorumlu: Recep — İlan / talep / ödeme sayfalarının ortak küçük parçaları
// NOT: ConfirmModal ve Toast GEÇİCİDİR. Kenan'ın ortak ConfirmDialog / Toast bileşenleri
// components/ altına gelince bu ikisi onlarla değiştirilecek (kullanım yerleri: Listings, Requests).
import { useCallback, useEffect, useRef, useState } from 'react';
import api, { errorMessage } from '../../api/client';
import { Button, Input, Modal } from '../../components';

export const formatPrice = (v) => `${Number(v || 0).toLocaleString('tr-TR')} ₺`;

export const formatDate = (v) =>
  v ? new Date(v).toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' }) : '';

// Talep durumları → Türkçe etiket + rozet rengi
export const REQUEST_STATUS = {
  PENDING: { label: 'Onay bekliyor', cls: 'badge-warning' },
  APPROVED: { label: 'Onaylandı, ödeme bekliyor', cls: '' },
  PAID: { label: 'Ödendi', cls: 'badge-success' },
  COMPLETED: { label: 'Tamamlandı', cls: 'badge-success' },
  CANCELLED: { label: 'İptal edildi', cls: 'badge-danger' },
};

// Silme / iptal onayı (window.confirm yerine)
export function ConfirmModal({
  open,
  title = 'Emin misin?',
  message,
  confirmText = 'Evet',
  cancelText = 'Vazgeç',
  variant = 'danger',
  loading = false,
  onConfirm,
  onClose,
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>{cancelText}</Button>
          <Button variant={variant} loading={loading} onClick={onConfirm} style={{ marginLeft: 8 }}>
            {confirmText}
          </Button>
        </>
      }
    >
      <p style={{ margin: 0 }}>{message}</p>
    </Modal>
  );
}

// İşlem sonrası kısa bildirim:  const { toast, showToast, hideToast } = useToast();
export function useToast() {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);

  const showToast = useCallback((text, type = 'success') => {
    clearTimeout(timer.current);
    setToast({ text, type });
    timer.current = setTimeout(() => setToast(null), 3500);
  }, []);

  const hideToast = useCallback(() => setToast(null), []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return { toast, showToast, hideToast };
}

export function Toast({ toast, onClose }) {
  if (!toast) return null;
  return (
    <div
      role="status"
      className={`alert ${toast.type === 'error' ? 'alert-error' : 'alert-success'}`}
      onClick={onClose}
      style={{
        position: 'fixed',
        right: 20,
        bottom: 20,
        zIndex: 1000,
        maxWidth: 360,
        cursor: 'pointer',
        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.15)',
      }}
    >
      {toast.text}
    </div>
  );
}

// Öğrencinin koçluk talebi gönderdiği pencere (ilan listesi ve ilan detayında ortak)
export function RequestModal({ listing, onClose, onSent }) {
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    setNote('');
    setError('');
  }, [listing]);

  const send = async () => {
    setSending(true);
    setError('');
    try {
      const { data } = await api.post('/requests', { listingId: listing.id, note: note.trim() });
      onSent?.(data);
    } catch (err) {
      setError(errorMessage(err, 'Talep gönderilemedi'));
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal
      open={Boolean(listing)}
      onClose={onClose}
      title="Koçluk talebi gönder"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Vazgeç</Button>
          <Button variant="accent" loading={sending} onClick={send} style={{ marginLeft: 8 }}>
            Talebi gönder
          </Button>
        </>
      }
    >
      {listing && (
        <>
          <p>
            <b>{listing.title}</b> · {formatPrice(listing.price)}
            {listing.coach_name && <><br /><small className="text-muted">Koç: {listing.coach_name}</small></>}
          </p>
          <Input
            label="Koça notun (isteğe bağlı)"
            as="textarea"
            placeholder="Hedefin, sınavın, eksik olduğun konular..."
            value={note}
            maxLength={1000}
            onChange={(e) => setNote(e.target.value)}
          />
          {error && <span className="form-error">{error}</span>}
        </>
      )}
    </Modal>
  );
}
