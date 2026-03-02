const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const filePath = path.join(__dirname, 'index.js');
const source = fs.readFileSync(filePath, 'utf8');
const context = {};
vm.createContext(context);
vm.runInContext(source, context);

const { sum_to_n_a, sum_to_n_b, sum_to_n_c } = context;

const implementations = [sum_to_n_a, sum_to_n_b, sum_to_n_c];

test('returns correct sums for representative valid inputs', () => {
  const cases = [
    { n: 0, expected: 0 },
    { n: 1, expected: 1 },
    { n: 2, expected: 3 },
    { n: 5, expected: 15 },
    { n: 10, expected: 55 },
    { n: 100, expected: 5050 },
  ];

  for (const fn of implementations) {
    for (const { n, expected } of cases) {
      assert.equal(fn(n), expected);
    }
  }
});

test('all implementations are consistent over a larger sample', () => {
  for (let n = 0; n <= 100000; n += 997) {
    const a = sum_to_n_a(n);
    const b = sum_to_n_b(n);
    const c = sum_to_n_c(n);
    assert.equal(a, b);
    assert.equal(b, c);
  }
});

test('throws TypeError for non-finite or non-integer inputs', () => {
  const invalid = [NaN, Infinity, -Infinity, 1.25, '5', null, undefined];
  for (const fn of implementations) {
    for (const value of invalid) {
      assert.throws(
        () => fn(value),
        (error) => error && error.name === 'TypeError' && /finite integer/.test(error.message)
      );
    }
  }
});

test('throws RangeError for negative inputs', () => {
  const invalid = [-1, -2, -100];
  for (const fn of implementations) {
    for (const value of invalid) {
      assert.throws(
        () => fn(value),
        (error) => error && error.name === 'RangeError' && /greater than or equal to 0/.test(error.message)
      );
    }
  }
});

test('throws RangeError when result exceeds MAX_SAFE_INTEGER', () => {
  // n = 134,217,728 produces n(n+1)/2 > Number.MAX_SAFE_INTEGER
  const tooLarge = 134217728;
  for (const fn of implementations) {
    assert.throws(
      () => fn(tooLarge),
      (error) => error && error.name === 'RangeError' && /MAX_SAFE_INTEGER/.test(error.message)
    );
  }
});
