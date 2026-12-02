// Sorumlu: Emir Ali — OBSERVER KALIBI
// Modüller olay yayınlar (publish), bildirim modülü bu olayları dinler (subscribe).
// Örnek:
//   EventBus.publish('REQUEST_STATUS_CHANGED', { userId: 5, status: 'Onaylandı' });
//   EventBus.subscribe('REQUEST_STATUS_CHANGED', (veri) => { ... });
const { EventEmitter } = require('events');

class EventBus {
  constructor() { this.emitter = new EventEmitter(); }
  subscribe(event, handler) { this.emitter.on(event, handler); }
  unsubscribe(event, handler) { this.emitter.off(event, handler); }
  publish(event, payload) { this.emitter.emit(event, payload); }
}

// Olay adları tek yerde dursun, yazım hatası olmasın:
const EVENTS = {
  REQUEST_CREATED: 'REQUEST_CREATED',
  REQUEST_STATUS_CHANGED: 'REQUEST_STATUS_CHANGED',
  EXAM_ADDED: 'EXAM_ADDED',
  PAYMENT_COMPLETED: 'PAYMENT_COMPLETED',
  NEW_MESSAGE: 'NEW_MESSAGE',
};

module.exports = new EventBus();
module.exports.EVENTS = EVENTS;
