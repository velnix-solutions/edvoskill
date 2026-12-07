import React, { useState } from 'react';
import { AppRoute } from '../../types/edvoskill';
import { AuthBrandLogo } from './AuthShowcasePanel';

interface ForgotPasswordPageProps {
  onNavigate: (route: AppRoute) => void;
  onOpenResetLink?: (token: string) => void;
}

interface RecoveryBanner {
  kind: 'warning' | 'error';
  title: string;
  desc: string;
  showRetry: boolean;
}

function maskEmail(email: string): string {
  const parts = email.split('@');
  if (parts.length !== 2) return '*****';
  const [local, domain] = parts;
  if (!local) return `*@${domain}`;
  return `${local[0]}*****@${domain}`;
}

export const ForgotPasswordPage: React.FC<ForgotPasswordPageProps> = ({
  onNavigate,
  onOpenResetLink,
}) => {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [banner, setBanner] = useState<RecoveryBanner | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [previewResetToken, setPreviewResetToken] = useState<string | null>(null);

  const submitRecovery = async () => {
    if (isSubmitting) return;
    setBanner(null);

    const trimmed = email.trim();
    if (!trimmed) {
      setEmailError('Email address is required.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    setEmailError('');

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
        previewResetToken?: string;
      };

      if (response.status === 429) {
        setBanner({
          kind: 'warning',
          title: 'Too Many Requests',
          desc:
            payload.error ||
            'Please wait a moment before requesting another password reset link.',
          showRetry: false,
        });
        return;
      }

      if (response.status === 400) {
        setEmailError(payload.error || 'Please enter a valid email address.');
        return;
      }

      if (response.status >= 500) {
        setBanner({
          kind: 'error',
          title: 'Service Unavailable',
          desc: 'We could not process your request right now. Please try again shortly.',
          showRetry: true,
        });
        return;
      }

      if (!response.ok) {
        setBanner({
          kind: 'error',
          title: 'Connection Error',
          desc: 'We could not reach the recovery service. Check your connection and try again.',
          showRetry: true,
        });
        return;
      }

      setPreviewResetToken(payload.previewResetToken || null);
      setSubmittedEmail(trimmed);
    } catch {
      setBanner({
        kind: 'error',
        title: 'Connection Error',
        desc: 'We could not reach the recovery service. Check your connection and try again.',
        showRetry: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitRecovery();
  };

  const handleTryAnotherEmail = () => {
    setSubmittedEmail(null);
    setPreviewResetToken(null);
    setBanner(null);
    setEmailError('');
  };

  return (
    <div className="min-h-screen relative flex flex-col items-center justify-between p-4 sm:p-8 overflow-x-hidden bg-background text-on-background">
      {/* Subtle Ambient Lighting & Blueprint Grid */}
      <div className="pointer-events-none absolute inset-0 grid-blueprint opacity-60" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-full max-w-2xl h-96 ambient-violet"
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute bottom-0 right-0 w-96 h-96 ambient-cyan" aria-hidden="true" />

      {/* Minimal Header */}
      <header className="relative z-10 w-full max-w-lg flex items-center justify-between py-2">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg px-1 py-1 cursor-pointer"
        >
          <AuthBrandLogo />
          <span className="font-headline text-headline-sm text-on-background">EdvoSkill</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/login')}
          className="inline-flex items-center gap-1.5 font-label text-label-lg text-on-surface-muted hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm px-2 py-1 transition-colors duration-150 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_back
          </span>
          <span>Back to Login</span>
        </button>
      </header>

      {/* Main Recovery Card */}
      <main className="relative z-10 w-full max-w-lg my-8 rounded-xl bg-surface border border-outline shadow-2xl p-6 sm:p-10">
        {submittedEmail === null ? (
          /* Request Form View */
          <section className="flex flex-col items-center text-center gap-6">
            {/* Custom Password Recovery Illustration */}
            <div className="py-1 flex items-center justify-center">
              <svg className="w-28 h-24" viewBox="0 0 120 96" fill="none" aria-hidden="true">
                <circle cx="60" cy="48" r="40" fill="#7047FF" fillOpacity="0.14" />
                <circle cx="22" cy="24" r="2.5" fill="#19C6D2" />
                <circle cx="100" cy="26" r="2.5" fill="#A78BFA" />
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
                {/* Secure Envelope */}
                <rect
                  x="22"
                  y="30"
                  width="70"
                  height="46"
                  rx="10"
                  fill="#151D35"
                  stroke="#293653"
                  strokeWidth="2"
                />
                <path
                  d="M24 34L57 54L90 34"
                  stroke="#7047FF"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Key / Reset Emblem */}
                <circle cx="88" cy="30" r="15" fill="#080D1B" stroke="#A78BFA" strokeWidth="2" />
                <circle cx="84.5" cy="30" r="4" stroke="#19C6D2" strokeWidth="2" />
                <path
                  d="M88.5 30H96M93.5 30V33.5"
                  stroke="#19C6D2"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <div className="flex flex-col gap-2">
              <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
                Forgot Your Password?
              </h1>
              <p className="font-body text-body-md text-on-surface-muted text-pretty">
                Don&apos;t worry. Enter your registered email address and we&apos;ll send you instructions to reset your
                password.
              </p>
            </div>

            {/* Status Alert Banner (Rate Limited / Network Error / Server Error) */}
            {banner && (
              <div
                role="alert"
                className={`w-full rounded-md p-3.5 border text-left flex items-start gap-3 ${
                  banner.kind === 'warning'
                    ? 'border-warning/50 bg-warning/10 text-on-surface'
                    : 'border-error/50 bg-error/10 text-on-surface'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[20px] shrink-0 mt-0.5 ${
                    banner.kind === 'warning' ? 'text-warning' : 'text-error'
                  }`}
                  aria-hidden="true"
                >
                  {banner.kind === 'warning' ? 'schedule' : 'error'}
                </span>
                <div className="flex-1 flex flex-col gap-1">
                  <p className="font-label text-label-lg">{banner.title}</p>
                  <p className="font-body text-body-sm">{banner.desc}</p>
                  {banner.showRetry && (
                    <button
                      type="button"
                      onClick={() => void submitRecovery()}
                      className="self-start font-label text-label-md text-secondary underline hover:text-on-surface cursor-pointer"
                    >
                      Retry Request
                    </button>
                  )}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="w-full flex flex-col gap-5 text-left">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="forgot-email" className="font-label text-label-lg text-on-surface">
                  Email Address
                </label>
                <div className="relative">
                  <span
                    className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  >
                    mail
                  </span>
                  <input
                    id="forgot-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="Enter your registered email"
                    aria-describedby={emailError ? 'error-forgot-email' : undefined}
                    aria-invalid={Boolean(emailError)}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (emailError) setEmailError('');
                    }}
                    required
                    className={`w-full pl-10 pr-4 py-2.5 rounded-md bg-surface-card border text-on-surface placeholder:text-on-surface-muted/60 hover:border-highlight/50 focus:border-primary focus:ring-2 focus:ring-primary/35 focus:outline-none font-body text-body-md transition-colors duration-150 ${
                      emailError ? 'border-error' : 'border-outline'
                    }`}
                  />
                </div>
                {emailError && (
                  <p
                    id="error-forgot-email"
                    role="alert"
                    className="inline-flex items-center gap-1.5 font-body text-body-sm text-error"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      error
                    </span>
                    <span>{emailError}</span>
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight disabled:bg-surface-elevated disabled:text-on-surface-muted disabled:border disabled:border-outline disabled:shadow-none disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highlight transition-colors duration-150 shadow-lg shadow-primary/25 cursor-pointer"
              >
                {isSubmitting && (
                  <span
                    className="w-4 h-4 border-2 border-on-primary/30 border-t-on-primary rounded-full animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                )}
                <span className="font-label text-label-lg">
                  {isSubmitting ? 'Sending Link...' : 'Send Reset Link'}
                </span>
              </button>
            </form>

            <div className="flex flex-col items-center gap-2">
              <p className="font-body text-body-sm text-on-surface-muted">
                Remember your password?{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="font-label text-label-lg text-highlight hover:text-secondary underline ml-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm cursor-pointer"
                >
                  Back to Login
                </button>
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/reset-password')}
                className="font-label text-label-md text-secondary hover:text-highlight underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm cursor-pointer"
              >
                Already have a reset link? Create New Password
              </button>
            </div>
          </section>
        ) : (
          /* Success State: Check Your Email */
          <section className="flex flex-col items-center text-center gap-6">
            <div className="py-1 flex items-center justify-center">
              <svg className="w-28 h-24" viewBox="0 0 120 96" fill="none" aria-hidden="true">
                <circle cx="60" cy="48" r="40" fill="#19C6D2" fillOpacity="0.12" />
                <rect
                  x="24"
                  y="30"
                  width="72"
                  height="46"
                  rx="10"
                  fill="#151D35"
                  stroke="#293653"
                  strokeWidth="2"
                />
                <path
                  d="M26 34L60 56L94 34"
                  stroke="#19C6D2"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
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

            <div className="flex flex-col gap-2">
              <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
                Check Your Email
              </h1>
              <p className="font-body text-body-md text-on-surface-muted text-pretty">
                If an account matches the email address you entered, you&apos;ll receive instructions to reset your
                password. Please check your inbox and spam folder.
              </p>
            </div>

            <div className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-md bg-surface-card border border-outline">
              <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                mail
              </span>
              <span className="font-label text-label-lg text-on-surface tabular-nums">
                {maskEmail(submittedEmail)}
              </span>
            </div>

            {previewResetToken && onOpenResetLink ? (
              <div className="w-full rounded-md p-3.5 border border-secondary/40 bg-secondary-container/60 text-on-secondary-container flex items-center justify-between gap-3 text-left">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="material-symbols-outlined text-[18px] text-secondary shrink-0" aria-hidden="true">
                    key
                  </span>
                  <span className="font-body text-body-sm">
                    Preview reset link ready for this account.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenResetLink(previewResetToken)}
                  className="px-3 py-1.5 rounded-sm bg-secondary text-on-secondary font-label text-label-md hover:opacity-90 transition-opacity cursor-pointer shrink-0 whitespace-nowrap"
                >
                  Reset Password
                </button>
              </div>
            ) : (
              <div className="w-full rounded-md p-3.5 border border-outline bg-surface-card text-on-surface-muted flex items-center justify-between gap-3 text-left">
                <span className="font-body text-body-sm">
                  To test a live reset, sign up with this email first—or preview the new password screen directly.
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('/reset-password')}
                  className="px-3 py-1.5 rounded-sm bg-surface-elevated border border-outline text-on-surface hover:border-highlight/60 font-label text-label-md transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                >
                  Open Reset UI
                </button>
              </div>
            )}

            <div className="w-full flex flex-col gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/login')}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highlight transition-colors duration-150 shadow-lg shadow-primary/25 cursor-pointer"
              >
                <span className="font-label text-label-lg">Back to Login</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  arrow_forward
                </span>
              </button>

              <button
                type="button"
                onClick={handleTryAnotherEmail}
                className="font-label text-label-lg text-secondary hover:text-highlight underline cursor-pointer py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
              >
                Try Again with Another Email
              </button>
            </div>
          </section>
        )}
      </main>

      {/* Bottom vertical balance spacer */}
      <div className="relative z-10 h-6" aria-hidden="true" />
    </div>
  );
};
