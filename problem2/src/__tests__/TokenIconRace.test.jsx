import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import TokenItem from '../components/TokenItem';
import TokenSelector from '../components/TokenSelector';

const useTokenMock = vi.hoisted(() => vi.fn());

vi.mock('../contexts/TokenContext', () => ({
  useToken: useTokenMock,
}));

const createDeferred = () => {
  let resolve;
  const promise = new Promise((res) => {
    resolve = res;
  });
  return { promise, resolve };
};

describe('Token icon async race guards', () => {
  beforeEach(() => {
    useTokenMock.mockReset();
  });

  it('TokenSelector keeps latest token icon when older request resolves later', async () => {
    const pendingIcons = {
      ETH: createDeferred(),
      USDC: createDeferred(),
    };

    const getTokenIcon = vi.fn((symbol) => pendingIcons[symbol].promise);
    useTokenMock.mockReturnValue({ getTokenIcon });

    const { rerender } = render(
      <TokenSelector token={{ symbol: 'ETH' }} onClick={() => {}} />
    );

    rerender(<TokenSelector token={{ symbol: 'USDC' }} onClick={() => {}} />);

    pendingIcons.USDC.resolve('usdc.svg');
    await waitFor(() => {
      expect(screen.getByAltText('USDC').getAttribute('src')).toBe('usdc.svg');
    });

    pendingIcons.ETH.resolve('eth.svg');
    await waitFor(() => {
      expect(screen.getByAltText('USDC').getAttribute('src')).toBe('usdc.svg');
    });
  });

  it('TokenItem keeps latest token icon when older request resolves later', async () => {
    const pendingIcons = {
      ETH: createDeferred(),
      USDC: createDeferred(),
    };

    const getTokenIcon = vi.fn((symbol) => pendingIcons[symbol].promise);
    useTokenMock.mockReturnValue({
      getTokenIcon,
      getPrice: () => 1,
      formatPrice: () => '1.0000',
    });

    const { rerender } = render(
      <TokenItem token={{ symbol: 'ETH', name: 'Ethereum' }} onClick={() => {}} />
    );

    rerender(<TokenItem token={{ symbol: 'USDC', name: 'USD Coin' }} onClick={() => {}} />);

    pendingIcons.USDC.resolve('usdc.svg');
    await waitFor(() => {
      expect(screen.getByAltText('USDC').getAttribute('src')).toBe('usdc.svg');
    });

    pendingIcons.ETH.resolve('eth.svg');
    await waitFor(() => {
      expect(screen.getByAltText('USDC').getAttribute('src')).toBe('usdc.svg');
    });
  });
});
