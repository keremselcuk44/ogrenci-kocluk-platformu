// Sorumlu: Kerem — FACTORY KALIBI
// Role göre doğru kullanıcı nesnesini üretir. Yeni rol = yeni sınıf + map'e bir satır.
class User {
  constructor({ id, name, email }) { Object.assign(this, { id, name, email }); }
  get role() { throw new Error('role tanımlanmalı'); }
  get permissions() { return []; }
  toJSON() { return { id: this.id, name: this.name, email: this.email, role: this.role, permissions: this.permissions }; }
}

class Student extends User {
  get role() { return 'student'; }
  get permissions() { return ['exam:create', 'request:create', 'plan:view']; }
}
class Coach extends User {
  get role() { return 'coach'; }
  get permissions() { return ['listing:create', 'request:respond', 'plan:edit']; }
}
class Admin extends User {
  get role() { return 'admin'; }
  get permissions() { return ['*']; }
}

const ROLES = { student: Student, coach: Coach, admin: Admin };

class UserFactory {
  static create(role, data) {
    const Cls = ROLES[role];
    if (!Cls) throw new Error(`Bilinmeyen rol: ${role}`);
    return new Cls(data);
  }
}

module.exports = UserFactory;
