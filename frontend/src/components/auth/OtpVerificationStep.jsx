import React, { useState, useRef, useEffect } from 'react';
import { ShieldCheck, ArrowRight, ArrowLeft, RefreshCw, Mail } from 'lucide-react';

const OTP_LENGTH = 6;

const OtpVerificationStep = ({
  email,
  heading = 'Verify Your Email',
  message = 'We have sent a 6-digit verification code to your email.',
  submitLabel = 'Verify Email',
  backLabel = 'Back to signup',
  initialCooldown = 60,
  loading = false,
  resending = false,
  error = '',
  onVerify,
  onResend,
  onBack,
}) => {
  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(''));
  const [cooldown, setCooldown] = useState(initialCooldown);
  const inputRefs = useRef([]);

  useEffect(() => {
    setCooldown(initialCooldown);
  }, [initialCooldown, email]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const otpValue = digits.join('');

  const handleDigitChange = (index, rawValue) => {
    const cleaned = rawValue.replace(/\D/g, '');
    if (!cleaned) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }

    // Handle multi-character input / mobile OTP autofill cleanly
    if (cleaned.length > 1) {
      const next = Array(OTP_LENGTH).fill('');
      cleaned
        .slice(0, OTP_LENGTH)
        .split('')
        .forEach((char, i) => {
          next[i] = char;
        });
      setDigits(next);
      const focusIdx = Math.min(cleaned.length, OTP_LENGTH - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);

    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        const next = [...digits];
        next[index] = '';
        setDigits(next);
      } else if (index > 0) {
        const next = [...digits];
        next[index - 1] = '';
        setDigits(next);
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;
    const next = Array(OTP_LENGTH).fill('');
    pasted.split('').forEach((char, i) => {
      next[i] = char;
    });
    setDigits(next);
    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (loading || resending) return;
    onVerify(otpValue);
  };

  const handleResendClick = async () => {
    if (cooldown > 0 || resending || loading) return;
    const result = await onResend();
    if (result?.ok) {
      setDigits(Array(OTP_LENGTH).fill(''));
      setCooldown(result.cooldownSeconds || 60);
      inputRefs.current[0]?.focus();
    } else if (result?.retryAfterSeconds) {
      setCooldown(result.retryAfterSeconds);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-culinary-50 text-culinary-600 flex items-center justify-center mx-auto shadow-sm">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h2 className="text-xl sm:text-2xl font-extrabold text-navy-900 tracking-tight">
          {heading}
        </h2>
        <p className="text-xs text-slate-500 leading-relaxed">{message}</p>
        {email && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-semibold text-navy-900 max-w-full truncate">
            <Mail className="w-3.5 h-3.5 text-culinary-600 shrink-0" />
            <span className="truncate">{email}</span>
          </div>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider text-center mb-3">
            Enter 6-Digit Verification Code
          </label>
          <div
            className="flex items-center justify-center gap-1.5 sm:gap-2.5"
            onPaste={handlePaste}
          >
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={index === 0 ? 'one-time-code' : 'off'}
                maxLength={6}
                aria-label={`Verification digit ${index + 1}`}
                value={digit}
                onChange={(e) => handleDigitChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                disabled={loading}
                className="w-9 h-11 sm:w-11 sm:h-12 text-center text-lg sm:text-xl font-extrabold text-navy-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:ring-2 focus:ring-culinary-500/25 focus:border-culinary-500 transition disabled:opacity-60"
              />
            ))}
          </div>
          <p className="text-[11px] text-slate-400 text-center mt-2.5">
            This code expires in 5 minutes.
          </p>
        </div>

        <button
          type="submit"
          disabled={loading || otpValue.length !== OTP_LENGTH}
          className="w-full min-h-[44px] py-3 px-4 rounded-xl bg-culinary-600 hover:bg-culinary-700 text-white font-bold text-sm shadow-soft transition active:scale-98 flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <span>{loading ? 'Verifying...' : submitLabel}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <button
          type="button"
          onClick={handleResendClick}
          disabled={cooldown > 0 || resending || loading}
          className="inline-flex items-center gap-1.5 font-bold text-culinary-600 hover:text-culinary-700 disabled:text-slate-400 disabled:cursor-not-allowed transition"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
          <span>
            {resending
              ? 'Sending code...'
              : cooldown > 0
              ? `Resend OTP in ${cooldown}s`
              : 'Resend OTP'}
          </span>
        </button>

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            disabled={loading || resending}
            className="inline-flex items-center gap-1 font-semibold text-slate-500 hover:text-navy-900 transition disabled:opacity-50"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{backLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default OtpVerificationStep;
