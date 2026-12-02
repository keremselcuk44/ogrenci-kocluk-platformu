// Sorumlu: Kerem — STRATEGY KALIBI
// Her sınav türünün net hesaplama kuralı ayrı bir strateji sınıfıdır.
class TytStrategy { calculate(d, y) { return d - y / 4; } }   // 4 yanlış 1 doğruyu götürür
class AytStrategy { calculate(d, y) { return d - y / 4; } }
class LgsStrategy { calculate(d, y) { return d - y / 3; } }   // 3 yanlış 1 doğruyu götürür

const STRATEGIES = { TYT: TytStrategy, AYT: AytStrategy, LGS: LgsStrategy };

class NetCalculator {
  constructor(type) { this.setStrategy(type); }
  setStrategy(type) {
    const S = STRATEGIES[type];
    if (!S) throw new Error(`Desteklenmeyen sınav türü: ${type}`);
    this.strategy = new S();
  }
  calculate(correct, wrong) {
    return Number(this.strategy.calculate(correct, wrong).toFixed(2));
  }
}

module.exports = NetCalculator;
