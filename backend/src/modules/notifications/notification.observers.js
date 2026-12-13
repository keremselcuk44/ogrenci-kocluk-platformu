// Sorumlu: Emir Ali — OBSERVER KALIBI (dinleyiciler)
// Diğer modüller EventBus üzerinden olay yayınlar; burası dinler,
// notifications tablosuna kaydeder ve kullanıcıya Socket.IO ile anlık bildirim gönderir.
const EventBus = require('../../shared/EventBus');
const NotificationRepository = require('./notification.repository');

const { EVENTS } = EventBus;

const STATUS_LABELS = {
  PENDING: 'Beklemede',
  APPROVED: 'Onaylandı',
  PAID: 'Ödendi',
  COMPLETED: 'Tamamlandı',
  CANCELLED: 'İptal Edildi',
};

function formatStatus(status) {
  if (!status) return 'Güncellendi';
  return STATUS_LABELS[String(status).toUpperCase()] || String(status);
}

async function saveAndEmit(io, repo, { userId, type, message, meta = {} }) {
  if (!userId || !message) return null;

  let saved = null;
  try {
    saved = await repo.createNotification({ userId, type, message });
  } catch (err) {
    console.error(`❌ Bildirim veritabanına kaydedilemedi (${type}):`, err.message);
  }

  const payload = {
    id: saved?.id ?? Date.now(),
    user_id: Number(userId),
    type,
    tip: type,
    message,
    mesaj: message,
    is_read: saved?.is_read ?? false,
    created_at: saved?.created_at ?? new Date().toISOString(),
    meta,
  };

  if (io) {
    io.to(`user:${userId}`).emit('notification', payload);
  }

  return payload;
}

module.exports = (io, customRepo = null) => {
  const repo = customRepo || new NotificationRepository();
  const unsubscribers = [];

  // 1. Yeni koçluk talebi oluşturuldu -> Koça bildirim
  unsubscribers.push(
    EventBus.subscribe(EVENTS.REQUEST_CREATED, async ({ coachId, studentName, listingTitle } = {}) => {
      const targetId = coachId;
      if (!targetId) return;
      const ogrenci = studentName || 'Bir öğrenci';
      const ilan = listingTitle ? `"${listingTitle}" ilanı için ` : '';
      await saveAndEmit(io, repo, {
        userId: targetId,
        type: 'talep',
        message: `${ogrenci} ${ilan}yeni koçluk talebi gönderdi.`,
        meta: { studentName, listingTitle },
      });
    })
  );

  // 2. Talep durumu değişti -> Öğrenciye (veya hedef kullanıcıya) bildirim
  unsubscribers.push(
    EventBus.subscribe(EVENTS.REQUEST_STATUS_CHANGED, async ({ userId, status, listingTitle } = {}) => {
      if (!userId) return;
      const durumMetni = formatStatus(status);
      const ilanEki = listingTitle ? `"${listingTitle}" ` : '';
      await saveAndEmit(io, repo, {
        userId,
        type: 'talep',
        message: `${ilanEki}talebinizin durumu güncellendi: ${durumMetni}`,
        meta: { status, listingTitle },
      });
    })
  );

  // 3. Yeni deneme eklendi -> Koça bildirim
  unsubscribers.push(
    EventBus.subscribe(EVENTS.EXAM_ADDED, async ({ coachId, studentName, examName } = {}) => {
      if (!coachId) return;
      const ogrenci = studentName || 'Öğrenciniz';
      const deneme = examName ? ` (${examName})` : '';
      await saveAndEmit(io, repo, {
        userId: coachId,
        type: 'deneme',
        message: `${ogrenci} yeni deneme sonucu ekledi${deneme}.`,
        meta: { studentName, examName },
      });
    })
  );

  // 4. Ödeme tamamlandı -> Koça (ve varsa öğrenciye) bildirim
  unsubscribers.push(
    EventBus.subscribe(EVENTS.PAYMENT_COMPLETED, async ({ coachId, studentId, amount, studentName } = {}) => {
      const tutar = amount !== undefined && amount !== null ? ` (${amount} ₺)` : '';
      if (coachId) {
        const ogrenci = studentName ? `${studentName} için ` : '';
        await saveAndEmit(io, repo, {
          userId: coachId,
          type: 'odeme',
          message: `${ogrenci}ödeme tamamlandı${tutar}.`,
          meta: { amount, studentId },
        });
      }
      if (studentId) {
        await saveAndEmit(io, repo, {
          userId: studentId,
          type: 'odeme',
          message: `Ödemeniz başarıyla alındı${tutar}.`,
          meta: { amount, coachId },
        });
      }
    })
  );

  // 5. Yeni sohbet mesajı -> Alıcıya bildirim
  unsubscribers.push(
    EventBus.subscribe(EVENTS.NEW_MESSAGE, async ({ to, from, senderName, text, content } = {}) => {
      if (!to) return;
      const rawText = String(text ?? content ?? '').trim();
      const preview = rawText.length > 60 ? `${rawText.slice(0, 60)}...` : rawText;
      const gonderen = senderName || `Kullanıcı #${from}`;
      await saveAndEmit(io, repo, {
        userId: to,
        type: 'mesaj',
        message: `${gonderen}: ${preview || 'Yeni bir mesaj gönderdi'}`,
        meta: { from, senderName },
      });
    })
  );

  // 6. Kullanıcı hesabı yönetici tarafından kısıtlandı / aktifleştirildi
  unsubscribers.push(
    EventBus.subscribe(EVENTS.USER_BANNED, async ({ userId, isActive } = {}) => {
      if (!userId) return;
      const message = isActive
        ? 'Hesabınızın erişim kısıtlaması yönetici tarafından kaldırıldı.'
        : 'Hesabınız yönetici tarafından pasif hale getirildi.';
      await saveAndEmit(io, repo, {
        userId,
        type: 'sistem',
        message,
        meta: { isActive },
      });
    })
  );

  return () => {
    for (const unsub of unsubscribers) unsub();
  };
};
