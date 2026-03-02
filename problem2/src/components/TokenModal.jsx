import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useToken } from '../contexts/TokenContext';
import TokenList from './TokenList';

const TokenModal = ({ isOpen, onClose, onSelectToken, excludedSymbol = null }) => {
  const { searchTokens } = useToken();
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredTokens, setFilteredTokens] = useState([]);
  const titleId = useId();
  const modalRef = useRef(null);
  const previousFocusRef = useRef(null);

  const getVisibleTokens = useCallback(
    (query) => searchTokens(query).filter((token) => token.symbol !== excludedSymbol),
    [searchTokens, excludedSymbol]
  );

  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setFilteredTokens(getVisibleTokens(''));
    }
  }, [isOpen, getVisibleTokens]);

  useEffect(() => {
    setFilteredTokens(getVisibleTokens(searchQuery));
  }, [searchQuery, getVisibleTokens]);

  useEffect(() => {
    if (!isOpen) return;

    previousFocusRef.current = document.activeElement;

    const getFocusable = () => {
      if (!modalRef.current) return [];
      return Array.from(
        modalRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )
      ).filter(el => !el.hasAttribute('disabled') && !el.getAttribute('aria-hidden'));
    };

    const preferred = modalRef.current?.querySelector('.search-input');
    if (preferred && typeof preferred.focus === 'function') {
      preferred.focus();
    } else {
      const focusables = getFocusable();
      if (focusables.length > 0) {
        focusables[0].focus();
      }
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
      if (e.key === 'Tab') {
        const items = getFocusable();
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocusRef.current && previousFocusRef.current.focus) {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const handleTokenSelect = (token) => {
    onSelectToken(token);
    setSearchQuery('');
  };

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div 
      className="modal-overlay active"
      onClick={handleOverlayClick}
    >
      <div
        className="modal-content"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={modalRef}
      >
        <div className="modal-header">
          <h3 id={titleId}>Select Token</h3>
          <button className="close-btn" onClick={onClose}>
            ×
          </button>
        </div>
        
        <div className="search-container">
          <input
            type="text"
            className="search-input"
            placeholder="Search tokens..."
            value={searchQuery}
            onChange={handleSearchChange}
            autoFocus
          />
        </div>
        
        <TokenList
          tokens={filteredTokens}
          onSelectToken={handleTokenSelect}
        />
      </div>
    </div>
  );
};

export default TokenModal;
