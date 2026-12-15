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

// Bildirim türüne göre tıklanınca gidilecek uygulama içi sayfa adresi
function resolveNotificationLink(type, meta = {}) {
  switch (type) {
    case 'talep':
    case 'odeme':
      return '/requests';
    case 'deneme':
      return '/exams';
    case 'gorev':
      return '/plan';
    case 'mesaj':
      return meta?.from ? `/chat?user=${meta.from}` : '/chat';
    case 'sistem':
      return '/profile';
    default:
      return '/panel';
  }
}

async function saveAndEmit(io, repo, { userId, type, message, link, meta = {} }) {
  if (!userId || !message) return null;

  let saved = null;
  try {
    saved = await repo.createNotification({ userId, type, message });
  } catch (err) {
    console.error(`❌ Bildirim veritabanına kaydedilemedi (${type}):`, err.message);
  }

  const targetLink = link || resolveNotificationLink(type, meta);

  const payload = {
    id: saved?.id ?? Date.now(),
    user_id: Number(userId),
    type,
    tip: type,
    message,
    mesaj: message,
    link: targetLink,
    is_read: saved?.is_read ?? false,
    created_at: saved?.created_at ?? new Date().toISOString(),
    meta,
  };

  if (io) {
    io.to(`user:${userId}`).emit('notification', payload);
  }

  return payload;
}

function registerNotificationObservers(io, customRepo = null) {
  const repo = customRepo || new NotificationRepository();
  const unsubscribers = [];

  // 1. Yeni koçluk talebi oluşturuldu -> Koça bildirim
  unsubscribers.push(
    EventBus.subscribe(EVENTS.REQUEST_CREATED, async ({ coachId, studentName, listingTitle } = {}) => {
      if (!coachId) return;
      const ogrenci = studentName || 'Bir öğrenci';
      const ilan = listingTitle ? `"${listingTitle}" ilanı için ` : '';
      await saveAndEmit(io, repo, {
        userId: coachId,
        type: 'talep',
        message: `${ogrenci} ${ilan}yeni koçluk talebi gönderdi.`,
        link: '/requests',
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
        link: '/requests',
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
        link: '/exams',
        meta: { studentName, examName },
      });
    })
  );

  // 4. Ödeme tamamlandı -> Koça ve öğrenciye bildirim
  unsubscribers.push(
    EventBus.subscribe(EVENTS.PAYMENT_COMPLETED, async ({ coachId, studentId, amount, studentName } = {}) => {
      const tutar = amount !== undefined && amount !== null ? ` (${amount} ₺)` : '';
      if (coachId) {
        const ogrenci = studentName ? `${studentName} için ` : '';
        await saveAndEmit(io, repo, {
          userId: coachId,
          type: 'odeme',
          message: `${ogrenci}ödeme tamamlandı${tutar}.`,
          link: '/requests',
          meta: { amount, studentId },
        });
      }
      if (studentId) {
        await saveAndEmit(io, repo, {
          userId: studentId,
          type: 'odeme',
          message: `Ödemeniz başarıyla alındı${tutar}.`,
          link: '/requests',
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
        link: from ? `/chat?user=${from}` : '/chat',
        meta: { from, senderName },
      });
    })
  );

  // 6. Görev tamamlandı (Kenan'ın TASK_COMPLETED olayı) -> Koça bildirim
  unsubscribers.push(
    EventBus.subscribe(
      EVENTS.TASK_COMPLETED,
      async ({ coachId, studentName, taskTitle, title, studentId } = {}) => {
        if (!coachId) return;
        const ogrenci = studentName || 'Öğrenciniz';
        const gorevAdi = taskTitle || title;
        const gorevEki = gorevAdi ? ` ("${gorevAdi}")` : '';
        await saveAndEmit(io, repo, {
          userId: coachId,
          type: 'gorev',
          message: `${ogrenci} bir çalışma görevini tamamladı${gorevEki}.`,
          link: '/plan',
          meta: { studentId, studentName, taskTitle: gorevAdi },
        });
      }
    )
  );

  // 7. E4: Kullanıcı hesabı engellendiğinde anında çıkış yaptır (force-logout) ve soketi kapat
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
        link: '/profile',
        meta: { isActive },
      });

      if (!isActive && io) {
        const room = `user:${userId}`;
        io.to(room).emit('force-logout', {
          reason: 'Hesabınız yönetici tarafından engellendi.',
        });

        // İstemcinin force-logout olayını alabilmesi için kısa gecikmeyle soketi kapat
        if (typeof io.in === 'function') {
          setTimeout(() => {
            try {
              const target = io.in(room);
              if (target && typeof target.disconnectSockets === 'function') {
                target.disconnectSockets(true);
              }
            } catch (err) {
              console.error('❌ Engellenen kullanıcı soketi kapatılamadı:', err.message);
            }
          }, 150);
        }
      }
    })
  );

  return () => {
    for (const unsub of unsubscribers) unsub();
  };
}

module.exports = registerNotificationObservers;
module.exports.resolveNotificationLink = resolveNotificationLink;
