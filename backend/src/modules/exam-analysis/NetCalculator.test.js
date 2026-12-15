// Sorumlu: Kerem — NetCalculator (Strategy) testleri
// Ek paket gerekmez, Node'un kendi test aracı kullanılır. Çalıştırmak için:
//   docker compose exec backend node --test src/modules/exam-analysis/NetCalculator.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const NetCalculator = require('./NetCalculator');

test('TYT: 4 yanlış 1 doğruyu götürür', () => {
  const calc = new NetCalculator('TYT');
  assert.equal(calc.calculate(30, 8), 28);
  assert.equal(calc.calculate(32, 6), 30.5);
  assert.equal(calc.calculate(40, 0), 40);
});

test('AYT: 4 yanlış 1 doğruyu götürür', () => {
  const calc = new NetCalculator('AYT');
  assert.equal(calc.calculate(20, 4), 19);
  assert.equal(calc.calculate(10, 3), 9.25);
});

test('LGS: 3 yanlış 1 doğruyu götürür', () => {
  const calc = new NetCalculator('LGS');
  assert.equal(calc.calculate(80, 9), 77); // rehberdeki örnek
  assert.equal(calc.calculate(15, 3), 14);
});

test('Net 2 basamağa yuvarlanır', () => {
  assert.equal(new NetCalculator('LGS').calculate(10, 1), 9.67);
  assert.equal(new NetCalculator('LGS').calculate(10, 2), 9.33);
});

test('Hiç doğru yoksa net negatif olabilir', () => {
  assert.equal(new NetCalculator('TYT').calculate(0, 4), -1);
});

test('Soru sayıları resmi dağılımla aynı', () => {
  const total = (type) => Object.values(new NetCalculator(type).subjects).reduce((a, b) => a + b, 0);
  assert.equal(total('TYT'), 120);
  assert.equal(total('AYT'), 160);
  assert.equal(total('LGS'), 90);
});

test('Ders adı büyük/küçük harf duyarsız bulunur', () => {
  const calc = new NetCalculator('TYT');
  assert.deepEqual(calc.findSubject('  TÜRKÇE '), { name: 'Türkçe', questions: 40 });
  assert.deepEqual(calc.findSubject('fen bilimleri'), { name: 'Fen Bilimleri', questions: 20 });
  assert.equal(calc.findSubject('Fizik'), null); // Fizik TYT'de ayrı ders değil
});

test('Strateji sonradan değiştirilebilir', () => {
  const calc = new NetCalculator('TYT');
  assert.equal(calc.calculate(12, 3), 11.25);
  calc.setStrategy('LGS');
  assert.equal(calc.calculate(12, 3), 11);
});

test('Desteklenmeyen tür hata verir', () => {
  assert.throws(() => new NetCalculator('KPSS'), /Desteklenmeyen sınav türü/);
  assert.deepEqual(NetCalculator.types, ['TYT', 'AYT', 'LGS']);
});

test('Ders listesi form için [{subject, questions}] biçiminde', () => {
  const calc = new NetCalculator('TYT');
  assert.deepEqual(calc.subjectList, [
    { subject: 'Türkçe', questions: 40 },
    { subject: 'Sosyal Bilimler', questions: 20 },
    { subject: 'Matematik', questions: 40 },
    { subject: 'Fen Bilimleri', questions: 20 },
  ]);
  assert.equal(calc.wrongPerCorrect, 4);
  assert.equal(new NetCalculator('LGS').wrongPerCorrect, 3);
});
