## Problem 3 Quality Check

### Findings

1. **Compile/runtime bug: undefined variable `lhsPriority`**
- `lhsPriority` is referenced in filter logic but never declared.
- This is a hard failure.

2. **Type contract mismatch**
- `WalletBalance` is missing `blockchain`, while code reads `balance.blockchain`.
- This breaks type safety and can hide invalid data at runtime.

3. **Incorrect business filter**
- Current logic keeps `balance.amount <= 0`.
- For wallet rows, expected behavior is to keep positive balances.

4. **`any` in `getPriority`**
- `blockchain: any` bypasses TypeScript guarantees.
- This weakens correctness and maintainability.

5. **Comparator is incomplete**
- Sort callback does not explicitly handle equality with a stable secondary key.
- Can produce non-deterministic ordering for equal priorities.

6. **Invalid render data flow**
- `formattedBalances` is created but `rows` maps `sortedBalances`.
- Then `balance.formatted` is read from objects that do not contain `formatted`.

7. **Unsafe price access**
- `prices[balance.currency]` may be `undefined`, yielding `NaN` `usdValue`.
- Missing fallback handling.

8. **React key anti-pattern**
- Uses array index as key.
- Causes unstable identity during reordering/filtering.

9. **Unused/irrelevant code**
- `children` is destructured but unused.
- `prices` was listed in `useMemo` while not used in that stage.

10. **Repeated priority calculation**
- Priority is recomputed in both filter and sort for the same items.
- Avoidable overhead.

## Refactored Version

```tsx
interface WalletBalance {
  currency: string;
  amount: number;
  blockchain: string;
}

interface FormattedWalletBalance extends WalletBalance {
  formatted: string;
  usdValue: number;
  priority: number;
}

interface Props extends BoxProps {}

const PRIORITY_BY_BLOCKCHAIN: Record<string, number> = {
  Osmosis: 100,
  Ethereum: 50,
  Arbitrum: 30,
  Zilliqa: 20,
  Neo: 20,
};

const getPriority = (blockchain: string): number =>
  PRIORITY_BY_BLOCKCHAIN[blockchain] ?? -99;

const WalletPage: React.FC<Props> = (props: Props) => {
  const { ...rest } = props;
  const balances = useWalletBalances();
  const prices = usePrices();

  const viewBalances = useMemo<FormattedWalletBalance[]>(() => {
    return balances
      .map((balance) => {
        const priority = getPriority(balance.blockchain);
        const price = prices[balance.currency] ?? 0;
        return {
          ...balance,
          priority,
          usdValue: price * balance.amount,
          formatted: balance.amount.toFixed(2),
        };
      })
      .filter((balance) => balance.priority > -99 && balance.amount > 0)
      .sort(
        (a, b) =>
          b.priority - a.priority || a.currency.localeCompare(b.currency)
      );
  }, [balances, prices]);

  const rows = viewBalances.map((balance) => (
    <WalletRow
      key={`${balance.blockchain}:${balance.currency}`}
      amount={balance.amount}
      usdValue={balance.usdValue}
      formattedAmount={balance.formatted}
    />
  ));

  return <div {...rest}>{rows}</div>;
};
```

## Why this version is better

1. Type-safe inputs (`blockchain: string`, no `any`).
2. Deterministic filtering and sorting with clear intent.
3. Single derived pipeline (`map -> filter -> sort`) avoids inconsistent data paths.
4. Runtime-safe pricing (`?? 0`) prevents `NaN` display.
5. Stable React keys based on domain identity, not array index.

## Computational Efficiency Notes

1. Original code recalculates priority repeatedly during filter and sort for the same records.
2. Refactor computes `priority` once per row in the map stage, then reuses it.
3. Both versions still have sort complexity `O(n log n)`, but refactor reduces constant-factor overhead and avoids wasted derivation work.
4. Refactor removes dead intermediate flow (`formattedBalances` not used), reducing memory churn and cognitive load.
