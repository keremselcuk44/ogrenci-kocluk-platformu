// Sorumlu: Kerem — STRATEGY KALIBI
// Her sınav türünün net kuralı ve ders/soru dağılımı ayrı bir strateji sınıfıdır.
// Hesaplayıcı (NetCalculator) türe göre doğru stratejiyi seçer; kullanan kod hangi
// sınav olduğunu bilmek zorunda kalmaz.
//
//   new NetCalculator('LGS').calculate(80, 9)   // 77   (3 yanlış 1 doğruyu götürür)
//   new NetCalculator('TYT').calculate(30, 8)   // 28   (4 yanlış 1 doğruyu götürür)
//
// Yeni sınav türü eklemek = NetStrategy'den türeyen yeni sınıf + STRATEGIES'e bir satır.

class NetStrategy {
  get wrongPerCorrect() { throw new Error('wrongPerCorrect tanımlanmalı'); } // kaç yanlış 1 doğruyu götürür
  get subjects() { throw new Error('subjects tanımlanmalı'); }               // { 'Ders adı': soru sayısı }

  calculate(correct, wrong) {
    return correct - wrong / this.wrongPerCorrect;
  }
}

// TYT: 4 test, 120 soru · 4 yanlış 1 doğruyu götürür
class TytStrategy extends NetStrategy {
  get wrongPerCorrect() { return 4; }
  get subjects() {
    return { 'Türkçe': 40, 'Sosyal Bilimler': 20, 'Matematik': 40, 'Fen Bilimleri': 20 };
  }
}

// AYT: 160 soru (öğrenci alanına göre bir kısmını çözer) · 4 yanlış 1 doğruyu götürür
class AytStrategy extends NetStrategy {
  get wrongPerCorrect() { return 4; }
  get subjects() {
    return {
      'Türk Dili ve Edebiyatı': 24, 'Tarih-1': 10, 'Coğrafya-1': 6,
      'Tarih-2': 11, 'Coğrafya-2': 11, 'Felsefe Grubu': 12, 'Din Kültürü': 6,
      'Matematik': 40, 'Fizik': 14, 'Kimya': 13, 'Biyoloji': 13,
    };
  }
}

// LGS: 6 ders, 90 soru · 3 yanlış 1 doğruyu götürür
class LgsStrategy extends NetStrategy {
  get wrongPerCorrect() { return 3; }
  get subjects() {
    return {
      'Türkçe': 20, 'Matematik': 20, 'Fen Bilimleri': 20,
      'T.C. İnkılap Tarihi': 10, 'Din Kültürü': 10, 'Yabancı Dil': 10,
    };
  }
}

const STRATEGIES = { TYT: TytStrategy, AYT: AytStrategy, LGS: LgsStrategy };

const normalize = (s) => String(s || '').trim().toLocaleLowerCase('tr');

class NetCalculator {
  constructor(type) { this.setStrategy(type); }

  setStrategy(type) {
    const S = STRATEGIES[type];
    if (!S) throw new Error(`Desteklenmeyen sınav türü: ${type}`);
    this.type = type;
    this.strategy = new S();
  }

  // Net, 2 basamağa yuvarlanır (veritabanında NUMERIC(5,2))
  calculate(correct, wrong) {
    return Number(this.strategy.calculate(correct, wrong).toFixed(2));
  }

  get subjects() { return this.strategy.subjects; }

  // Kaç yanlışın 1 doğruyu götürdüğü (TYT/AYT: 4, LGS: 3) → istemci canlı net önizlemesi için
  get wrongPerCorrect() { return this.strategy.wrongPerCorrect; }

  // Formda gösterilecek ders listesi: [{ subject: 'Türkçe', questions: 40 }, ...]
  get subjectList() {
    return Object.entries(this.subjects).map(([subject, questions]) => ({ subject, questions }));
  }

  // Ders adını büyük/küçük harf duyarsız bulur → { name: 'Türkçe', questions: 40 } veya null
  findSubject(name) {
    const key = normalize(name);
    const entry = Object.entries(this.subjects).find(([subject]) => normalize(subject) === key);
    return entry ? { name: entry[0], questions: entry[1] } : null;
  }

  static get types() { return Object.keys(STRATEGIES); }
}

module.exports = NetCalculator;
