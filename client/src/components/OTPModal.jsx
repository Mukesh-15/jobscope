import { useState, useRef, useEffect } from 'react';
import './OTPModal.css';

const OTPModal = ({ email, onVerify, onResend, onClose, loading }) => {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [resendTimer, setResendTimer] = useState(60);
  const inputRefs = useRef([]);

  // Focus first input on mount
  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  // Countdown timer for resend
  useEffect(() => {
    if (resendTimer === 0) return;
    const timer = setTimeout(() => setResendTimer((t) => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendTimer]);

  const handleChange = (index, value) => {
    if (!/^\d?$/.test(value)) return;
    setError('');
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    // Auto-advance to next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    const newOtp = ['', '', '', '', '', ''];
    pasted.split('').forEach((char, i) => { newOtp[i] = char; });
    setOtp(newOtp);
    const lastFilled = Math.min(pasted.length, 5);
    inputRefs.current[lastFilled]?.focus();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length !== 6) {
      setError('Please enter all 6 digits.');
      return;
    }
    onVerify(code);
  };

  const handleResend = () => {
    if (resendTimer > 0) return;
    setOtp(['', '', '', '', '', '']);
    setError('');
    setResendTimer(60);
    onResend();
    inputRefs.current[0]?.focus();
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal otp-modal animate-slide-up">
        {/* Header */}
        <div className="otp-header">
          <div className="otp-icon">🔐</div>
          <h2>Verify Your Email</h2>
          <p>
            We sent a 6-digit code to<br />
            <strong>{email}</strong>
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          {/* OTP inputs */}
          <div className="otp-inputs" onPaste={handlePaste}>
            {otp.map((digit, index) => (
              <input
                key={index}
                ref={(el) => (inputRefs.current[index] = el)}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                className={`otp-input ${error ? 'error' : ''} ${digit ? 'filled' : ''}`}
                id={`otp-input-${index}`}
                aria-label={`OTP digit ${index + 1}`}
                disabled={loading}
              />
            ))}
          </div>

          {error && <p className="otp-error">{error}</p>}

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={loading || otp.join('').length !== 6}
            id="verify-otp-btn"
          >
            {loading ? <><span className="spinner" /> Verifying...</> : 'Verify & Continue →'}
          </button>
        </form>

        {/* Resend */}
        <div className="otp-resend">
          {resendTimer > 0 ? (
            <p>Resend OTP in <strong>{resendTimer}s</strong></p>
          ) : (
            <button className="btn btn-ghost btn-sm" onClick={handleResend} id="resend-otp-btn">
              Resend OTP
            </button>
          )}
        </div>

        <button className="otp-close" onClick={onClose} aria-label="Close">✕</button>
      </div>
    </div>
  );
};

export default OTPModal;
