import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, Mail, Lock, ArrowRight, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import OtpVerificationStep from '../components/auth/OtpVerificationStep';

const ForgotPasswordPage = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState('email'); // 'email' | 'otp' | 'reset'
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(60);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      const msg = 'Please enter your registered email address.';
      setError(msg);
      showToast(msg, 'warning');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      const msg = 'Please enter a valid email address.';
      setError(msg);
      showToast(msg, 'error');
      return;
    }

    try {
      setLoading(true);
      const res = await api.post('/auth/forgot-password', { email: trimmedEmail });
      setEmail(trimmedEmail);
      setCooldownSeconds(res.data?.cooldownSeconds || 60);
      setError('');
      setStep('otp');
      showToast(
        res.data?.message || 'If an account exists with this email, a verification code has been sent.',
        'info'
      );
    } catch (err) {
      const msg = !err.response
        ? 'Unable to connect to the server. Please try again.'
        : err.response?.data?.message || 'Unable to process your request right now.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (otp) => {
    if (loading) return;
    setError('');

    if (!/^\d{6}$/.test(String(otp || '').trim())) {
      const msg = 'Please enter the 6-digit verification code.';
      setError(msg);
      showToast(msg, 'warning');
      return;
    }

    try {
      setLoading(true);
      const res = await api.post('/auth/verify-forgot-password-otp', {
        email,
        otp: String(otp).trim(),
      });
      setResetToken(res.data.resetToken);
      setError('');
      setStep('reset');
      showToast('Email verified. Please choose a new password.', 'success');
    } catch (err) {
      const msg = !err.response
        ? 'Unable to connect to the server. Please try again.'
        : err.response?.data?.message || 'Invalid or expired verification code.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resending) return { ok: false };
    setError('');

    try {
      setResending(true);
      const res = await api.post('/auth/resend-forgot-password-otp', { email });
      showToast(
        res.data?.message || 'If an account exists with this email, a new verification code has been sent.',
        'info'
      );
      return { ok: true, cooldownSeconds: res.data?.cooldownSeconds || 60 };
    } catch (err) {
      const msg = !err.response
        ? 'Unable to connect to the server. Please try again.'
        : err.response?.data?.message || 'Unable to resend verification code.';
      setError(msg);
      showToast(msg, 'error');
      return { ok: false, retryAfterSeconds: err.response?.data?.retryAfterSeconds };
    } finally {
      setResending(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');

    if (!newPassword || !confirmPassword) {
      const msg = 'Please fill in all required fields.';
      setError(msg);
      showToast(msg, 'warning');
      return;
    }

    if (newPassword.length < 6) {
      const msg = 'Password must be at least 6 characters long.';
      setError(msg);
      showToast(msg, 'error');
      return;
    }

    if (newPassword !== confirmPassword) {
      const msg = 'Passwords do not match.';
      setError(msg);
      showToast(msg, 'error');
      return;
    }

    try {
      setLoading(true);
      const res = await api.post('/auth/reset-password', {
        email,
        resetToken,
        newPassword,
        confirmPassword,
      });
      showToast(
        res.data?.message || 'Password reset successfully! Please sign in with your new password.',
        'success'
      );
      navigate('/login', { replace: true });
    } catch (err) {
      const msg = !err.response
        ? 'Unable to connect to the server. Please try again.'
        : err.response?.data?.message || 'Unable to reset your password. Please try again.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="max-w-md w-full space-y-6 sm:space-y-8 bg-white p-5 sm:p-8 lg:p-10 rounded-3xl border border-slate-200/90 shadow-soft-lg">
        {step === 'otp' && (
          <OtpVerificationStep
            email={email}
            heading="Verify Your Email"
            message="If an account exists with this email, a 6-digit verification code has been sent."
            submitLabel="Verify Code"
            backLabel="Change email"
            initialCooldown={cooldownSeconds}
            loading={loading}
            resending={resending}
            error={error}
            onVerify={handleVerifyOtp}
            onResend={handleResendOtp}
            onBack={() => {
              setError('');
              setStep('email');
            }}
          />
        )}

        {step === 'email' && (
          <>
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-culinary-50 text-culinary-600 flex items-center justify-center mx-auto shadow-sm">
                <KeyRound className="w-6 h-6" />
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-navy-900 tracking-tight">
                Forgot Password?
              </h2>
              <p className="text-xs text-slate-500">
                Enter your registered email address and we will send you a 6-digit verification code.
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleRequestOtp} noValidate className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Email Address
                </label>
                <div className="relative flex items-center">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="chef@example.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-culinary-500/20 focus:border-culinary-500 transition"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[44px] py-3 px-4 rounded-xl bg-culinary-600 hover:bg-culinary-700 text-white font-bold text-sm shadow-soft transition active:scale-98 flex items-center justify-center gap-2 mt-2 disabled:opacity-60"
              >
                <span>{loading ? 'Sending Code...' : 'Send Verification Code'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="text-center text-xs text-slate-500">
              Remembered your password?{' '}
              <Link to="/login" className="font-bold text-culinary-600 hover:text-culinary-700 hover:underline">
                Back to Sign In
              </Link>
            </div>
          </>
        )}

        {step === 'reset' && (
          <>
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-culinary-50 text-culinary-600 flex items-center justify-center mx-auto shadow-sm">
                <Lock className="w-6 h-6" />
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-navy-900 tracking-tight">
                Reset Your Password
              </h2>
              <p className="text-xs text-slate-500">
                Create a strong new password for your Culinary Compass account.
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleResetPassword} noValidate className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  New Password
                </label>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-culinary-500/20 focus:border-culinary-500 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-culinary-500/20 transition"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-culinary-500/20 focus:border-culinary-500 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute right-2.5 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-culinary-500/20 transition"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[44px] py-3 px-4 rounded-xl bg-culinary-600 hover:bg-culinary-700 text-white font-bold text-sm shadow-soft transition active:scale-98 flex items-center justify-center gap-2 mt-2 disabled:opacity-60"
              >
                <span>{loading ? 'Updating Password...' : 'Reset Password'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="text-center">
              <Link
                to="/login"
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-navy-900 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sign In</span>
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
