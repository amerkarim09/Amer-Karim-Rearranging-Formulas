(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Rearranger = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var R_GAS = 8.314;
  var K_COULOMB = 8.99e9;

  var FORMULAS = [
    {
      id: 'motion',
      name: 'v = u + a t',
      vars: ['u', 'v', 'a', 't'],
      lhs: function (m) { return m.v; },
      rhs: function (m) { return m.u + m.a * m.t; },
      targets: {
        a: { text: 'a = (v - u) / t', needs: ['v', 'u', 't'], fn: function (m) { if (m.t === 0) throw new Error('الزمن لازم يكون أكبر من صفر'); return (m.v - m.u) / m.t; } },
        t: { text: 't = (v - u) / a', needs: ['v', 'u', 'a'], fn: function (m) { if (m.a === 0) throw new Error('العجلة لازم تكون أكبر من صفر'); return (m.v - m.u) / m.a; } },
        u: { text: 'u = v - a t', needs: ['v', 'a', 't'], fn: function (m) { return m.v - m.a * m.t; } }
      }
    },
    {
      id: 'kinetic',
      name: 'E = ½ m v²',
      vars: ['E', 'm', 'v'],
      lhs: function (m) { return m.E; },
      rhs: function (m) { return 0.5 * m.m * m.v * m.v; },
      targets: {
        v: { text: 'v = √(2E / m)', needs: ['E', 'm'], fn: function (m) { if (m.m <= 0) throw new Error('الكتلة لازم تكون أكبر من صفر'); if (m.E < 0) throw new Error('الطاقة لازم تكون موجبة أو صفر'); return Math.sqrt(2 * m.E / m.m); } },
        m: { text: 'm = 2E / v²', needs: ['E', 'v'], fn: function (m) { if (m.v === 0) throw new Error('السرعة لازم تكون أكبر من صفر'); return 2 * m.E / (m.v * m.v); } }
      }
    },
    {
      id: 'gas',
      name: 'P V = n R T',
      vars: ['P', 'V', 'n', 'T'],
      lhs: function (m) { return m.P * m.V; },
      rhs: function (m) { return m.n * R_GAS * m.T; },
      targets: {
        T: { text: 'T = P V / (n R)', needs: ['P', 'V', 'n'], fn: function (m) { if (m.n <= 0) throw new Error('عدد المولات لازم يكون أكبر من صفر'); return m.P * m.V / (m.n * R_GAS); } },
        n: { text: 'n = P V / (R T)', needs: ['P', 'V', 'T'], fn: function (m) { if (m.T <= 0) throw new Error('درجة الحرارة بالكلفن لازم تكون أكبر من صفر'); return m.P * m.V / (R_GAS * m.T); } },
        V: { text: 'V = n R T / P', needs: ['n', 'T', 'P'], fn: function (m) { if (m.P <= 0) throw new Error('الضغط لازم يكون أكبر من صفر'); return m.n * R_GAS * m.T / m.P; } }
      }
    },
    {
      id: 'density',
      name: 'ρ = m / V',
      vars: ['ρ', 'm', 'V'],
      lhs: function (m) { return m['ρ']; },
      rhs: function (m) { return m.m / m.V; },
      targets: {
        V: { text: 'V = m / ρ', needs: ['m', 'ρ'], fn: function (m) { if (m['ρ'] <= 0) throw new Error('الكثافة لازم تكون أكبر من صفر'); return m.m / m['ρ']; } },
        m: { text: 'm = ρ V', needs: ['ρ', 'V'], fn: function (m) { return m['ρ'] * m.V; } }
      }
    },
    {
      id: 'pendulum',
      name: 'T = 2π √(l / g)',
      vars: ['T', 'l', 'g'],
      lhs: function (m) { return m.T; },
      rhs: function (m) { return 2 * Math.PI * Math.sqrt(m.l / m.g); },
      targets: {
        g: { text: 'g = 4π² l / T²', needs: ['l', 'T'], fn: function (m) { if (m.T <= 0) throw new Error('الزمن الدوري لازم يكون أكبر من صفر'); return 4 * Math.PI * Math.PI * m.l / (m.T * m.T); } },
        l: { text: 'l = g T² / (4π²)', needs: ['g', 'T'], fn: function (m) { return m.g * m.T * m.T / (4 * Math.PI * Math.PI); } }
      }
    },
    {
      id: 'coulomb',
      name: 'F = k q₁ q₂ / r²',
      vars: ['F', 'q1', 'q2', 'r'],
      lhs: function (m) { return m.F; },
      rhs: function (m) { return K_COULOMB * m.q1 * m.q2 / (m.r * m.r); },
      targets: {
        r: { text: 'r = √(k q₁ q₂ / F)', needs: ['q1', 'q2', 'F'], fn: function (m) { if (m.F <= 0) throw new Error('القوة لازم تكون أكبر من صفر'); if (m.q1 * m.q2 <= 0) throw new Error('حاصل ضرب الشحنتين لازم يكون أكبر من صفر'); return Math.sqrt(K_COULOMB * m.q1 * m.q2 / m.F); } }
      }
    }
  ];

  function find(id) {
    for (var i = 0; i < FORMULAS.length; i++) if (FORMULAS[i].id === id) return FORMULAS[i];
    throw new Error('مفيش صيغة بالاسم ده');
  }

  function list() {
    return FORMULAS.map(function (f) {
      return { id: f.id, name: f.name, vars: f.vars.slice(), targets: Object.keys(f.targets) };
    });
  }

  function targetsOf(id) {
    var f = find(id);
    return Object.keys(f.targets).map(function (k) { return { target: k, text: f.targets[k].text, needs: f.targets[k].needs.slice() }; });
  }

  // the value of the target, given the other variables
  function solve(id, target, values) {
    var f = find(id);
    if (!f.targets[target]) throw new Error('المتغير ده مش من أهداف الصيغة دي');
    var spec = f.targets[target];
    var m = {}, i;
    for (i = 0; i < spec.needs.length; i++) {
      var key = spec.needs[i];
      var v = values ? values[key] : undefined;
      if (typeof v !== 'number' || !isFinite(v)) throw new Error('قيمة ' + key + ' لازم تكون رقم');
      m[key] = v;
    }
    var out = spec.fn(m);
    if (!isFinite(out)) throw new Error('الناتج خارج نطاق الحساب العددي');
    return { value: out, text: spec.text, target: target, formula: f.name };
  }

  // substitute everything back into the original formula: both sides must agree
  function check(id, target, values, solvedValue) {
    var f = find(id);
    if (typeof solvedValue !== 'number' || !isFinite(solvedValue)) throw new Error('قيمة غير صالحة: الناتج');
    var m = {}, i;
    for (i = 0; i < f.vars.length; i++) {
      var key = f.vars[i];
      m[key] = key === target ? solvedValue : (values ? values[key] : undefined);
      if (typeof m[key] !== 'number' || !isFinite(m[key])) throw new Error('قيمة ' + key + ' لازم تكون رقم');
    }
    var left = f.lhs(m), right = f.rhs(m);
    var scale = Math.max(1, Math.abs(left), Math.abs(right));
    return { left: left, right: right, difference: Math.abs(left - right), agrees: Math.abs(left - right) <= 1e-9 * scale };
  }

  return { list: list, targetsOf: targetsOf, solve: solve, check: check, find: find };
}));
