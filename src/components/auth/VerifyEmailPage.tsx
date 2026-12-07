import React, { useEffect, useRef, useState } from 'react';
import { AppRoute, PendingVerification, UserSession } from '../../types/edvoskill';
import { AuthBrandLogo } from './AuthShowcasePanel';

interface VerifyEmailPageProps {
  pending: PendingVerification | null;
  onNavigate: (route: AppRoute) => void;
  onVerified: (session: UserSession, token: string) => void;
}

function maskEmail(email: string): string {
  const parts = email.split('@');
  if (parts.length !== 2) return email;
  const [local, domain] = parts;
  if (local.length <= 1) return `*@${domain}`;
  return `${local[0]}${'*'.repeat(Math.min(5, Math.max(3, local.length - 1)))}@${domain}`;
}

export const VerifyEmailPage: React.FC<VerifyEmailPageProps> = ({
  pending,
  onNavigate,
  onVerified,
}) => {
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [previewCode, setPreviewCode] = useState<string | undefined>(pending?.previewCode);
  const [cooldownSeconds, setCooldownSeconds] = useState(45);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [hasErrorBorder, setHasErrorBorder] = useState(false);
  const [status, setStatus] = useState<{
    kind: 'error' | 'warning' | 'success';
    message: string;
    showRetry?: boolean;
  } | null>(null);
  const [verifiedData, setVerifiedData] = useState<{ session: UserSession; token: string } | null>(null);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const email = pending?.email || '';
  const code = digits.join('');
  const isComplete = code.length === 6;

  useEffect(() => {
    setPreviewCode(pending?.previewCode);
  }, [pending?.previewCode]);

  useEffect(() => {
    if (verifiedData || !email || cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds, verifiedData, email]);

  const handleDigitChange = (idx: number, rawValue: string) => {
    setStatus(null);
    setHasErrorBorder(false);
    const clean = rawValue.replace(/\D/g, '');
    const char = clean ? clean[0] : '';

    setDigits((prev) => {
      const next = [...prev];
      next[idx] = char;
      return next;
    });

    if (char && idx < 5) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      e.preventDefault();
      inputRefs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < 5) {
      e.preventDefault();
      inputRefs.current[idx + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    setStatus(null);
    setHasErrorBorder(false);
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    const nextDigits = Array.from({ length: 6 }, (_, i) => pasted[i] || '');
    setDigits(nextDigits);
    const focusIdx = Math.min(pasted.length, 5);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleAutofillPreview = () => {
    if (!previewCode) return;
    setStatus(null);
    setHasErrorBorder(false);
    const nextDigits = Array.from({ length: 6 }, (_, i) => previewCode[i] || '');
    setDigits(nextDigits);
    inputRefs.current[5]?.focus();
  };

  const submitVerification = async () => {
    if (!isComplete || isSubmitting || !email) return;

    setIsSubmitting(true);
    setStatus(null);
    setHasErrorBorder(false);

    try {
      const response = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        token?: string;
        user?: UserSession;
      };

      if (response.status === 400 || response.status === 401) {
        setHasErrorBorder(true);
        setStatus({
          kind: 'error',
          message: payload.error || 'The verification code is incorrect. Please check it and try again.',
        });
        return;
      }

      if (response.status === 410) {
        setCooldownSeconds(0);
        setStatus({
          kind: 'warning',
          message: payload.error || 'This verification code has expired. Request a new code to continue.',
        });
        return;
      }

      if (!response.ok || !payload.token || !payload.user) {
        setStatus({
          kind: 'error',
          message: "We couldn't verify your email right now. Check your connection and try again.",
          showRetry: true,
        });
        return;
      }

      setVerifiedData({ session: payload.user, token: payload.token });
    } catch {
      setStatus({
        kind: 'error',
        message: "We couldn't verify your email right now. Check your connection and try again.",
        showRetry: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitVerification();
  };

  const handleResend = async () => {
    if (cooldownSeconds > 0 || isResending || !email) return;

    setIsResending(true);
    setStatus(null);
    setHasErrorBorder(false);

    try {
      const response = await fetch('/api/auth/resend-verification', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
        previewVerificationCode?: string;
      };

      if (!response.ok) {
        setStatus({
          kind: 'error',
          message: payload.error || "We couldn't resend the code right now. Check your connection and try again.",
        });
        return;
      }

      if (payload.previewVerificationCode) {
        setPreviewCode(payload.previewVerificationCode);
      }
      setCooldownSeconds(60);
      setStatus({
        kind: 'success',
        message: payload.message || 'A new verification code has been sent to your email.',
      });
    } catch {
      setStatus({
        kind: 'error',
        message: "We couldn't resend the code right now. Check your connection and try again.",
      });
    } finally {
      setIsResending(false);
    }
  };

  const isSuccess = verifiedData !== null;

  return (
    <div className="min-h-screen relative flex flex-col items-center justify-center p-4 sm:p-8 overflow-x-hidden bg-background text-on-background">
      {/* Background Ambient Lighting & Blueprint Grid */}
      <div className="pointer-events-none absolute inset-0 grid-blueprint opacity-60" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-full max-w-2xl h-96 ambient-violet"
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute bottom-0 right-0 w-96 h-96 ambient-cyan" aria-hidden="true" />

      {/* Main Verification Container */}
      <main className="relative z-10 w-full max-w-lg rounded-xl bg-surface border border-outline shadow-2xl p-6 sm:p-10 flex flex-col gap-7">
        {/* Top Brand & Verification Progress */}
        <header className="flex flex-col items-center gap-6">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg cursor-pointer"
          >
            <AuthBrandLogo />
            <span className="font-headline text-headline-sm text-on-surface">EdvoSkill</span>
          </button>

          {/* Progress Indicator: Account Created -> Email Verification -> Access Platform */}
          <nav aria-label="Account setup progress" className="w-full">
            <ol className="grid grid-cols-3 gap-2 items-center">
              <li className="flex flex-col items-center gap-1.5 text-center">
                <span className="w-7 h-7 rounded-full bg-secondary-container border border-secondary/50 text-secondary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    check
                  </span>
                </span>
                <span className="font-label text-label-md text-on-surface-muted">Account Created</span>
              </li>

              <li className="flex flex-col items-center gap-1.5 text-center">
                {isSuccess ? (
                  <span className="w-7 h-7 rounded-full bg-secondary-container border border-secondary/50 text-secondary flex items-center justify-center">
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      check
                    </span>
                  </span>
                ) : (
                  <span className="w-7 h-7 rounded-full bg-primary text-on-primary font-label text-label-md flex items-center justify-center ring-4 ring-primary/20 tabular-nums">
                    2
                  </span>
                )}
                <span
                  className={`font-label text-label-md ${
                    isSuccess ? 'text-on-surface-muted' : 'text-on-surface'
                  }`}
                >
                  Email Verification
                </span>
              </li>

              <li className="flex flex-col items-center gap-1.5 text-center">
                <span
                  className={`w-7 h-7 rounded-full font-label text-label-md flex items-center justify-center tabular-nums ${
                    isSuccess
                      ? 'bg-primary text-on-primary ring-4 ring-primary/20'
                      : 'bg-surface-card border border-outline text-on-surface-muted'
                  }`}
                >
                  3
                </span>
                <span
                  className={`font-label text-label-md ${
                    isSuccess ? 'text-on-surface' : 'text-on-surface-muted'
                  }`}
                >
                  Access Platform
                </span>
              </li>
            </ol>
          </nav>
        </header>

        {isSuccess ? (
          /* Successful Verification View */
          <section className="flex flex-col items-center text-center gap-6 py-4">
            <div className="w-20 h-20 rounded-full bg-secondary-container border-2 border-secondary flex items-center justify-center text-secondary shadow-lg shadow-secondary/20">
              <span className="material-symbols-outlined text-[40px]" aria-hidden="true">
                verified
              </span>
            </div>

            <div className="flex flex-col gap-2.5">
              <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
                Email Verified Successfully!
              </h1>
              <p className="font-body text-body-md text-on-surface-muted text-pretty">
                Your email address has been verified. You&apos;re ready to continue setting up your EdvoSkill account.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onVerified(verifiedData.session, verifiedData.token)}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highlight transition-colors duration-150 shadow-lg shadow-primary/30 cursor-pointer"
            >
              <span className="font-label text-label-lg">Continue to EdvoSkill</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </section>
        ) : (
          /* Active Verification View */
          <section className="flex flex-col items-center text-center gap-6">
            {/* Custom Email Verification Illustration */}
            <div className="relative flex items-center justify-center py-2">
              <svg className="w-28 h-24" viewBox="0 0 120 96" fill="none" aria-hidden="true">
                <circle cx="60" cy="48" r="40" fill="#7047FF" fillOpacity="0.14" />
                <circle cx="20" cy="24" r="3" fill="#19C6D2" />
                <circle cx="102" cy="28" r="2.5" fill="#A78BFA" />
                <rect
                  x="94"
                  y="68"
                  width="6"
                  height="6"
                  rx="1.5"
                  transform="rotate(20 94 68)"
                  fill="#19C6D2"
                  fillOpacity="0.8"
                />
                <rect
                  x="16"
                  y="64"
                  width="5"
                  height="5"
                  rx="1.5"
                  transform="rotate(-15 16 64)"
                  fill="#7047FF"
                />
                <rect x="24" y="30" width="72" height="48" rx="10" fill="#151D35" stroke="#293653" strokeWidth="2" />
                <path
                  d="M26 34L60 56L94 34"
                  stroke="#7047FF"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path d="M26 74L48 54" stroke="#293653" strokeWidth="1.8" strokeLinecap="round" />
                <path d="M94 74L72 54" stroke="#293653" strokeWidth="1.8" strokeLinecap="round" />
                <circle cx="88" cy="30" r="14" fill="#080D1B" stroke="#19C6D2" strokeWidth="2" />
                <path
                  d="M82.5 30L86.2 33.7L93.5 26.3"
                  stroke="#19C6D2"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            {/* Headline & Description */}
            <div className="flex flex-col gap-2.5">
              <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
                Verify Your Email Address
              </h1>
              <p className="font-body text-body-md text-on-surface-muted text-pretty">
                You&apos;re almost there! We&apos;ve sent a verification code to your registered email address. Enter
                the code below to verify your account.
              </p>
            </div>

            {/* Highlighted Masked Email Panel */}
            {email ? (
              <div className="w-full flex flex-col items-center gap-2">
                <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-md bg-surface-card border border-outline">
                  <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                    mail
                  </span>
                  <span className="font-label text-label-lg text-on-surface tabular-nums">
                    {maskEmail(email)}
                  </span>
                </div>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Please check your inbox, including your spam or junk folder.
                </p>
              </div>
            ) : (
              <div className="w-full rounded-md p-4 bg-surface-card border border-outline flex flex-col items-center gap-3">
                <p className="font-body text-body-sm text-on-surface-muted">
                  No pending registration found for this session. Create an account to receive your 6-digit code.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/signup')}
                  className="px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md transition-colors duration-150 cursor-pointer"
                >
                  Go to Sign Up
                </button>
              </div>
            )}

            {/* Preview Code Notice when SMTP is not configured */}
            {email && previewCode && (
              <div className="w-full rounded-md p-3.5 border border-secondary/40 bg-secondary-container/60 text-on-secondary-container flex items-center justify-between gap-3 text-left">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="material-symbols-outlined text-[18px] text-secondary shrink-0" aria-hidden="true">
                    mark_email_read
                  </span>
                  <span className="font-body text-body-sm">
                    Preview code: <span className="font-mono font-semibold tracking-widest">{previewCode}</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleAutofillPreview}
                  className="px-2.5 py-1 rounded-sm bg-secondary text-on-secondary font-label text-label-md hover:opacity-90 transition-opacity cursor-pointer shrink-0"
                >
                  Auto-fill
                </button>
              </div>
            )}

            {/* Verification Status Alert */}
            {status && (
              <div
                role="alert"
                className={`w-full rounded-md p-3.5 border text-left flex items-start gap-3 ${
                  status.kind === 'error'
                    ? 'border-error/50 bg-error/10 text-on-surface'
                    : status.kind === 'warning'
                    ? 'border-warning/50 bg-warning/10 text-on-surface'
                    : 'border-secondary/50 bg-secondary-container text-on-secondary-container'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[20px] shrink-0 mt-0.5 ${
                    status.kind === 'error'
                      ? 'text-error'
                      : status.kind === 'warning'
                      ? 'text-warning'
                      : 'text-secondary'
                  }`}
                  aria-hidden="true"
                >
                  {status.kind === 'error' ? 'error' : status.kind === 'warning' ? 'schedule' : 'check_circle'}
                </span>
                <div className="flex-1 flex flex-col gap-1">
                  <p className="font-body text-body-sm">{status.message}</p>
                  {status.showRetry && (
                    <button
                      type="button"
                      onClick={() => void submitVerification()}
                      className="self-start font-label text-label-md text-secondary underline hover:text-on-surface cursor-pointer"
                    >
                      Retry Verification
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Six-Digit OTP Form */}
            {email && (
              <>
                <form onSubmit={handleSubmit} noValidate className="w-full flex flex-col gap-6">
                  <div className="flex flex-col gap-2">
                    <label htmlFor="otp-0" className="sr-only">
                      Six-digit verification code
                    </label>
                    <div
                      className="grid grid-cols-6 gap-2 sm:gap-3 justify-items-center"
                      role="group"
                      aria-label="6-digit verification code"
                    >
                      {digits.map((digit, idx) => (
                        <input
                          key={idx}
                          ref={(el) => {
                            inputRefs.current[idx] = el;
                          }}
                          id={`otp-${idx}`}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          autoComplete={idx === 0 ? 'one-time-code' : undefined}
                          aria-label={`Digit ${idx + 1} of 6`}
                          value={digit}
                          onChange={(e) => handleDigitChange(idx, e.target.value)}
                          onKeyDown={(e) => handleKeyDown(idx, e)}
                          onPaste={handlePaste}
                          className={`w-full h-12 sm:h-14 rounded-md bg-surface-card border-2 text-center font-headline text-headline-md text-on-surface tabular-nums focus:border-primary focus:bg-surface-elevated focus:ring-2 focus:ring-primary/30 focus:outline-none transition-colors duration-150 ${
                            hasErrorBorder ? 'border-error' : 'border-outline'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Primary Verify Button */}
                  <button
                    type="submit"
                    disabled={!isComplete || isSubmitting}
                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight disabled:bg-surface-elevated disabled:text-on-surface-muted disabled:border disabled:border-outline disabled:shadow-none disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highlight transition-colors duration-150 shadow-lg shadow-primary/25 cursor-pointer"
                  >
                    {isSubmitting && (
                      <span
                        className="w-4 h-4 border-2 border-on-primary/30 border-t-on-primary rounded-full animate-spin"
                        aria-hidden="true"
                      />
                    )}
                    <span className="font-label text-label-lg">
                      {isSubmitting ? 'Verifying...' : 'Verify Email'}
                    </span>
                  </button>
                </form>

                {/* Secondary Actions: Resend Code & Change Email */}
                <div className="w-full pt-2 border-t border-outline-subtle flex flex-col sm:flex-row items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={cooldownSeconds > 0 || isResending}
                    onClick={() => void handleResend()}
                    className="inline-flex items-center gap-2 font-label text-label-lg text-secondary disabled:text-on-surface-muted disabled:cursor-not-allowed hover:text-highlight transition-colors duration-150 cursor-pointer"
                  >
                    {isResending && (
                      <span
                        className="w-3.5 h-3.5 border-2 border-secondary/30 border-t-secondary rounded-full animate-spin"
                        aria-hidden="true"
                      />
                    )}
                    <span className="tabular-nums">
                      {isResending
                        ? 'Sending...'
                        : cooldownSeconds > 0
                        ? `Resend Code (${cooldownSeconds}s)`
                        : 'Resend Code'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('/signup')}
                    className="font-label text-label-lg text-on-surface-muted hover:text-on-surface underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm cursor-pointer"
                  >
                    Change Email Address
                  </button>
                </div>
              </>
            )}
          </section>
        )}
      </main>
    </div>
  );
};
