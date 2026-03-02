import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import App from '../App';

const mockPrices = [
  { currency: 'ETH', price: '2000' },
  { currency: 'USDC', price: '1' },
  { currency: 'BTC', price: '45000' },
];

const createFetchMock = () =>
  vi.fn((url) => {
    if (String(url).includes('prices.json')) {
      return Promise.resolve({
        ok: true,
        json: async () => mockPrices,
      });
    }
    return Promise.resolve({ ok: true });
  });

describe('CurrencySwap', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const selectTokenForField = async (user, fieldLabel, symbol) => {
    const sectionLabel = screen.getByText(new RegExp(`^${fieldLabel}$`, 'i'));
    const section = sectionLabel.closest('.token-section');
    if (!section) {
      throw new Error(`Could not find token section for label: ${fieldLabel}`);
    }
    const selectorButton = within(section).getByRole('button');
    await user.click(selectorButton);
    const dialog = await screen.findByRole('dialog', { name: /select token/i });
    const tokenButton = within(dialog).getByRole('button', { name: new RegExp(`^${symbol}`, 'i') });
    await user.click(tokenButton);
  };

  it('calculates the conversion after selecting tokens and entering an amount', async () => {
    vi.stubGlobal('fetch', createFetchMock());
    const user = userEvent.setup();

    render(<App />);

    await waitFor(() => {
      expect(screen.queryByText(/loading tokens/i)).not.toBeInTheDocument();
    });

    await selectTokenForField(user, 'From', 'ETH');
    await selectTokenForField(user, 'To', 'USDC');

    const [fromInput, toInput] = screen.getAllByPlaceholderText('0.00');
    await user.type(fromInput, '1');

    await waitFor(() => {
      expect(toInput).toHaveValue('2000');
    });

    expect(
      screen.getByRole('button', { name: /swap eth to usdc/i })
    ).toBeEnabled();
  });

  it('does not allow selecting the same token for both fields', async () => {
    vi.stubGlobal('fetch', createFetchMock());
    const user = userEvent.setup();

    render(<App />);

    await waitFor(() => {
      expect(screen.queryByText(/loading tokens/i)).not.toBeInTheDocument();
    });

    await selectTokenForField(user, 'From', 'ETH');

    const toSectionLabel = screen.getByText(/^to$/i);
    const toSection = toSectionLabel.closest('.token-section');
    if (!toSection) {
      throw new Error('Could not find token section for label: To');
    }
    const toSelectorButton = within(toSection).getByRole('button');
    await user.click(toSelectorButton);

    const dialog = await screen.findByRole('dialog', { name: /select token/i });
    expect(within(dialog).queryByRole('button', { name: /^ETH/i })).not.toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: /^USDC/i })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: /^BTC/i })).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /^USDC/i }));
    expect(screen.getByRole('button', { name: /enter amount/i })).toBeDisabled();
  });

  it('clears insufficient-balance error when token change makes amount valid', async () => {
    vi.stubGlobal('fetch', createFetchMock());
    const user = userEvent.setup();

    render(<App />);

    await waitFor(() => {
      expect(screen.queryByText(/loading tokens/i)).not.toBeInTheDocument();
    });

    await selectTokenForField(user, 'From', 'ETH');
    await selectTokenForField(user, 'To', 'USDC');

    const [fromInput] = screen.getAllByPlaceholderText('0.00');
    await user.type(fromInput, '700');

    await waitFor(() => {
      expect(screen.getByText(/insufficient balance/i)).toBeInTheDocument();
    });

    await selectTokenForField(user, 'To', 'BTC');
    await selectTokenForField(user, 'From', 'USDC');

    await waitFor(() => {
      expect(screen.queryByText(/insufficient balance/i)).not.toBeInTheDocument();
    });

    expect(screen.getByRole('button', { name: /swap usdc to btc/i })).toBeEnabled();
  });
});
