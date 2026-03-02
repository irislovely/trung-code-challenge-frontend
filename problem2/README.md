# Problem 2 - Fancy Form (Currency Swap)

A production-oriented currency swap frontend built with React and Vite.

## Overview

This implementation delivers a complete token swap flow with:

- token selection with searchable modal
- real-time exchange-rate conversion
- robust amount validation and balance checks
- simulated async swap submission state
- successful swap confirmation modal
- responsive and polished UI
- keyboard accessibility for key interactions

## Tech Stack

- React 19
- Vite 7
- Context API for state and business logic
- Vitest + Testing Library for UI/unit-style tests
- ESLint for static quality checks

## Data Sources

- Token prices: `https://interview.switcheo.com/prices.json`
- Token icons: `https://raw.githubusercontent.com/Switcheo/token-icons/main/tokens/{SYMBOL}.svg`

If price fetch fails, the app falls back to local token/price fixtures so the form remains usable.

## Key Production Decisions

1. Input contract and safeguards
- Swap rejects invalid amounts (`<= 0`, non-numeric).
- Same-token pairs are prevented at selection time and also rejected defensively in swap execution.
- Swap rejects missing/invalid exchange rates.
- Balance checks run before execution.

2. Stable token filtering
- Tokens are filtered to those with positive prices only.
- Exchange computations depend on validated price data.

3. Accessibility and keyboard behavior
- Token selectors and token rows are proper buttons.
- Modals support Escape-to-close.
- Focus is trapped inside open modals and restored on close.
- Form labels are associated with amount inputs.

4. Performance and state safety
- Icon cache is ref-based and stable.
- Debounced conversion/validation avoids noisy updates.
- Context methods use deterministic fallback behavior.

## Project Structure

```text
problem2/
  index.html
  package.json
  package-lock.json
  vite.config.js
  eslint.config.js
  src/
    App.jsx
    main.jsx
    index.css
    setupTests.js
    contexts/
      TokenContext.jsx
    components/
      CurrencySwap.jsx
      TokenSelector.jsx
      TokenModal.jsx
      TokenList.jsx
      TokenItem.jsx
      SuccessModal.jsx
    __tests__/
      CurrencySwap.test.jsx
      TokenContext.test.jsx
```

## Scripts

Run from `/problem2`.

- `npm install`
- `npm run dev`
- `npm run test:run`
- `npm run lint`
- `npm run build`
- `npm run preview`

## Automated Quality Checks

Current suite covers:

1. conversion flow after selecting tokens and entering amount
2. prevention of same-token swap submission
3. fallback behavior when remote price fetch fails
4. filtering out tokens with non-positive prices
5. swap-level validation for invalid token pair
6. fallback behavior when remote price fetch hangs (timeout path)
7. stale validation error recovery after token change
8. race-safety for token selector icon loading
9. race-safety for token list item icon loading

Validation status:

- `npm run test:run`: pass (3 files, 9 tests)
- `npm run lint`: pass
- `npm run build`: pass

## Notes

- Swap submission includes a simulated delay to represent backend interaction.
- UI supports desktop and mobile layouts.
