import { useEffect, useState } from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import { vi } from 'vitest';
import { PRICE_FETCH_TIMEOUT_MS, TokenProvider, useToken } from '../contexts/TokenContext';

const TokenCount = () => {
  const { getTokens, loading } = useToken();
  if (loading) {
    return <div data-testid="loading">loading</div>;
  }
  return <div data-testid="count">{getTokens().length}</div>;
};

const SwapValidationProbe = () => {
  const { loading, executeSwap } = useToken();
  const [error, setError] = useState('');

  useEffect(() => {
    if (loading) return;
    try {
      executeSwap('ETH', 'ETH', '1');
      setError('no error');
    } catch (e) {
      setError(e.message);
    }
  }, [loading, executeSwap]);

  return <div data-testid="swap-error">{error}</div>;
};

describe('TokenContext', () => {
  let warnSpy;

  beforeEach(() => {
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    warnSpy.mockRestore();
    vi.unstubAllGlobals();
  });

  it('falls back to local token data when price fetch fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('network error')));

    render(
      <TokenProvider>
        <TokenCount />
      </TokenProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('count')).toHaveTextContent('10');
    });
  });

  it('omits tokens that do not have a positive price', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => [
          { currency: 'ETH', price: '2000' },
          { currency: 'NOPE', price: '0' },
        ],
      })
    );

    render(
      <TokenProvider>
        <TokenCount />
      </TokenProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('count')).toHaveTextContent('1');
    });
  });

  it('rejects swap when source and destination tokens are the same', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new Error('network error')));

    render(
      <TokenProvider>
        <SwapValidationProbe />
      </TokenProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('swap-error')).toHaveTextContent('Source and destination tokens must be different');
    });
  });

  it('falls back when price fetch hangs beyond timeout', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn().mockImplementation(() => new Promise(() => {})));

    render(
      <TokenProvider>
        <TokenCount />
      </TokenProvider>
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(PRICE_FETCH_TIMEOUT_MS + 100);
    });

    expect(screen.getByTestId('count')).toHaveTextContent('10');
  });
});
