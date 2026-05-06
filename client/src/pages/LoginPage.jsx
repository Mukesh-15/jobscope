import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../api/axiosConfig';
import { useAuth } from '../context/AuthContext';
import OTPModal from '../components/OTPModal';
import './AuthPage.css';

const LoginPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showOTP, setShowOTP] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);

  const validate = () => {
    const errs = {};
    if (!form.email) errs.email = 'Email is required.';
    else if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Invalid email address.';
    if (!form.password) errs.password = 'Password is required.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      await api.post('/auth/login', form);
      toast.success('OTP sent to your email!');
      setShowOTP(true);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (otp) => {
    setOtpLoading(true);
    try {
      const res = await api.post('/auth/verify-otp', { email: form.email, otp });
      login(res.data.user, res.data.token);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid OTP.');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleResendOTP = async () => {
    try {
      await api.post('/auth/resend-otp', { email: form.email });
      toast.success('New OTP sent!');
    } catch (err) {
      toast.error('Failed to resend OTP.');
    }
  };

  return (
    <div className="auth-page">
      {/* Background decoration */}
      <div className="auth-bg">
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
      </div>

      <div className="auth-container animate-fade-in">
        {/* Left panel */}
        <div className="auth-left">
          <div className="auth-brand">
            <span className="auth-brand-icon animate-float">🎯</span>
            <h1>Job<span className="text-gradient">Scope</span></h1>
            <p>Your AI-powered career intelligence platform</p>
          </div>
          <div className="auth-features">
            <div className="auth-feature">
              <span>📄</span>
              <div>
                <strong>Smart Resume Analysis</strong>
                <p>Extract skills and experience automatically</p>
              </div>
            </div>
            <div className="auth-feature">
              <span>🤖</span>
              <div>
                <strong>AI Job Matching</strong>
                <p>Get personalized recommendations daily</p>
              </div>
            </div>
            <div className="auth-feature">
              <span>📊</span>
              <div>
                <strong>Market Insights</strong>
                <p>Stay ahead with salary and skill trends</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right panel — login form */}
        <div className="auth-right">
          <div className="auth-card card-glass">
            <h2>Welcome back</h2>
            <p className="auth-subtitle">Sign in to your account</p>

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label className="form-label" htmlFor="login-email">Email address</label>
                <input
                  id="login-email"
                  type="email"
                  className={`form-input ${errors.email ? 'error' : ''}`}
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  autoComplete="email"
                />
                {errors.email && <span className="form-error">{errors.email}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="login-password">Password</label>
                <input
                  id="login-password"
                  type="password"
                  className={`form-input ${errors.password ? 'error' : ''}`}
                  placeholder="Your password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  autoComplete="current-password"
                />
                {errors.password && <span className="form-error">{errors.password}</span>}
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-full btn-lg"
                disabled={loading}
                id="login-submit-btn"
              >
                {loading ? <><span className="spinner" /> Sending OTP...</> : 'Sign In →'}
              </button>
            </form>

            <p className="auth-switch">
              Don't have an account?{' '}
              <Link to="/signup">Create one free →</Link>
            </p>
          </div>
        </div>
      </div>

      {showOTP && (
        <OTPModal
          email={form.email}
          onVerify={handleVerifyOTP}
          onResend={handleResendOTP}
          onClose={() => setShowOTP(false)}
          loading={otpLoading}
        />
      )}
    </div>
  );
};

export default LoginPage;
