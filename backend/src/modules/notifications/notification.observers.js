// Sorumlu: Emir Ali — OBSERVER KALIBI (dinleyiciler)
// Diğer modüller olay yayınlar; burası dinler ve kullanıcıya anlık bildirim gönderir.
const EventBus = require('../../shared/EventBus');
const { EVENTS } = EventBus;

module.exports = (io) => {
  EventBus.subscribe(EVENTS.REQUEST_STATUS_CHANGED, ({ userId, status }) => {
    // TODO: notifications tablosuna kaydet
    io.to(`user:${userId}`).emit('notification', { tip: 'talep', mesaj: `Talebinizin durumu: ${status}` });
  });

  EventBus.subscribe(EVENTS.EXAM_ADDED, ({ coachId, studentName }) => {
    io.to(`user:${coachId}`).emit('notification', { tip: 'deneme', mesaj: `${studentName} yeni deneme ekledi` });
  });
};
