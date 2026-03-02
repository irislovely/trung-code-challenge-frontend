import { useEffect, useState } from 'react';
import { useToken } from '../contexts/TokenContext';

const TokenSelector = ({ token, onClick }) => {
  const { getTokenIcon } = useToken();
  const [iconUrl, setIconUrl] = useState(null);

  useEffect(() => {
    const symbol = token?.symbol;
    let active = true;

    if (!symbol) {
      setIconUrl(null);
      return () => {
        active = false;
      };
    }

    getTokenIcon(symbol).then((nextIconUrl) => {
      if (active) {
        setIconUrl(nextIconUrl);
      }
    });

    return () => {
      active = false;
    };
  }, [token?.symbol, getTokenIcon]);

  return (
    <button 
      type="button"
      className={`token-selector ${token ? 'active' : ''}`}
      onClick={onClick}
      aria-haspopup="dialog"
    >
      {token && iconUrl && (
        <img 
          className="token-icon visible" 
          src={iconUrl} 
          alt={token.symbol}
        />
      )}
      <span className="token-symbol">
        {token ? token.symbol : 'Select Token'}
      </span>
      <svg className="dropdown-icon" width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
        <path 
          fillRule="evenodd" 
          d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" 
          clipRule="evenodd"
        />
      </svg>
    </button>
  );
};

export default TokenSelector;
