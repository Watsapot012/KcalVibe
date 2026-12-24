import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTIVITY_MULTIPLIERS,
  GOAL_ADJUSTMENTS,
  calculateBMR,
  calculateTDEE,
  calculateTargetMacros,
  formatThaiShortDate,
} from './nutrition';

test('calculateBMR computes Mifflin-St Jeor values for male and female', () => {
  // male: 10*70 + 6.25*175 - 5*28 + 5 = 700 + 1093.75 - 140 + 5 = 1658.75 -> 1659
  assert.equal(calculateBMR('male', 70, 175, 28), 1659);
  // female: 10*55 + 6.25*160 - 5*25 - 161 = 550 + 1000 - 125 - 161 = 1264
  assert.equal(calculateBMR('female', 55, 160, 25), 1264);
});

test('calculateTDEE applies the expected activity multiplier', () => {
  const bmr = 1600;
  assert.equal(calculateTDEE(bmr, 'sedentary'), Math.round(bmr * ACTIVITY_MULTIPLIERS.sedentary.factor));
  assert.equal(calculateTDEE(bmr, 'light'), Math.round(bmr * 1.375));
  assert.equal(calculateTDEE(bmr, 'moderate'), Math.round(bmr * 1.55));
  assert.equal(calculateTDEE(bmr, 'active'), Math.round(bmr * 1.725));
  assert.equal(calculateTDEE(bmr, 'very_active'), Math.round(bmr * 1.9));
});

test('calculateTargetMacros splits calories according to health goal', () => {
  const lose = calculateTargetMacros(2000, 'lose');
  assert.deepEqual(lose, { proteinG: 150, carbsG: 200, fatG: 67 });

  const maintain = calculateTargetMacros(2000, 'maintain');
  assert.deepEqual(maintain, { proteinG: 125, carbsG: 240, fatG: 60 });

  const gain = calculateTargetMacros(2000, 'gain');
  assert.deepEqual(gain, { proteinG: 140, carbsG: 235, fatG: 56 });
});

test('GOAL_ADJUSTMENTS has negative, zero, and positive calorie deltas', () => {
  assert.ok(GOAL_ADJUSTMENTS.lose.deltaKcal < 0);
  assert.equal(GOAL_ADJUSTMENTS.maintain.deltaKcal, 0);
  assert.ok(GOAL_ADJUSTMENTS.gain.deltaKcal > 0);
});

test('formatThaiShortDate formats ISO dates and passes through invalid strings', () => {
  assert.equal(formatThaiShortDate('2026-01-05'), '5 ม.ค.');
  assert.equal(formatThaiShortDate('2026-12-24'), '24 ธ.ค.');
  assert.equal(formatThaiShortDate('2026-15-03'), '3 ธ.ค.');
  assert.equal(formatThaiShortDate('2026-00-09'), '9 ม.ค.');
  assert.equal(formatThaiShortDate('invalid-date'), 'invalid-date');
});
