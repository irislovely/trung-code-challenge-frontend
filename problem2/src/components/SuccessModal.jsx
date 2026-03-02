import { useToken } from '../contexts/TokenContext';

const SuccessModal = ({ isOpen, onClose, swapResult }) => {
  const { formatAmount } = useToken();

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!isOpen || !swapResult) return null;

  const message = `Successfully swapped ${formatAmount(swapResult.fromAmount)} ${swapResult.fromSymbol} for ${formatAmount(swapResult.toAmount)} ${swapResult.toSymbol}`;

  return (
    <div 
      className="modal-overlay active"
      onClick={handleOverlayClick}
      onKeyDown={handleKeyDown}
    >
      <div className="modal-content success-content">
        <div className="success-icon">✓</div>
        <h3>Swap Successful!</h3>
        <p>{message}</p>
        <button className="success-btn" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
};

export default SuccessModal;