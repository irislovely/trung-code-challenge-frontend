import TokenItem from './TokenItem';

const TokenList = ({ tokens, onSelectToken }) => {
  if (tokens.length === 0) {
    return <div className="token-empty-state">No tokens found</div>;
  }

  return (
    <div className="token-list">
      {tokens.map(token => (
        <TokenItem
          key={token.symbol}
          token={token}
          onClick={() => onSelectToken(token)}
        />
      ))}
    </div>
  );
};

export default TokenList;
