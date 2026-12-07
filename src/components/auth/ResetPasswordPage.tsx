import React, { useEffect, useMemo, useState } from 'react';
import { AppRoute } from '../../types/edvoskill';
import { AuthBrandLogo } from './AuthShowcasePanel';

interface ResetPasswordPageProps {
  resetToken: string | null;
  onNavigate: (route: AppRoute) => void;
  onResetComplete?: () => void;
}

type ResetView = 'form' | 'success' | 'expired';

interface ResetBanner {
  title: string;
  desc: string;
  showRetry: boolean;
}

export const ResetPasswordPage: React.FC<ResetPasswordPageProps> = ({
  resetToken,
  onNavigate,
  onResetComplete,
}) => {
  const [token] = useState<string>(() => {
    if (resetToken) return resetToken;
    const params = new URLSearchParams(window.location.search);
    return params.get('token') || '';
  });

  const [view, setView] = useState<ResetView>('form');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [newPasswordError, setNewPasswordError] = useState('');
  const [banner, setBanner] = useState<ResetBanner | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // If a token was passed in the URL query, pre-validate it on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get('token');
    if (!urlToken) return;

    let cancelled = false;
    fetch(`/api/auth/reset-password/validate?token=${encodeURIComponent(urlToken)}`)
      .then((res) => {
        if (!cancelled && (res.status === 400 || res.status === 410)) {
          setView('expired');
        }
      })
      .catch(() => {
        // Defer transient network failure handling to submission
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const policy = useMemo(() => {
    const len = newPassword.length >= 12;
    const upper = /[A-Z]/.test(newPassword);
    const lower = /[a-z]/.test(newPassword);
    const num = /[0-9]/.test(newPassword);
    const sym = /[^A-Za-z0-9]/.test(newPassword);
    const count = (len ? 1 : 0) + (upper ? 1 : 0) + (lower ? 1 : 0) + (num ? 1 : 0) + (sym ? 1 : 0);
    const tier = count <= 1 ? 1 : count <= 3 ? 2 : count === 4 ? 3 : 4;
    return {
      len,
      upper,
      lower,
      num,
      sym,
      count,
      tier,
      met: count === 5,
    };
  }, [newPassword]);

  const hasConfirm = confirmPassword.length > 0;
  const passwordsMatch = hasConfirm && confirmPassword === newPassword;
  const showMismatch = hasConfirm && !passwordsMatch;
  const showMatch = passwordsMatch && policy.met;
  const canSubmit = policy.met && passwordsMatch && !isSubmitting;

  const strengthColors = ['bg-error', 'bg-warning', 'bg-secondary', 'bg-success'];
  const strengthLabels = ['Weak', 'Fair', 'Good', 'Strong'];

  const submitReset = async () => {
    if (!policy.met || !passwordsMatch || isSubmitting) return;

    setIsSubmitting(true);
    setBanner(null);
    setNewPasswordError('');

    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          newPassword,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
      };

      if (response.status === 400 && (payload.code === 'PASSWORD_POLICY' || payload.code === 'PASSWORD_REUSE')) {
        setNewPasswordError(payload.error || 'Please choose a stronger password.');
        return;
      }

      if (response.status === 400 || response.status === 410) {
        onResetComplete?.();
        setView('expired');
        return;
      }

      if (response.status === 429) {
        setBanner({
          title: 'Too Many Attempts',
          desc: payload.error || 'Please wait a moment before trying again.',
          showRetry: false,
        });
        return;
      }

      if (!response.ok) {
        setBanner({
          title: 'Unable to Update Password',
          desc: 'We could not reach the recovery service. Check your connection and try again.',
          showRetry: true,
        });
        return;
      }

      onResetComplete?.();
      setView('success');
    } catch {
      setBanner({
        title: 'Unable to Update Password',
        desc: 'We could not reach the recovery service. Check your connection and try again.',
        showRetry: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitReset();
  };

  return (
    <div className="min-h-screen relative flex flex-col items-center justify-between gap-6 p-4 sm:p-8 overflow-x-hidden bg-background text-on-background">
      {/* Subtle Ambient Lighting & Grid */}
      <div className="pointer-events-none absolute inset-0 grid-blueprint opacity-60" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-full max-w-2xl h-96 ambient-violet"
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute bottom-0 right-0 w-96 h-96 ambient-cyan" aria-hidden="true" />

      {/* Minimal Header */}
      <header className="relative z-10 w-full max-w-lg flex items-center justify-between gap-4 py-2">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className="inline-flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg px-1 py-1 text-left cursor-pointer"
        >
          <AuthBrandLogo />
          <div className="flex flex-col">
            <span className="font-headline text-headline-sm text-on-background leading-none">EdvoSkill</span>
            <span className="font-label text-label-md text-secondary mt-0.5 whitespace-nowrap">
              Secure Account Recovery
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/login')}
          className="inline-flex items-center gap-1.5 font-label text-label-lg text-on-surface-muted hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm px-2 py-1 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_back
          </span>
          <span>Back to Login</span>
        </button>
      </header>

      {/* Main Reset Card */}
      <main className="relative z-10 w-full max-w-lg rounded-xl bg-surface border border-outline shadow-2xl p-6 sm:p-10">
        {view === 'form' && (
          <section className="flex flex-col items-center text-center gap-6">
            {/* Custom Security Illustration */}
            <div className="py-1 flex items-center justify-center">
              <svg className="w-28 h-24" viewBox="0 0 120 96" fill="none" aria-hidden="true">
                <circle cx="60" cy="48" r="40" fill="#7047FF" fillOpacity="0.14" />
                <circle cx="22" cy="26" r="2.5" fill="#19C6D2" />
                <circle cx="98" cy="24" r="2.5" fill="#A78BFA" />
                <rect
                  x="92"
                  y="68"
                  width="6"
                  height="6"
                  rx="1.5"
                  transform="rotate(20 92 68)"
                  fill="#19C6D2"
                  fillOpacity="0.8"
                />
                {/* Security Shield */}
                <path
                  d="M60 16L88 26V48C88 64.5 76 76.5 60 82C44 76.5 32 64.5 32 48V26L60 16Z"
                  fill="#151D35"
                  stroke="#293653"
                  strokeWidth="2"
                />
                {/* Lock Body */}
                <rect
                  x="49"
                  y="44"
                  width="22"
                  height="17"
                  rx="4"
                  fill="#7047FF"
                  fillOpacity="0.25"
                  stroke="#A78BFA"
                  strokeWidth="2"
                />
                <path
                  d="M53 44V39C53 35.1 56.1 32 60 32C63.9 32 67 35.1 67 39V44"
                  stroke="#19C6D2"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <circle cx="60" cy="52.5" r="2" fill="#19C6D2" />
              </svg>
            </div>

            <div className="flex flex-col gap-2">
              <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
                Create a New Password
              </h1>
              <p className="font-body text-body-md text-on-surface-muted text-pretty">
                Choose a strong password to secure your EdvoSkill account. Make sure it is different from your previous
                password.
              </p>
            </div>

            {/* Network / Server Error Banner */}
            {banner && (
              <div
                role="alert"
                className="w-full rounded-md p-3.5 border border-error/50 bg-error/10 text-on-surface text-left flex items-start gap-3"
              >
                <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5 text-error" aria-hidden="true">
                  error
                </span>
                <div className="flex-1 flex flex-col gap-1">
                  <p className="font-label text-label-lg">{banner.title}</p>
                  <p className="font-body text-body-sm text-on-surface-muted">{banner.desc}</p>
                  {banner.showRetry && (
                    <button
                      type="button"
                      onClick={() => void submitReset()}
                      className="self-start font-label text-label-md text-secondary underline hover:text-on-surface cursor-pointer"
                    >
                      Retry Password Reset
                    </button>
                  )}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="w-full flex flex-col gap-5 text-left">
              {/* Field 1: New Password */}
              <div className="flex flex-col gap-2">
                <label htmlFor="newPassword" className="font-label text-label-lg text-on-surface">
                  New Password
                </label>
                <div className="relative">
                  <span
                    className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  >
                    lock
                  </span>
                  <input
                    id="newPassword"
                    name="newPassword"
                    type={showNewPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Enter your new password"
                    aria-describedby="strength-hint req-list error-newPassword"
                    aria-invalid={Boolean(newPasswordError)}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (newPasswordError) setNewPasswordError('');
                    }}
                    required
                    className={`w-full pl-10 pr-11 py-2.5 rounded-md bg-surface-card border text-on-surface placeholder:text-on-surface-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/35 focus:outline-none font-body text-body-md transition-colors duration-150 ${
                      newPasswordError ? 'border-error' : 'border-outline'
                    }`}
                  />
                  <button
                    type="button"
                    aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-muted hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm p-0.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      {showNewPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>

                {/* Strength Indicator */}
                <div className="flex flex-col gap-1.5 pt-0.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex-1 grid grid-cols-4 gap-1.5">
                      {[0, 1, 2, 3].map((idx) => (
                        <div
                          key={idx}
                          className={`h-1.5 rounded-full transition-colors duration-150 ${
                            newPassword.length > 0 && idx < policy.tier
                              ? strengthColors[policy.tier - 1]
                              : 'bg-outline'
                          }`}
                        />
                      ))}
                    </div>
                    <span
                      className={`font-label text-label-md ${
                        newPassword.length === 0
                          ? 'text-on-surface-muted'
                          : policy.tier >= 3
                          ? 'text-secondary'
                          : 'text-warning'
                      }`}
                    >
                      {newPassword.length === 0 ? 'Not entered' : strengthLabels[policy.tier - 1]}
                    </span>
                  </div>
                  <p id="strength-hint" className="font-body text-body-sm text-on-surface-muted">
                    {newPassword.length === 0
                      ? 'Use at least 12 characters with mixed case, numbers, and symbols.'
                      : policy.tier === 4
                      ? 'Meets all EdvoSkill password policy requirements.'
                      : 'Add remaining character types or length to meet policy.'}
                  </p>
                </div>

                {/* Compact 5-item Password Requirements Checklist */}
                <ul
                  id="req-list"
                  className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 p-3 rounded-md bg-surface-card border border-outline-subtle font-body text-body-sm"
                >
                  <li
                    className={`inline-flex items-center gap-1.5 ${
                      policy.len ? 'text-secondary' : 'text-on-surface-muted'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      {policy.len ? 'check_circle' : 'radio_button_unchecked'}
                    </span>
                    Minimum 12 characters
                  </li>
                  <li
                    className={`inline-flex items-center gap-1.5 ${
                      policy.upper ? 'text-secondary' : 'text-on-surface-muted'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      {policy.upper ? 'check_circle' : 'radio_button_unchecked'}
                    </span>
                    One uppercase letter
                  </li>
                  <li
                    className={`inline-flex items-center gap-1.5 ${
                      policy.lower ? 'text-secondary' : 'text-on-surface-muted'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      {policy.lower ? 'check_circle' : 'radio_button_unchecked'}
                    </span>
                    One lowercase letter
                  </li>
                  <li
                    className={`inline-flex items-center gap-1.5 ${
                      policy.num ? 'text-secondary' : 'text-on-surface-muted'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      {policy.num ? 'check_circle' : 'radio_button_unchecked'}
                    </span>
                    One number
                  </li>
                  <li
                    className={`inline-flex items-center gap-1.5 sm:col-span-2 ${
                      policy.sym ? 'text-secondary' : 'text-on-surface-muted'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      {policy.sym ? 'check_circle' : 'radio_button_unchecked'}
                    </span>
                    One special character
                  </li>
                </ul>

                {newPasswordError && (
                  <p
                    id="error-newPassword"
                    role="alert"
                    className="inline-flex items-center gap-1.5 font-body text-body-sm text-error"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      error
                    </span>
                    <span>{newPasswordError}</span>
                  </p>
                )}
              </div>

              {/* Field 2: Confirm New Password */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="confirmNewPassword" className="font-label text-label-lg text-on-surface">
                  Confirm New Password
                </label>
                <div className="relative">
                  <span
                    className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  >
                    lock
                  </span>
                  <input
                    id="confirmNewPassword"
                    name="confirmNewPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Re-enter your new password"
                    aria-describedby="error-confirmNewPassword match-confirmNewPassword"
                    aria-invalid={showMismatch}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    className={`w-full pl-10 pr-11 py-2.5 rounded-md bg-surface-card border text-on-surface placeholder:text-on-surface-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/35 focus:outline-none font-body text-body-md transition-colors duration-150 ${
                      showMismatch ? 'border-error' : 'border-outline'
                    }`}
                  />
                  <button
                    type="button"
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-muted hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm p-0.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      {showConfirmPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>

                {showMismatch && (
                  <p
                    id="error-confirmNewPassword"
                    role="alert"
                    className="inline-flex items-center gap-1.5 font-body text-body-sm text-error"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      error
                    </span>
                    <span>Passwords do not match.</span>
                  </p>
                )}

                {showMatch && (
                  <p
                    id="match-confirmNewPassword"
                    role="status"
                    className="inline-flex items-center gap-1.5 font-body text-body-sm text-secondary"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      check_circle
                    </span>
                    <span>Passwords match</span>
                  </p>
                )}
              </div>

              {/* Primary CTA */}
              <button
                type="submit"
                disabled={!canSubmit}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight disabled:bg-surface-elevated disabled:text-on-surface-muted disabled:border disabled:border-outline disabled:shadow-none disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highlight transition-colors duration-150 shadow-lg shadow-primary/25 cursor-pointer"
              >
                {isSubmitting && (
                  <span
                    className="w-4 h-4 border-2 border-on-primary/30 border-t-on-primary rounded-full animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                )}
                <span className="font-label text-label-lg">
                  {isSubmitting ? 'Updating Password...' : 'Reset Password'}
                </span>
              </button>
            </form>
          </section>
        )}

        {view === 'success' && (
          /* Password Successfully Reset */
          <section className="flex flex-col items-center text-center gap-6 py-2">
            <div className="w-20 h-20 rounded-full bg-secondary-container border-2 border-secondary flex items-center justify-center text-secondary shadow-lg shadow-secondary/20">
              <span className="material-symbols-outlined text-[40px]" aria-hidden="true">
                verified_user
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
                Password Reset Successful
              </h1>
              <p className="font-body text-body-md text-on-surface-muted text-pretty">
                Your password has been updated successfully. You can now sign in using your new password.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highlight transition-colors duration-150 shadow-lg shadow-primary/30 cursor-pointer"
            >
              <span className="font-label text-label-lg">Go to Login</span>
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </section>
        )}

        {view === 'expired' && (
          /* Invalid or Expired Reset Link */
          <section className="flex flex-col items-center text-center gap-6 py-2">
            <div className="w-20 h-20 rounded-full bg-warning/15 border-2 border-warning/60 flex items-center justify-center text-warning">
              <span className="material-symbols-outlined text-[38px]" aria-hidden="true">
                link_off
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
                Reset Link Expired
              </h1>
              <p className="font-body text-body-md text-on-surface-muted text-pretty">
                This password reset link is invalid or has expired. Request a new link to continue.
              </p>
            </div>

            <div className="w-full flex flex-col gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/forgot-password')}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highlight transition-colors duration-150 shadow-lg shadow-primary/30 cursor-pointer"
              >
                <span className="font-label text-label-lg">Request New Reset Link</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  arrow_forward
                </span>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('/login')}
                className="font-label text-label-lg text-on-surface-muted hover:text-on-surface underline py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm cursor-pointer"
              >
                Back to Login
              </button>
            </div>
          </section>
        )}
      </main>

      {/* Bottom spacing balance */}
      <div className="relative z-10 h-6" aria-hidden="true" />
    </div>
  );
};
