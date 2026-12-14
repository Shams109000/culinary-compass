import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Compass, User, Lock, Mail, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import OtpVerificationStep from '../components/auth/OtpVerificationStep';

const RegisterPage = () => {
  const { register, verifySignupOtp, resendSignupOtp } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState('form'); // 'form' | 'otp'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pendingEmail, setPendingEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [cooldownSeconds, setCooldownSeconds] = useState(60);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');

    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      const msg = 'Please fill in all required fields.';
      setError(msg);
      showToast(msg, 'warning');
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailPattern.test(email.trim())) {
      const msg = 'Please enter a valid email address.';
      setError(msg);
      showToast(msg, 'error');
      return;
    }

    if (password.length < 6) {
      const msg = 'Password must be at least 6 characters long.';
      setError(msg);
      showToast(msg, 'error');
      return;
    }

    if (password !== confirmPassword) {
      const msg = 'Passwords do not match.';
      setError(msg);
      showToast(msg, 'error');
      return;
    }

    try {
      setLoading(true);
      const data = await register(name.trim(), email.trim(), password, confirmPassword);
      const targetEmail = data.email || email.trim().toLowerCase();
      setPendingEmail(targetEmail);
      setCooldownSeconds(data.cooldownSeconds || 60);
      setError('');
      setStep('otp');
      showToast(data.message || 'Verification code sent to your email.', 'info');
    } catch (err) {
      const backendMsg = err.response?.data?.message || '';
      let msg = 'Unable to create your account. Please try again.';

      if (!err.response) {
        msg = 'Unable to connect to the server. Please try again.';
      } else if (
        err.response?.status === 409 ||
        backendMsg.toLowerCase().includes('already exists')
      ) {
        msg = 'An account with this email already exists.';
      } else if (backendMsg) {
        msg = backendMsg;
      }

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
      await verifySignupOtp(pendingEmail, otp);
      showToast('Account created successfully!', 'success');
      navigate('/my-kitchen', { replace: true });
    } catch (err) {
      const msg = !err.response
        ? 'Unable to connect to the server. Please try again.'
        : err.response?.data?.message || 'Verification failed. Please check your code.';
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
      const data = await resendSignupOtp(pendingEmail);
      showToast(data.message || 'A new verification code has been sent.', 'info');
      return { ok: true, cooldownSeconds: data.cooldownSeconds || 60 };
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

  const handleBackToForm = () => {
    setError('');
    setStep('form');
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="max-w-md w-full space-y-6 sm:space-y-8 bg-white p-5 sm:p-8 lg:p-10 rounded-3xl border border-slate-200/90 shadow-soft-lg">
        {step === 'otp' ? (
          <OtpVerificationStep
            email={pendingEmail}
            heading="Verify Your Email"
            message="We have sent a 6-digit verification code to your email."
            submitLabel="Verify Email"
            backLabel="Back to signup"
            initialCooldown={cooldownSeconds}
            loading={loading}
            resending={resending}
            error={error}
            onVerify={handleVerifyOtp}
            onResend={handleResendOtp}
            onBack={handleBackToForm}
          />
        ) : (
          <>
            {/* Header */}
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-culinary-50 text-culinary-600 flex items-center justify-center mx-auto shadow-sm">
                <Compass className="w-6 h-6" />
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-navy-900 tracking-tight">
                Create Your Account
              </h2>
              <p className="text-xs text-slate-500">
                Join Culinary Compass to master your digital pantry and discover what to cook.
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                {error}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Full Name
                </label>
                <div className="relative flex items-center">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Chef Shams"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-culinary-500/20 focus:border-culinary-500 transition"
                  />
                </div>
              </div>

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

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Password
                </label>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-culinary-500/20 focus:border-culinary-500 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-culinary-500/20 transition"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Confirm Password
                </label>
                <div className="relative flex items-center">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm password"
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
                <span>{loading ? 'Sending Verification Code...' : 'Sign Up'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            {/* Bottom signin link */}
            <div className="text-center text-xs text-slate-500">
              Already have an account?{' '}
              <Link to="/login" className="font-bold text-culinary-600 hover:text-culinary-700 hover:underline">
                Sign in
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default RegisterPage;
