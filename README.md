# Amer Karim · Rearranging Formulas

Make any variable the subject of six physics formulas, with the rearranged form written out and the answer checked by substituting it back. In Arabic.

**Live:** https://amerkarim09.github.io/Amer-Karim-Rearranging-Formulas/

## What it does

1. **Pick the formula and the unknown.** Six formulas: `v = u + at`, `E = ½mv²`, `PV = nRT`, `ρ = m/V`, `T = 2π√(l/g)` and `F = kq₁q₂/r²`. Each offers the variables that can be made the subject, and the page builds exactly the inputs that one needs.
2. **The rearranged form, written out.** `a = (v - u)/t`, `v = √(2E/m)`, `g = 4π²l/T²` and the rest, so the algebra is visible rather than hidden.
3. **The check.** Every answer is substituted back into the original formula and both sides are printed; they must agree, and the page says so in words.

Refused in Arabic: an unknown formula, a variable that is not a target of that formula, a missing or non-numeric input, a division by zero inside a rearrangement, a negative mass or energy under a root, and a non-positive temperature in kelvin.

## The library

`lib.js` is a UMD module: the page loads it with a `<script>` tag and the tests import the same file.

```js
Rearranger.solve('motion', 'a', { v: 20, u: 0, t: 4 }).value   // 5
Rearranger.check('motion', 'a', { v: 20, u: 0, t: 4 }, 5).agrees  // true
Rearranger.solve('pendulum', 'g', { l: 1, T: 2.006 }).value    // 9.8107
Rearranger.targetsOf('kinetic')[0].text                        // 'v = √(2E / m)'
```

## Tests

```bash
npm test
```

The 15 tests cover the six formulas and their variables, the acceleration, the time and the initial velocity from the motion formula, the speed and mass from the kinetic energy, the gas law for temperature, moles and volume, the density formula both ways, the pendulum for gravity and length, Coulomb for the separation, every solved value passing the substitution check, a wrong value failing it, every refusal with its Arabic message, the target list carrying the rearranged form and what it needs, the library in a bare `vm` context, no duplicate id, and the page loading that same library without solving anything itself.

CI runs the suite on Node 18, 20 and 22 on every push.

MIT © Amer Karim
