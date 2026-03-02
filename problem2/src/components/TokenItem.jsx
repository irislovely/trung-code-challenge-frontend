import { useEffect, useState } from 'react';
import { useToken } from '../contexts/TokenContext';

const TokenItem = ({ token, onClick }) => {
  const { getTokenIcon, getPrice, formatPrice } = useToken();
  const [iconUrl, setIconUrl] = useState(null);

  useEffect(() => {
    const symbol = token.symbol;
    let active = true;

    getTokenIcon(symbol).then((nextIconUrl) => {
      if (active) {
        setIconUrl(nextIconUrl);
      }
    });

    return () => {
      active = false;
    };
  }, [token.symbol, getTokenIcon]);

  const price = getPrice(token.symbol);

  return (
    <button type="button" className="token-item" onClick={onClick}>
      {iconUrl && (
        <img 
          className="token-item-icon" 
          src={iconUrl} 
          alt={token.symbol}
          loading="lazy"
        />
      )}
      <div className="token-item-info">
        <div className="token-item-symbol">{token.symbol}</div>
        <div className="token-item-name">{token.name}</div>
      </div>
      <div className="token-item-price">
        ${formatPrice(price)}
      </div>
    </button>
  );
};

export default TokenItem;
