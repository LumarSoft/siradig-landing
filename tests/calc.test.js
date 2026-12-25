// Reproduces the three worked cases of the phase 1 report and the published
// salary floors. Run with: node --test
const test = require('node:test');
const assert = require('node:assert');
const { estimate } = require('../js/calc.js');

const near = (actual, expected, tolerance = 2) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `expected ~${expected}, got ${actual}`);

test('case A: single, rent and health plan', () => {
  const r = estimate({ monthlyGross: 4200000, rentPaid: 900000 * 12, notHomeowner: true, healthPaid: 150000 * 12 });
  near(r.net, 45479981, 5);
  near(r.taxBefore, 704435.64, 5);
  near(r.allowedTotal, 6120000);
  near(r.taxAfter, 76818.95, 5);
  near(r.saving, 627616.70, 5);
});

test('case B: two children, school, domestic staff and health plan', () => {
  const r = estimate({ monthlyGross: 6500000, children: 2, educationPaid: 5000000, domesticPaid: 4200000, healthPaid: 400000 * 12 });
  near(r.net, 74794056, 5);
  near(r.taxBefore, 5372463.20, 5);
  near(r.allowed.health, 3409309.36, 5);
  near(r.saving, 2292993.41, 5);
});

test('case C: high salary, capped rent and domestic staff', () => {
  const r = estimate({ monthlyGross: 12000000, rentPaid: 1800000 * 12, notHomeowner: true, domesticPaid: 7500000, healthPaid: 350000 * 12 });
  near(r.taxBefore, 30264396.54, 5);
  near(r.allowedTotal, 16239342.72);
  near(r.saving, 5683769.95, 5);
});

test('salary floors published by the press for the second half of 2026', () => {
  // Just under the floor there is no tax; a little above there is.
  assert.strictEqual(estimate({ monthlyGross: 3400000 }).taxBefore, 0);
  assert.ok(estimate({ monthlyGross: 3600000 }).taxBefore > 0);
  assert.strictEqual(estimate({ monthlyGross: 4500000, spouse: true, children: 2 }).taxBefore, 0);
  assert.ok(estimate({ monthlyGross: 4800000, spouse: true, children: 2 }).taxBefore > 0);
});

test('rent is ignored when the person owns a property', () => {
  const r = estimate({ monthlyGross: 4200000, rentPaid: 900000 * 12, notHomeowner: false });
  assert.strictEqual(r.allowed.rent, 0);
  assert.strictEqual(r.saving, 0);
  assert.strictEqual(r.rentSkipped, true);
});

test('saving never exceeds the tax that was due', () => {
  const r = estimate({ monthlyGross: 3700000, rentPaid: 2000000 * 12, notHomeowner: true, domesticPaid: 9000000, educationPaid: 9000000 });
  assert.ok(r.saving <= r.taxBefore + 0.01);
  assert.strictEqual(r.taxAfter, 0);
});
