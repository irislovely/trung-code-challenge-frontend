import { useCallback, useEffect, useState } from 'react';
import { useToken } from '../contexts/TokenContext';
import SuccessModal from './SuccessModal';
import TokenModal from './TokenModal';
import TokenSelector from './TokenSelector';

const CurrencySwap = () => {
  const {
    loading,
    getBalance,
    calculateExchangeRate,
    executeSwap,
    formatAmount,
    validateAmount
  } = useToken();

  const [fromToken, setFromToken] = useState(null);
  const [toToken, setToToken] = useState(null);
  const [fromAmount, setFromAmount] = useState('');
  const [toAmount, setToAmount] = useState('');
  const [fromBalanceValue, setFromBalanceValue] = useState(null);
  const [error, setError] = useState('');
  const [isSwapping, setIsSwapping] = useState(false);
  const [showTokenModal, setShowTokenModal] = useState(false);
  const [modalTarget, setModalTarget] = useState(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [swapResult, setSwapResult] = useState(null);

  const normalizeAmountInput = useCallback((value) => {
    if (!value) return '';
    return value.replace(/,/g, '');
  }, []);

  const updateToAmount = useCallback((amount) => {
    if (!fromToken || !toToken || !amount) {
      setToAmount('');
      return;
    }
    
    const rate = calculateExchangeRate(fromToken.symbol, toToken.symbol);
    if (rate > 0) {
      const convertedAmount = parseFloat(amount) * rate;
      setToAmount(formatAmount(convertedAmount, { maxDecimals: 8, useGrouping: false }));
    } else {
      setToAmount('');
    }
  }, [fromToken, toToken, calculateExchangeRate, formatAmount]);

  const handleAmountChange = useCallback((value) => {
    setFromAmount(value);
    setError('');
  }, []);

  const handleKeyDown = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) {
      return;
    }

    const allowKeys = new Set([
      'Backspace',
      'Delete',
      'Tab',
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Home',
      'End',
      'Enter',
      'Escape'
    ]);

    if (allowKeys.has(e.key)) {
      return;
    }

    if (!/^\d$/.test(e.key) && e.key !== '.') {
      e.preventDefault();
      return;
    }
    
    if (e.key === '.' && e.target.value.includes('.')) {
      e.preventDefault();
      return;
    }
    
    const decimalIndex = e.target.value.indexOf('.');
    if (decimalIndex !== -1 && e.target.value.length - decimalIndex > 8) {
      e.preventDefault();
      return;
    }
  };

  const openTokenModal = (target) => {
    setModalTarget(target);
    setShowTokenModal(true);
  };

  const closeTokenModal = () => {
    setShowTokenModal(false);
    setModalTarget(null);
  };

  const selectToken = (token) => {
    const selectsDuplicatePair =
      (modalTarget === 'from' && toToken && token.symbol === toToken.symbol) ||
      (modalTarget === 'to' && fromToken && token.symbol === fromToken.symbol);

    if (selectsDuplicatePair) {
      setError('Please select two different tokens');
      return;
    }

    if (modalTarget === 'from') {
      setFromToken(token);
      const balance = getBalance(token.symbol);
      setFromBalanceValue(balance);
    } else {
      setToToken(token);
    }
    closeTokenModal();
  };

  const swapTokens = () => {
    if (!fromToken || !toToken) return;
    
    // Swap tokens
    const tempToken = fromToken;
    setFromToken(toToken);
    setToToken(tempToken);
    
    // Update balance
    const newBalance = getBalance(toToken.symbol);
    setFromBalanceValue(newBalance);
    
    // Swap amounts
    const nextFromAmount = normalizeAmountInput(toAmount);
    setFromAmount(nextFromAmount);
    setToAmount('');
    
    // Clear error and revalidate
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!fromToken || !toToken || !fromAmount) return;
    if (fromToken.symbol === toToken.symbol) {
      setError('Please select two different tokens');
      return;
    }

    const normalizedAmount = normalizeAmountInput(fromAmount);
    const validation = validateAmount(normalizedAmount);
    if (!validation.valid) {
      setError(validation.error);
      return;
    }
    if (fromBalanceValue !== null && parseFloat(normalizedAmount) > fromBalanceValue) {
      setError(`Insufficient balance (Available: ${formatAmount(fromBalanceValue)})`);
      return;
    }
    
    setIsSwapping(true);
    
    try {
      // Simulate network delay
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      const result = executeSwap(fromToken.symbol, toToken.symbol, normalizedAmount);
      
      // Update balance
      setFromBalanceValue(result.newFromBalance);
      
      // Show success and reset form
      setSwapResult(result);
      setShowSuccessModal(true);
      setFromAmount('');
      setToAmount('');
      setError('');
      
    } catch (error) {
      setError(error.message || 'Swap failed. Please try again.');
    } finally {
      setIsSwapping(false);
    }
  };

  const getSubmitButtonState = () => {
    const hasTokens = fromToken && toToken;
    const normalizedAmount = normalizeAmountInput(fromAmount);
    const hasAmount = normalizedAmount && parseFloat(normalizedAmount) > 0;
    const hasError = error !== '';
    const isValidAmount = hasAmount && validateAmount(normalizedAmount).valid;
    
    if (loading) return { disabled: true, text: 'Loading tokens...' };
    if (!hasTokens) return { disabled: true, text: 'Select tokens to swap' };
    if (fromToken.symbol === toToken.symbol) return { disabled: true, text: 'Choose different tokens' };
    if (!hasAmount) return { disabled: true, text: 'Enter amount' };
    if (!isValidAmount || hasError) return { disabled: true, text: 'Fix errors to continue' };
    
    return { 
      disabled: false, 
      text: `Swap ${fromToken.symbol} to ${toToken.symbol}` 
    };
  };

  const buttonState = getSubmitButtonState();

  // Debounced validation and conversion
  useEffect(() => {
    if (!fromToken || !toToken || !fromAmount) {
      setToAmount('');
      setError('');
      return;
    }

    const timer = setTimeout(() => {
      const normalizedAmount = normalizeAmountInput(fromAmount);
      const validation = validateAmount(normalizedAmount);
      if (!validation.valid) {
        setError(validation.error);
        setToAmount('');
        return;
      }

      if (fromBalanceValue !== null) {
        const amountNum = parseFloat(normalizedAmount);
        if (amountNum > fromBalanceValue) {
          setError(`Insufficient balance (Available: ${formatAmount(fromBalanceValue)})`);
          setToAmount('');
          return;
        }
      }

      setError('');
      updateToAmount(normalizedAmount);
    }, 300);

    return () => clearTimeout(timer);
  }, [
    fromAmount,
    fromToken,
    toToken,
    fromBalanceValue,
    validateAmount,
    updateToAmount,
    formatAmount,
    normalizeAmountInput
  ]);

  return (
    <div className="swap-card">
      <div className="swap-header">
        <h2>Swap Tokens</h2>
      </div>

      <form className="swap-form" onSubmit={handleSubmit}>
        {/* From Token Section */}
        <div className="token-section">
          <label className="token-label" htmlFor="from-amount-input">From</label>
          <div className="token-input-container">
            <TokenSelector
              token={fromToken}
              onClick={() => openTokenModal('from')}
            />
            <input
              id="from-amount-input"
              type="text"
              className="amount-input"
              placeholder="0.00"
              value={fromAmount}
              onChange={(e) => handleAmountChange(e.target.value)}
              onKeyDown={handleKeyDown}
              inputMode="decimal"
              disabled={!fromToken}
            />
          </div>
          <div className="token-balance">
            Balance: {fromToken ? formatAmount(fromBalanceValue || 0) : '--'}
          </div>
          <div className="input-error">
            {error}
          </div>
        </div>

        {/* Swap Button */}
        <div className="swap-button-container">
          <button
            type="button"
            className="swap-direction-btn"
            onClick={swapTokens}
            title="Swap tokens"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 0a.5.5 0 01.5.5v5.793l2.146-2.147a.5.5 0 01.708.708l-3 3a.5.5 0 01-.708 0l-3-3a.5.5 0 11.708-.708L7.5 6.293V.5A.5.5 0 018 0z"/>
              <path d="M8 16a.5.5 0 01-.5-.5v-5.793L5.354 11.854a.5.5 0 11-.708-.708l3-3a.5.5 0 01.708 0l3 3a.5.5 0 01-.708.708L8.5 9.707v5.793a.5.5 0 01-.5.5z"/>
            </svg>
          </button>
        </div>

        {/* To Token Section */}
        <div className="token-section">
          <label className="token-label" htmlFor="to-amount-input">To</label>
          <div className="token-input-container">
            <TokenSelector
              token={toToken}
              onClick={() => openTokenModal('to')}
            />
            <input
              id="to-amount-input"
              type="text"
              className="amount-input"
              placeholder="0.00"
              value={toAmount}
              readOnly
            />
          </div>
          <div className="token-balance">
            Balance: {toToken ? formatAmount(getBalance(toToken.symbol)) : '--'}
          </div>
        </div>

        {/* Exchange Rate Info */}
        {fromToken && toToken && (
          <div className="exchange-info">
            <div className="exchange-rate">
              1 {fromToken.symbol} = {formatAmount(calculateExchangeRate(fromToken.symbol, toToken.symbol))} {toToken.symbol}
            </div>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          className={`submit-btn ${isSwapping ? 'loading' : ''}`}
          disabled={buttonState.disabled || isSwapping}
        >
          <span className="submit-text">{isSwapping ? 'Swapping...' : buttonState.text}</span>
          {isSwapping && <div className="loading-spinner"></div>}
        </button>
      </form>

      {/* Token Selection Modal */}
      <TokenModal
        isOpen={showTokenModal}
        onClose={closeTokenModal}
        onSelectToken={selectToken}
        excludedSymbol={modalTarget === 'from' ? toToken?.symbol : fromToken?.symbol}
      />

      {/* Success Modal */}
      <SuccessModal
        isOpen={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        swapResult={swapResult}
      />
    </div>
  );
};

export default CurrencySwap;
