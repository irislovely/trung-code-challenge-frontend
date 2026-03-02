# Problem 1 - Three Ways to Sum to n

This folder contains three distinct JavaScript implementations for summing integers from `1` to `n`:

- `sum_to_n_a`: constant-time arithmetic formula
- `sum_to_n_b`: iterative loop
- `sum_to_n_c`: recursive divide-and-conquer recurrence (logarithmic call depth)

All implementations are in:

- `/problem1/index.js`

## Input and Output Contract

Input:

- `n` must be a finite integer.
- `n` must be greater than or equal to `0`.

Output:

- Returns the summation `1 + 2 + ... + n`.

Failure behavior:

- Throws `TypeError` when `n` is not a finite integer.
- Throws `RangeError` when `n < 0`.
- Throws `RangeError` if computed result exceeds `Number.MAX_SAFE_INTEGER`.

## Implementation Notes

### Shared guards

- `normalizeN(n)` validates and normalizes input.
- `assertSafeInteger(value)` rejects unsafe numeric results.

### Method A (`sum_to_n_a`)

- Formula: `n * (n + 1) / 2`
- Time complexity: `O(1)`
- Space complexity: `O(1)`

### Method B (`sum_to_n_b`)

- Iterative accumulation from `1` to `n`.
- Time complexity: `O(n)`
- Space complexity: `O(1)`

### Method C (`sum_to_n_c`)

- Recurrence:
  - `S(2k) = 2*S(k) + k^2`
  - `S(2k + 1) = 2*S(k) + k^2 + 2k + 1`
- Recursive depth is `O(log n)`, avoiding deep linear recursion.
- Time complexity: `O(log n)` recursive calls.
- Space complexity: `O(log n)` call stack.

## Verification Performed

The following checks were run in the workspace:

1. Consistency check across representative values (`0` to `100000`, step `997`) to confirm all three implementations return identical results.
2. Invalid input checks for `-1`, `1.1`, `NaN`, and `Infinity` to confirm expected exceptions.

Observed result:

- Consistency: pass
- Invalid inputs: correctly threw `RangeError`/`TypeError` by contract

## Automated Tests

Test file:

- `/problem1/problem1.test.js`

Run:

```bash
node --test /problem1/problem1.test.js
```

Coverage of the test file:

- Correct sums for representative valid inputs
- Cross-implementation consistency over a larger sampled range
- `TypeError` for non-finite / non-integer inputs
- `RangeError` for negative inputs
- `RangeError` when result exceeds `Number.MAX_SAFE_INTEGER`
