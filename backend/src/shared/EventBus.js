// Sorumlu: Emir Ali — OBSERVER KALIBI
// Modüller olay yayınlar (publish), bildirim modülü bu olayları dinler (subscribe).
// Örnek:
//   EventBus.publish(EventBus.EVENTS.REQUEST_STATUS_CHANGED, { userId: 5, status: 'APPROVED' });
//   EventBus.subscribe(EventBus.EVENTS.REQUEST_STATUS_CHANGED, (veri) => { ... });
const { EventEmitter } = require('events');

class EventBus {
  constructor() {
    this.emitter = new EventEmitter();
    this.emitter.setMaxListeners(50);
  }

  subscribe(event, handler) {
    if (typeof handler !== 'function') {
      throw new TypeError('EventBus.subscribe için geçerli bir fonksiyon gerekli');
    }
    this.emitter.on(event, handler);
    return () => this.unsubscribe(event, handler);
  }

  once(event, handler) {
    if (typeof handler !== 'function') {
      throw new TypeError('EventBus.once için geçerli bir fonksiyon gerekli');
    }
    this.emitter.once(event, handler);
  }

  unsubscribe(event, handler) {
    this.emitter.off(event, handler);
  }

  publish(event, payload) {
    const listeners = this.emitter.listeners(event);
    for (const listener of listeners) {
      try {
        const result = listener(payload);
        if (result && typeof result.catch === 'function') {
          result.catch((err) => {
            console.error(`❌ EventBus async dinleyici hatası (${event}):`, err.message);
          });
        }
      } catch (err) {
        console.error(`❌ EventBus dinleyici hatası (${event}):`, err.message);
      }
    }
    return listeners.length;
  }

  listenerCount(event) {
    return this.emitter.listenerCount(event);
  }

  clear(event) {
    if (event) {
      this.emitter.removeAllListeners(event);
    } else {
      this.emitter.removeAllListeners();
    }
  }
}

// Olay adları tek yerde dursun, yazım hatası olmasın:
const EVENTS = {
  REQUEST_CREATED: 'REQUEST_CREATED',
  REQUEST_STATUS_CHANGED: 'REQUEST_STATUS_CHANGED',
  EXAM_ADDED: 'EXAM_ADDED',
  PAYMENT_COMPLETED: 'PAYMENT_COMPLETED',
  NEW_MESSAGE: 'NEW_MESSAGE',
  USER_BANNED: 'USER_BANNED',
  TASK_COMPLETED: 'TASK_COMPLETED',
};

const eventBus = new EventBus();
module.exports = eventBus;
module.exports.EventBus = EventBus;
module.exports.EVENTS = EVENTS;
