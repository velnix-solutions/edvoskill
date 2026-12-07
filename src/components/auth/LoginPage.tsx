import React, { useState } from 'react';
import { AppRoute, PendingVerification, UserSession } from '../../types/edvoskill';
import { AuthBrandLogo } from './AuthShowcasePanel';
import { LoginShowcasePanel } from './LoginShowcasePanel';

interface LoginPageProps {
  onNavigate: (route: AppRoute) => void;
  onAuthenticated: (session: UserSession, token: string) => void;
  onRequireVerification: (pending: PendingVerification) => void;
}

interface BannerState {
  kind: 'error' | 'warning' | 'success';
  title: string;
  desc: string;
  verifyPending?: PendingVerification;
  showRetry?: boolean;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onNavigate,
  onAuthenticated,
  onRequireVerification,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [banner, setBanner] = useState<BannerState | null>(null);

  const [ssoDomainOpen, setSsoDomainOpen] = useState<string | null>(null);
  const [ssoDomainInput, setSsoDomainInput] = useState('');
  const [ssoMessage, setSsoMessage] = useState<string | null>(null);

  const attemptLogin = async () => {
    if (isSubmitting) return;
    setBanner(null);

    const trimmedEmail = email.trim();
    let valid = true;

    if (!trimmedEmail) {
      setEmailError('Email address is required.');
      valid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError('Please enter a valid email address.');
      valid = false;
    } else {
      setEmailError('');
    }

    if (!password) {
      setPasswordError('Password is required.');
      valid = false;
    } else {
      setPasswordError('');
    }

    if (!valid) return;

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: trimmedEmail,
          password,
          rememberMe,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        token?: string;
        user?: UserSession;
        verificationRequired?: boolean;
        email?: string;
        previewVerificationCode?: string;
      };

      if (response.status === 401) {
        setBanner({
          kind: 'error',
          title: 'Authentication Failed',
          desc: payload.error || 'Invalid email or password. Please try again.',
        });
        return;
      }

      if (response.status === 403 && payload.verificationRequired) {
        setBanner({
          kind: 'warning',
          title: 'Email Verification Required',
          desc: 'Please verify your email address before signing in.',
          verifyPending: {
            email: payload.email || trimmedEmail.toLowerCase(),
            previewCode: payload.previewVerificationCode,
          },
        });
        return;
      }

      if (response.status === 423) {
        setBanner({
          kind: 'error',
          title: 'Account Temporarily Restricted',
          desc:
            payload.error ||
            'Too many sign-in attempts. Please try again later or reset your password.',
        });
        return;
      }

      if (!response.ok || !payload.token || !payload.user) {
        setBanner({
          kind: 'error',
          title: 'Connection Error',
          desc: 'Unable to reach the authentication service. Please check your connection and try again.',
          showRetry: true,
        });
        return;
      }

      setBanner({
        kind: 'success',
        title: 'Signed In',
        desc: 'Redirecting to your dashboard...',
      });
      onAuthenticated(payload.user, payload.token);
    } catch {
      setBanner({
        kind: 'error',
        title: 'Connection Error',
        desc: 'Unable to reach the authentication service. Please check your connection and try again.',
        showRetry: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void attemptLogin();
  };

  const handleSsoLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = ssoDomainInput.trim();
    if (!cleaned || !cleaned.includes('.')) {
      setSsoMessage('Enter your university or enterprise domain (e.g., pacific.edu).');
      return;
    }
    setSsoMessage(
      `SAML 2.0 / OIDC is ready for ${cleaned}. Contact your campus administrator or sign in with your institutional email above.`
    );
  };

  return (
    <div className="min-h-screen flex flex-col lg:grid lg:grid-cols-12 overflow-x-hidden bg-background text-on-background">
      <LoginShowcasePanel onNavigate={onNavigate} />

      {/* Right Panel: 50% Login Workspace */}
      <main className="order-1 lg:order-2 lg:col-span-6 bg-surface p-6 sm:p-10 lg:p-14 flex flex-col items-center justify-center gap-8">
        <div className="w-full max-w-md flex flex-col gap-7">
          {/* Mobile Compact Logo Header */}
          <div className="flex lg:hidden items-center justify-between pb-4 border-b border-outline-subtle">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-2.5 cursor-pointer"
            >
              <AuthBrandLogo />
              <span className="font-headline text-headline-sm text-on-surface">EdvoSkill</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/signup')}
              className="font-label text-label-lg text-highlight hover:underline cursor-pointer"
            >
              Create Account
            </button>
          </div>

          {/* Desktop Back link */}
          <div className="hidden lg:flex items-center justify-between">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface-muted hover:text-on-surface transition-colors duration-150 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                arrow_back
              </span>
              Back to EdvoSkill
            </button>
          </div>

          {/* Login Header */}
          <header className="flex flex-col gap-2">
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Welcome Back
            </h1>
            <p className="font-body text-body-md text-on-surface-muted">
              Sign in to continue to your EdvoSkill account.
            </p>
          </header>

          {/* Authentication Error / Status Banner */}
          {banner && (
            <div
              role="alert"
              className={`rounded-md p-4 border flex items-start gap-3 ${
                banner.kind === 'error'
                  ? 'border-error/50 bg-error/10 text-on-surface'
                  : banner.kind === 'warning'
                  ? 'border-warning/50 bg-warning/10 text-on-surface'
                  : 'border-secondary/50 bg-secondary-container text-on-secondary-container'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[20px] shrink-0 mt-0.5 ${
                  banner.kind === 'error'
                    ? 'text-error'
                    : banner.kind === 'warning'
                    ? 'text-warning'
                    : 'text-secondary'
                }`}
                aria-hidden="true"
              >
                {banner.kind === 'error'
                  ? 'error'
                  : banner.kind === 'warning'
                  ? 'mark_email_unread'
                  : 'check_circle'}
              </span>
              <div className="flex-1 flex flex-col gap-1.5">
                <p className="font-label text-label-lg">{banner.title}</p>
                <p className="font-body text-body-sm">{banner.desc}</p>
                {banner.verifyPending && (
                  <button
                    type="button"
                    onClick={() => onRequireVerification(banner.verifyPending!)}
                    className="self-start font-label text-label-md text-secondary underline hover:text-on-surface cursor-pointer"
                  >
                    Verify Email Address
                  </button>
                )}
                {banner.showRetry && (
                  <button
                    type="button"
                    onClick={() => void attemptLogin()}
                    className="self-start font-label text-label-md text-secondary underline hover:text-on-surface cursor-pointer"
                  >
                    Retry Sign In
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
            {/* Email Input */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="email" className="font-label text-label-lg text-on-surface">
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
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError('');
                  }}
                  required
                  className="w-full pl-10 pr-4 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-md transition-colors duration-150"
                />
              </div>
              {emailError && (
                <p role="alert" className="font-body text-body-sm text-error">
                  {emailError}
                </p>
              )}
            </div>

            {/* Password Input */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="password" className="font-label text-label-lg text-on-surface">
                Password
              </label>
              <div className="relative">
                <span
                  className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                >
                  lock
                </span>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (passwordError) setPasswordError('');
                  }}
                  required
                  className="w-full pl-10 pr-11 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-md transition-colors duration-150"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-muted hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm p-0.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
              {passwordError && (
                <p role="alert" className="font-body text-body-sm text-error">
                  {passwordError}
                </p>
              )}
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between gap-4">
              <label htmlFor="rememberMe" className="inline-flex items-center gap-2.5 cursor-pointer">
                <input
                  id="rememberMe"
                  name="rememberMe"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded-sm bg-surface-card border-outline text-primary focus:ring-primary focus:ring-offset-surface accent-[#7047FF]"
                />
                <span className="font-body text-body-sm text-on-surface-muted">Remember me</span>
              </label>

              <button
                type="button"
                onClick={() => onNavigate('/forgot-password')}
                className="font-label text-label-md text-highlight hover:text-secondary underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>

            {/* Sign In Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight disabled:bg-surface-elevated disabled:text-on-surface-muted disabled:border disabled:border-outline disabled:shadow-none disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highlight transition-colors duration-150 shadow-lg shadow-primary/25 cursor-pointer"
            >
              {isSubmitting && (
                <span
                  className="w-4 h-4 border-2 border-on-primary/30 border-t-on-primary rounded-full animate-spin"
                  aria-hidden="true"
                />
              )}
              <span className="font-label text-label-lg">{isSubmitting ? 'Signing In...' : 'Sign In'}</span>
            </button>
          </form>

          {/* Divider */}
          <div className="relative flex items-center justify-center">
            <div className="w-full border-t border-outline-subtle" />
            <span className="px-3 bg-surface font-label text-label-md text-on-surface-muted shrink-0">
              Or continue with
            </span>
            <div className="w-full border-t border-outline-subtle" />
          </div>

          {/* Social / Organization SSO Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setSsoDomainOpen('Google Workspace');
                setSsoMessage(
                  'Google Workspace sign-in uses your institutional domain. Enter your organization email below or sign in with your EdvoSkill credentials.'
                );
              }}
              className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-md bg-surface-card border border-outline hover:bg-surface-elevated hover:border-highlight/50 text-on-surface font-label text-label-md transition-colors duration-150 cursor-pointer"
            >
              <span className="font-headline text-label-lg text-secondary" aria-hidden="true">
                G
              </span>
              <span>Google</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSsoDomainOpen('Microsoft Entra ID');
                setSsoMessage(
                  'Microsoft Entra ID sign-in connects via your university or enterprise tenant domain.'
                );
              }}
              className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-md bg-surface-card border border-outline hover:bg-surface-elevated hover:border-highlight/50 text-on-surface font-label text-label-md transition-colors duration-150 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px] text-highlight" aria-hidden="true">
                window
              </span>
              <span>Microsoft</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSsoDomainOpen('Organization SSO');
                setSsoMessage(null);
              }}
              className="inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-md bg-surface-card border border-outline hover:bg-surface-elevated hover:border-highlight/50 text-on-surface font-label text-label-md transition-colors duration-150 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
                apartment
              </span>
              <span>SSO</span>
            </button>
          </div>

          {ssoDomainOpen && (
            <form
              onSubmit={handleSsoLookup}
              className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-on-surface">{ssoDomainOpen}</span>
                <button
                  type="button"
                  onClick={() => {
                    setSsoDomainOpen(null);
                    setSsoMessage(null);
                  }}
                  className="text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={ssoDomainInput}
                  onChange={(e) => setSsoDomainInput(e.target.value)}
                  placeholder="campus.edu"
                  aria-label="Organization domain"
                  className="flex-1 px-3 py-2 rounded-md bg-background border border-outline text-on-surface placeholder:text-on-surface-muted/60 font-body text-body-sm focus:border-primary focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:bg-highlight hover:text-on-highlight transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Continue
                </button>
              </div>
              {ssoMessage && <p className="font-body text-body-sm text-secondary">{ssoMessage}</p>}
            </form>
          )}

          {/* Secondary Navigation */}
          <p className="text-center font-body text-body-sm text-on-surface-muted">
            Don&apos;t have an account?{' '}
            <button
              type="button"
              onClick={() => onNavigate('/signup')}
              className="font-label text-label-lg text-highlight hover:text-secondary underline ml-1 cursor-pointer"
            >
              Create Account
            </button>
          </p>
        </div>
      </main>
    </div>
  );
};
