// Sorumlu: Recep — STATE KALIBI
// Talep durumları: PENDING -> APPROVED -> PAID -> COMPLETED  (PENDING/APPROVED -> CANCELLED)
// Her durum, o durumda hangi geçişlere izin verildiğini kendisi bilir.
class State {
  constructor(ctx) { this.ctx = ctx; }
  approve()  { throw new Error(`${this.name} durumunda onaylanamaz`); }
  pay()      { throw new Error(`${this.name} durumunda ödeme yapılamaz`); }
  complete() { throw new Error(`${this.name} durumunda tamamlanamaz`); }
  cancel()   { throw new Error(`${this.name} durumunda iptal edilemez`); }
}

class PendingState extends State {
  get name() { return 'PENDING'; }
  approve() { this.ctx.setState('APPROVED'); }
  cancel()  { this.ctx.setState('CANCELLED'); }
}
class ApprovedState extends State {
  get name() { return 'APPROVED'; }
  pay()    { this.ctx.setState('PAID'); }
  cancel() { this.ctx.setState('CANCELLED'); }
}
class PaidState extends State {
  get name() { return 'PAID'; }
  complete() { this.ctx.setState('COMPLETED'); }
}
class CompletedState extends State { get name() { return 'COMPLETED'; } }
class CancelledState extends State { get name() { return 'CANCELLED'; } }

const STATES = {
  PENDING: PendingState, APPROVED: ApprovedState, PAID: PaidState,
  COMPLETED: CompletedState, CANCELLED: CancelledState,
};

class RequestContext {
  // onChange(yeniDurum): durum her değiştiğinde çağrılır (ilk kurulumda çağrılmaz)
  constructor(status = 'PENDING', onChange = null) {
    this.setState(status);
    this.onChange = onChange;
  }
  setState(status) {
    this.state = new STATES[status](this);
    if (this.onChange) this.onChange(status);
  }
  get status() { return this.state.name; }
  approve()  { this.state.approve(); }
  pay()      { this.state.pay(); }
  complete() { this.state.complete(); }
  cancel()   { this.state.cancel(); }
}

module.exports = RequestContext;