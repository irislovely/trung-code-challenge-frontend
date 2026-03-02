import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const TokenContext = createContext();
export const PRICE_FETCH_TIMEOUT_MS = 5000;

export const useToken = () => {
  const context = useContext(TokenContext);
  if (!context) {
    throw new Error('useToken must be used within a TokenProvider');
  }
  return context;
};

export const TokenProvider = ({ children }) => {
  const [tokens, setTokens] = useState(new Map());
  const [prices, setPrices] = useState(new Map());
  const [balances, setBalances] = useState(new Map());
  const iconCacheRef = useRef(new Map());
  const [initialized, setInitialized] = useState(false);
  const [loading, setLoading] = useState(true);

  const fallbackIcon = `data:image/svg+xml;base64,${btoa(`
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="12" cy="12" r="10" fill="#e2e8f0" stroke="#cbd5e1" stroke-width="2"/>
      <circle cx="12" cy="12" r="4" fill="#64748b"/>
    </svg>
  `)}`;

  const getTokenName = useCallback((symbol) => {
    const nameMap = {
      'ETH': 'Ethereum',
      'BTC': 'Bitcoin',
      'USDC': 'USD Coin',
      'USDT': 'Tether',
      'BNB': 'Binance Coin',
      'ADA': 'Cardano',
      'DOT': 'Polkadot',
      'LINK': 'Chainlink',
      'UNI': 'Uniswap',
      'AAVE': 'Aave',
      'SWTH': 'Switcheo',
      'ATOM': 'Cosmos',
      'OSMO': 'Osmosis',
      'JUNO': 'Juno',
      'LUNA': 'Terra Luna',
      'AVAX': 'Avalanche',
      'MATIC': 'Polygon',
      'FTM': 'Fantom',
      'NEAR': 'Near Protocol',
      'SOL': 'Solana'
    };
    return nameMap[symbol] || symbol;
  }, []);

  const generateInitialBalance = useCallback((symbol) => {
    let hash = 0;
    for (let i = 0; i < symbol.length; i++) {
      const char = symbol.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    const seed = Math.abs(hash);
    return 50 + (seed % 950) + (seed % 100) / 100;
  }, []);

  const initializeFallbackData = useCallback(() => {
    const fallbackTokens = [
      { symbol: 'ETH', name: 'Ethereum', price: 2000, balance: 10.5 },
      { symbol: 'BTC', name: 'Bitcoin', price: 45000, balance: 0.25 },
      { symbol: 'USDC', name: 'USD Coin', price: 1, balance: 1000 },
      { symbol: 'USDT', name: 'Tether', price: 1, balance: 500 },
      { symbol: 'BNB', name: 'Binance Coin', price: 300, balance: 15 },
      { symbol: 'ADA', name: 'Cardano', price: 0.5, balance: 2000 },
      { symbol: 'DOT', name: 'Polkadot', price: 7, balance: 100 },
      { symbol: 'LINK', name: 'Chainlink', price: 15, balance: 50 },
      { symbol: 'UNI', name: 'Uniswap', price: 6, balance: 75 },
      { symbol: 'AAVE', name: 'Aave', price: 100, balance: 5 }
    ];

    const newTokens = new Map();
    const newPrices = new Map();
    const newBalances = new Map();

    fallbackTokens.forEach(token => {
      newTokens.set(token.symbol, {
        symbol: token.symbol,
        name: token.name,
        decimals: 18,
        price: token.price
      });
      newPrices.set(token.symbol, token.price);
      newBalances.set(token.symbol, token.balance);
    });

    setTokens(newTokens);
    setPrices(newPrices);
    setBalances(newBalances);
  }, []);

  const fetchWithTimeout = useCallback(async (url, options = {}, timeoutMs = PRICE_FETCH_TIMEOUT_MS) => {
    const controller = new AbortController();
    let timeoutId;

    const timeoutPromise = new Promise((_, reject) => {
      timeoutId = setTimeout(() => {
        controller.abort();
        reject(new Error(`Request timed out after ${timeoutMs}ms`));
      }, timeoutMs);
    });

    try {
      return await Promise.race([
        fetch(url, { ...options, signal: controller.signal }),
        timeoutPromise
      ]);
    } finally {
      clearTimeout(timeoutId);
    }
  }, []);

  const fetchPrices = useCallback(async () => {
    try {
      const response = await fetchWithTimeout('https://interview.switcheo.com/prices.json');
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const priceData = await response.json();
      const newTokens = new Map();
      const newPrices = new Map();
      const newBalances = new Map();
      
      priceData.forEach(item => {
        const symbol = item.currency;
        const price = parseFloat(item.price);
        
        if (symbol && !isNaN(price) && price > 0) {
          newPrices.set(symbol, price);
          
          if (!newTokens.has(symbol)) {
            newTokens.set(symbol, {
              symbol: symbol,
              name: getTokenName(symbol),
              decimals: 18,
              price: price
            });
          }
          
          if (!newBalances.has(symbol)) {
            newBalances.set(symbol, generateInitialBalance(symbol));
          }
        }
      });

      setTokens(newTokens);
      setPrices(newPrices);
      setBalances(newBalances);
    } catch (error) {
      console.warn('Failed to fetch prices, using fallback data:', error);
      initializeFallbackData();
    }
  }, [fetchWithTimeout, getTokenName, generateInitialBalance, initializeFallbackData]);

  const initialize = useCallback(async () => {
    if (initialized) return;
    
    setLoading(true);
    try {
      await fetchPrices();
      setInitialized(true);
    } catch (error) {
      console.error('Failed to initialize:', error);
      initializeFallbackData();
      setInitialized(true);
    } finally {
      setLoading(false);
    }
  }, [initialized, fetchPrices, initializeFallbackData]);

  const getTokenIcon = useCallback(async (symbol) => {
    const cached = iconCacheRef.current.get(symbol);
    if (cached) {
      return cached;
    }

    try {
      const iconUrl = `https://raw.githubusercontent.com/Switcheo/token-icons/main/tokens/${symbol}.svg`;
      const response = await fetch(iconUrl);
      
      if (response.ok) {
        iconCacheRef.current.set(symbol, iconUrl);
        return iconUrl;
      }
    } catch (error) {
      console.warn(`Failed to load icon for ${symbol}:`, error);
    }

    iconCacheRef.current.set(symbol, fallbackIcon);
    return fallbackIcon;
  }, [fallbackIcon]);

  const getTokens = useCallback(() => {
    return Array.from(tokens.values())
      .filter(token => (prices.get(token.symbol) || 0) > 0)
      .sort((a, b) => {
        const priceA = prices.get(a.symbol) || 0;
        const priceB = prices.get(b.symbol) || 0;
        
        if (priceA !== priceB) {
          return priceB - priceA;
        }
        
        return a.symbol.localeCompare(b.symbol);
      });
  }, [tokens, prices]);

  const getToken = useCallback((symbol) => {
    return tokens.get(symbol);
  }, [tokens]);

  const getPrice = useCallback((symbol) => {
    return prices.get(symbol) || 0;
  }, [prices]);

  const getBalance = useCallback((symbol) => {
    if (balances.has(symbol)) {
      return balances.get(symbol);
    }
    
    return generateInitialBalance(symbol);
  }, [balances, generateInitialBalance]);

  const calculateExchangeRate = useCallback((fromSymbol, toSymbol) => {
    const fromPrice = getPrice(fromSymbol);
    const toPrice = getPrice(toSymbol);
    
    if (!fromPrice || !toPrice) {
      return 0;
    }
    
    return fromPrice / toPrice;
  }, [getPrice]);

  const executeSwap = useCallback((fromSymbol, toSymbol, fromAmount) => {
    const fromAmountNum = parseFloat(fromAmount);
    if (!Number.isFinite(fromAmountNum) || fromAmountNum <= 0) {
      throw new Error('Invalid swap amount');
    }
    if (fromSymbol === toSymbol) {
      throw new Error('Source and destination tokens must be different');
    }

    const exchangeRate = calculateExchangeRate(fromSymbol, toSymbol);
    if (!Number.isFinite(exchangeRate) || exchangeRate <= 0) {
      throw new Error('Unable to calculate exchange rate');
    }

    const toAmountNum = fromAmountNum * exchangeRate;
    
    const currentFromBalance = getBalance(fromSymbol);
    const currentToBalance = getBalance(toSymbol);
    
    if (fromAmountNum > currentFromBalance) {
      throw new Error('Insufficient balance');
    }
    
    const newFromBalance = currentFromBalance - fromAmountNum;
    const newToBalance = currentToBalance + toAmountNum;
    
    setBalances(prev => {
      const updated = new Map(prev);
      updated.set(fromSymbol, newFromBalance);
      updated.set(toSymbol, newToBalance);
      return updated;
    });
    
    return {
      fromSymbol,
      toSymbol,
      fromAmount: fromAmountNum,
      toAmount: toAmountNum,
      newFromBalance,
      newToBalance
    };
  }, [calculateExchangeRate, getBalance]);

  const formatPrice = useCallback((price) => {
    if (price >= 1000) {
      return price.toLocaleString('en-US', { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: 2 
      });
    } else if (price >= 1) {
      return price.toFixed(4);
    } else {
      return price.toFixed(8);
    }
  }, []);

  const formatAmount = useCallback((amount, options = {}) => {
    if (amount === null || amount === undefined || amount === '') return '0';
    
    const num = Number(amount);
    if (!Number.isFinite(num) || num === 0) return '0';

    let maxDecimals = 8;
    let useGrouping = true;
    if (typeof options === 'number') {
      maxDecimals = options;
    } else if (options) {
      maxDecimals = options.maxDecimals ?? 8;
      useGrouping = options.useGrouping ?? true;
    }
    
    if (Math.abs(num) >= 1) {
      return num.toLocaleString('en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: Math.min(maxDecimals, 6),
        useGrouping
      });
    } else {
      return num.toFixed(Math.min(maxDecimals, 8));
    }
  }, []);

  const searchTokens = useCallback((query) => {
    if (!query) return getTokens();
    
    const lowerQuery = query.toLowerCase();
    return getTokens().filter(token => 
      token.symbol.toLowerCase().includes(lowerQuery) || 
      token.name.toLowerCase().includes(lowerQuery)
    );
  }, [getTokens]);

  const validateAmount = useCallback((amount, maxDecimals = 8) => {
    if (!amount || amount === '') return { valid: true, error: '' };
    
    const validFormat = /^\s*\d+(\.\d*)?\s*$/;
    if (!validFormat.test(amount)) {
      return { valid: false, error: 'Invalid characters in amount' };
    }
    
    const cleanAmount = amount.trim();
    const num = parseFloat(cleanAmount);
    
    if (isNaN(num)) {
      return { valid: false, error: 'Invalid amount' };
    }
    
    if (num <= 0) {
      return { valid: false, error: 'Amount must be greater than 0' };
    }
    
    if (num > 1e15) {
      return { valid: false, error: 'Amount too large' };
    }
    
    const decimalPlaces = (cleanAmount.split('.')[1] || '').length;
    if (decimalPlaces > maxDecimals) {
      return { valid: false, error: `Maximum ${maxDecimals} decimal places` };
    }
    
    return { valid: true, error: '' };
  }, []);

  useEffect(() => {
    initialize();
  }, [initialize]);

  const value = {
    tokens,
    prices,
    balances,
    loading,
    initialized,
    getTokens,
    getToken,
    getPrice,
    getBalance,
    getTokenIcon,
    calculateExchangeRate,
    executeSwap,
    formatPrice,
    formatAmount,
    searchTokens,
    validateAmount
  };

  return (
    <TokenContext.Provider value={value}>
      {children}
    </TokenContext.Provider>
  );
};
