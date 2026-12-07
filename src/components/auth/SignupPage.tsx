import React, { useMemo, useState } from 'react';
import { AppRoute, LegalDocType, PendingVerification, UserRole } from '../../types/edvoskill';
import { AuthBrandLogo, AuthShowcasePanel } from './AuthShowcasePanel';

interface SignupPageProps {
  onNavigate: (route: AppRoute) => void;
  onRegistered: (pending: PendingVerification) => void;
  onOpenLegal: (doc: LegalDocType) => void;
}

interface FormErrors {
  accountType?: string;
  fullName?: string;
  email?: string;
  institutionName?: string;
  orgEmail?: string;
  password?: string;
  confirmPassword?: string;
  termsAccepted?: string;
}

export const SignupPage: React.FC<SignupPageProps> = ({ onNavigate, onRegistered, onOpenLegal }) => {
  const [accountType, setAccountType] = useState<UserRole>('student');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [institutionName, setInstitutionName] = useState('');
  const [orgEmail, setOrgEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [banner, setBanner] = useState<{ type: 'error' | 'success'; title: string; desc: string } | null>(null);

  const pwChecks = useMemo(() => {
    const len = password.length >= 8;
    const upper = /[A-Z]/.test(password);
    const num = /[0-9]/.test(password);
    const sym = /[^A-Za-z0-9]/.test(password);
    const score = (len ? 1 : 0) + (upper ? 1 : 0) + (num ? 1 : 0) + (sym ? 1 : 0);
    return { len, upper, num, sym, score };
  }, [password]);

  const strengthColors = ['bg-error', 'bg-warning', 'bg-secondary', 'bg-success'];
  const strengthLabels = ['Weak', 'Fair', 'Good', 'Strong'];

  const handleRoleChange = (role: UserRole) => {
    setAccountType(role);
    setErrors((prev) => ({
      ...prev,
      accountType: undefined,
      institutionName: role === 'institution' ? prev.institutionName : undefined,
    }));
  };

  const handlePasswordChange = (val: string) => {
    setPassword(val);
    if (confirmPassword.length > 0) {
      setErrors((prev) => ({
        ...prev,
        confirmPassword: val !== confirmPassword ? 'Passwords do not match.' : undefined,
      }));
    }
  };

  const handleConfirmChange = (val: string) => {
    setConfirmPassword(val);
    setErrors((prev) => ({
      ...prev,
      confirmPassword: val !== password ? 'Passwords do not match.' : undefined,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    setBanner(null);
    const nextErrors: FormErrors = {};

    if (!accountType) {
      nextErrors.accountType = 'Please select an account type.';
    }
    if (fullName.trim().length < 2) {
      nextErrors.fullName = 'Full name is required.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (accountType === 'institution' && institutionName.trim().length < 2) {
      nextErrors.institutionName = 'Institution name is required for institution accounts.';
    }
    if (
      accountType === 'institution' &&
      orgEmail.trim().length > 0 &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(orgEmail.trim())
    ) {
      nextErrors.orgEmail = 'Please enter a valid organization email address.';
    }
    if (pwChecks.score < 4) {
      nextErrors.password =
        'Password must be at least 8 characters and include uppercase, number, and special character.';
    }
    if (confirmPassword !== password || confirmPassword.length === 0) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }
    if (!termsAccepted) {
      nextErrors.termsAccepted = 'You must agree to the Terms of Service and Privacy Policy.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          accountType,
          fullName: fullName.trim(),
          email: email.trim(),
          institutionName: accountType === 'institution' ? institutionName.trim() : undefined,
          orgEmail: accountType === 'institution' && orgEmail.trim() ? orgEmail.trim() : undefined,
          companyName: accountType === 'professional' && companyName.trim() ? companyName.trim() : undefined,
          jobTitle: accountType === 'professional' && jobTitle.trim() ? jobTitle.trim() : undefined,
          password,
          termsAccepted,
          marketingOptIn,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        error?: string;
        email?: string;
        previewVerificationCode?: string;
      };

      if (!response.ok) {
        setBanner({
          type: 'error',
          title: response.status === 409 ? 'Account Already Exists' : 'Unable to complete registration',
          desc: payload.error || 'The registration API returned an error. Please check your details and try again.',
        });
        return;
      }

      setBanner({
        type: 'success',
        title: 'Account Created',
        desc: 'Redirecting to Email Verification...',
      });

      onRegistered({
        email: payload.email || email.trim().toLowerCase(),
        previewCode: payload.previewVerificationCode,
      });
    } catch {
      setBanner({
        type: 'error',
        title: 'Unable to complete registration',
        desc: 'The registration service is currently unreachable. Please try again in a moment.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:grid lg:grid-cols-12 overflow-x-hidden bg-background text-on-background">
      <AuthShowcasePanel onNavigate={onNavigate} />

      {/* Right Panel: 55% Registration Workspace */}
      <main className="order-1 lg:order-2 lg:col-span-7 bg-surface p-6 sm:p-10 lg:p-14 flex items-center justify-center">
        <div className="w-full max-w-xl flex flex-col gap-8">
          {/* Mobile Brand Bar */}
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
              onClick={() => onNavigate('/login')}
              className="font-label text-label-lg text-highlight hover:underline cursor-pointer"
            >
              Log In
            </button>
          </div>

          {/* Desktop Back-to-Home Bar */}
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
            <span className="font-label text-label-md text-on-surface-muted">Step 1 of 2 · Account Setup</span>
          </div>

          {/* Form Header */}
          <header className="flex flex-col gap-2">
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Create Your Account
            </h1>
            <p className="font-body text-body-md text-on-surface-muted">
              Join EdvoSkill and discover a smarter way to learn, teach, and grow.
            </p>
          </header>

          {/* API / Status Alert Banner */}
          {banner && (
            <div
              role="alert"
              className={`rounded-md p-4 border flex items-start gap-3 ${
                banner.type === 'error'
                  ? 'border-error/50 bg-error/10 text-on-surface'
                  : 'border-secondary/50 bg-secondary-container text-on-secondary-container'
              }`}
            >
              <span
                className={`material-symbols-outlined text-[20px] shrink-0 mt-0.5 ${
                  banner.type === 'error' ? 'text-error' : 'text-secondary'
                }`}
                aria-hidden="true"
              >
                {banner.type === 'error' ? 'error' : 'check_circle'}
              </span>
              <div className="flex flex-col gap-1">
                <p className="font-label text-label-lg">{banner.title}</p>
                <p className="font-body text-body-sm">{banner.desc}</p>
              </div>
            </div>
          )}

          {/* Registration Form */}
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
            {/* 1. Account Type Selection */}
            <fieldset className="flex flex-col gap-3">
              <legend className="font-label text-label-lg text-on-surface mb-1">Select Account Type</legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Account type">
                {/* Student */}
                <label
                  htmlFor="role-student"
                  className={`relative rounded-lg border-2 p-4 flex flex-col gap-2 cursor-pointer transition-colors duration-150 focus-within:ring-2 focus-within:ring-highlight ${
                    accountType === 'student'
                      ? 'bg-primary/15 border-primary'
                      : 'bg-surface-card border-outline hover:border-highlight/60'
                  }`}
                >
                  <input
                    type="radio"
                    id="role-student"
                    name="accountType"
                    value="student"
                    checked={accountType === 'student'}
                    onChange={() => handleRoleChange('student')}
                    className="sr-only"
                  />
                  <div className="flex items-center justify-between">
                    <span className="w-9 h-9 rounded-md bg-primary/25 text-highlight flex items-center justify-center">
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        school
                      </span>
                    </span>
                    {accountType === 'student' && (
                      <span className="material-symbols-outlined text-[18px] text-highlight" aria-hidden="true">
                        check_circle
                      </span>
                    )}
                  </div>
                  <span className="font-label text-label-lg text-on-surface">Student</span>
                  <span className="font-body text-body-sm text-on-surface-muted">
                    Discover courses, develop skills, and track your learning progress.
                  </span>
                </label>

                {/* Professional */}
                <label
                  htmlFor="role-professional"
                  className={`relative rounded-lg border-2 p-4 flex flex-col gap-2 cursor-pointer transition-colors duration-150 focus-within:ring-2 focus-within:ring-highlight ${
                    accountType === 'professional'
                      ? 'bg-primary/15 border-primary'
                      : 'bg-surface-card border-outline hover:border-highlight/60'
                  }`}
                >
                  <input
                    type="radio"
                    id="role-professional"
                    name="accountType"
                    value="professional"
                    checked={accountType === 'professional'}
                    onChange={() => handleRoleChange('professional')}
                    className="sr-only"
                  />
                  <div className="flex items-center justify-between">
                    <span className="w-9 h-9 rounded-md bg-secondary-container text-secondary flex items-center justify-center">
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        work
                      </span>
                    </span>
                    {accountType === 'professional' && (
                      <span className="material-symbols-outlined text-[18px] text-highlight" aria-hidden="true">
                        check_circle
                      </span>
                    )}
                  </div>
                  <span className="font-label text-label-lg text-on-surface">Professional</span>
                  <span className="font-body text-body-sm text-on-surface-muted">
                    Advance your career with industry certifications and executive cohorts.
                  </span>
                </label>

                {/* Instructor */}
                <label
                  htmlFor="role-instructor"
                  className={`relative rounded-lg border-2 p-4 flex flex-col gap-2 cursor-pointer transition-colors duration-150 focus-within:ring-2 focus-within:ring-highlight ${
                    accountType === 'instructor'
                      ? 'bg-primary/15 border-primary'
                      : 'bg-surface-card border-outline hover:border-highlight/60'
                  }`}
                >
                  <input
                    type="radio"
                    id="role-instructor"
                    name="accountType"
                    value="instructor"
                    checked={accountType === 'instructor'}
                    onChange={() => handleRoleChange('instructor')}
                    className="sr-only"
                  />
                  <div className="flex items-center justify-between">
                    <span className="w-9 h-9 rounded-md bg-surface-elevated text-secondary flex items-center justify-center">
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        co_present
                      </span>
                    </span>
                    {accountType === 'instructor' && (
                      <span className="material-symbols-outlined text-[18px] text-highlight" aria-hidden="true">
                        check_circle
                      </span>
                    )}
                  </div>
                  <span className="font-label text-label-lg text-on-surface">Instructor</span>
                  <span className="font-body text-body-sm text-on-surface-muted">
                    Create courses, manage students, and evaluate learning outcomes.
                  </span>
                </label>

                {/* Institution */}
                <label
                  htmlFor="role-institution"
                  className={`relative rounded-lg border-2 p-4 flex flex-col gap-2 cursor-pointer transition-colors duration-150 focus-within:ring-2 focus-within:ring-highlight ${
                    accountType === 'institution'
                      ? 'bg-primary/15 border-primary'
                      : 'bg-surface-card border-outline hover:border-highlight/60'
                  }`}
                >
                  <input
                    type="radio"
                    id="role-institution"
                    name="accountType"
                    value="institution"
                    checked={accountType === 'institution'}
                    onChange={() => handleRoleChange('institution')}
                    className="sr-only"
                  />
                  <div className="flex items-center justify-between">
                    <span className="w-9 h-9 rounded-md bg-surface-elevated text-highlight flex items-center justify-center">
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        apartment
                      </span>
                    </span>
                    {accountType === 'institution' && (
                      <span className="material-symbols-outlined text-[18px] text-highlight" aria-hidden="true">
                        check_circle
                      </span>
                    )}
                  </div>
                  <span className="font-label text-label-lg text-on-surface">Institution</span>
                  <span className="font-body text-body-sm text-on-surface-muted">
                    Manage educational programs, users, and institutional learning activities.
                  </span>
                </label>
              </div>
              {errors.accountType && (
                <p role="alert" className="font-body text-body-sm text-error">
                  {errors.accountType}
                </p>
              )}
            </fieldset>

            {/* 2. Form Fields */}
            <div className="flex flex-col gap-4">
              {/* Full Name */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="fullName" className="font-label text-label-lg text-on-surface">
                  Full Name
                </label>
                <div className="relative">
                  <span
                    className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  >
                    person
                  </span>
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    placeholder="Maya Chen"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
                    }}
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-md transition-colors duration-150"
                  />
                </div>
                {errors.fullName && (
                  <p role="alert" className="font-body text-body-sm text-error">
                    {errors.fullName}
                  </p>
                )}
              </div>

              {/* Email Address */}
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
                    placeholder="maya.chen@university.edu"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                    required
                    className="w-full pl-10 pr-4 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-md transition-colors duration-150"
                  />
                </div>
                {errors.email && (
                  <p role="alert" className="font-body text-body-sm text-error">
                    {errors.email}
                  </p>
                )}
              </div>

              {/* Conditional Professional Fields */}
              {accountType === 'professional' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-lg bg-surface-card/70 border border-outline">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="jobTitle" className="font-label text-label-lg text-on-surface">
                      Job Title <span className="font-body text-body-sm text-on-surface-muted">(Optional)</span>
                    </label>
                    <div className="relative">
                      <span
                        className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      >
                        badge
                      </span>
                      <input
                        id="jobTitle"
                        name="jobTitle"
                        type="text"
                        placeholder="Senior Product Engineer"
                        value={jobTitle}
                        onChange={(e) => setJobTitle(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-md bg-surface-elevated border border-outline text-on-surface placeholder:text-on-surface-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-md transition-colors duration-150"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="companyName" className="font-label text-label-lg text-on-surface">
                      Company <span className="font-body text-body-sm text-on-surface-muted">(Optional)</span>
                    </label>
                    <div className="relative">
                      <span
                        className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      >
                        work
                      </span>
                      <input
                        id="companyName"
                        name="companyName"
                        type="text"
                        placeholder="Northstar Systems"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-md bg-surface-elevated border border-outline text-on-surface placeholder:text-on-surface-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-md transition-colors duration-150"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Conditional Institution Fields */}
              {accountType === 'institution' && (
                <div className="flex flex-col gap-4 p-4 rounded-lg bg-surface-card/70 border border-outline">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="institutionName" className="font-label text-label-lg text-on-surface">
                      Institution Name
                    </label>
                    <div className="relative">
                      <span
                        className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      >
                        apartment
                      </span>
                      <input
                        id="institutionName"
                        name="institutionName"
                        type="text"
                        placeholder="Pacific Institute of Technology"
                        value={institutionName}
                        onChange={(e) => {
                          setInstitutionName(e.target.value);
                          if (errors.institutionName) {
                            setErrors((prev) => ({ ...prev, institutionName: undefined }));
                          }
                        }}
                        required
                        className="w-full pl-10 pr-4 py-2.5 rounded-md bg-surface-elevated border border-outline text-on-surface placeholder:text-on-surface-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-md transition-colors duration-150"
                      />
                    </div>
                    {errors.institutionName && (
                      <p role="alert" className="font-body text-body-sm text-error">
                        {errors.institutionName}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="orgEmail" className="font-label text-label-lg text-on-surface">
                      Organization Email <span className="font-body text-body-sm text-on-surface-muted">(Optional)</span>
                    </label>
                    <div className="relative">
                      <span
                        className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      >
                        domain
                      </span>
                      <input
                        id="orgEmail"
                        name="orgEmail"
                        type="email"
                        placeholder="admin@institution.edu"
                        value={orgEmail}
                        onChange={(e) => {
                          setOrgEmail(e.target.value);
                          if (errors.orgEmail) setErrors((prev) => ({ ...prev, orgEmail: undefined }));
                        }}
                        className="w-full pl-10 pr-4 py-2.5 rounded-md bg-surface-elevated border border-outline text-on-surface placeholder:text-on-surface-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-md transition-colors duration-150"
                      />
                    </div>
                    {errors.orgEmail && (
                      <p role="alert" className="font-body text-body-sm text-error">
                        {errors.orgEmail}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Password */}
              <div className="flex flex-col gap-2">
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
                    autoComplete="new-password"
                    placeholder="Create a strong password"
                    value={password}
                    onChange={(e) => handlePasswordChange(e.target.value)}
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

                {/* Strength Bar & Requirements */}
                <div className="flex flex-col gap-2 pt-0.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex-1 grid grid-cols-4 gap-1.5">
                      {[0, 1, 2, 3].map((idx) => (
                        <div
                          key={idx}
                          className={`h-1.5 rounded-full transition-colors duration-150 ${
                            password.length > 0 && idx < pwChecks.score
                              ? strengthColors[pwChecks.score - 1]
                              : 'bg-outline'
                          }`}
                        />
                      ))}
                    </div>
                    <span
                      className={`font-label text-label-md ${
                        password.length === 0
                          ? 'text-on-surface-muted'
                          : pwChecks.score >= 3
                          ? 'text-secondary'
                          : 'text-warning'
                      }`}
                    >
                      {password.length === 0
                        ? 'Password strength'
                        : strengthLabels[Math.max(0, pwChecks.score - 1)]}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-body text-body-sm">
                    <span
                      className={`inline-flex items-center gap-1.5 ${
                        pwChecks.len ? 'text-secondary' : 'text-on-surface-muted'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        {pwChecks.len ? 'check_circle' : 'radio_button_unchecked'}
                      </span>
                      8+ characters
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 ${
                        pwChecks.upper ? 'text-secondary' : 'text-on-surface-muted'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        {pwChecks.upper ? 'check_circle' : 'radio_button_unchecked'}
                      </span>
                      Uppercase letter
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 ${
                        pwChecks.num ? 'text-secondary' : 'text-on-surface-muted'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        {pwChecks.num ? 'check_circle' : 'radio_button_unchecked'}
                      </span>
                      Number
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 ${
                        pwChecks.sym ? 'text-secondary' : 'text-on-surface-muted'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        {pwChecks.sym ? 'check_circle' : 'radio_button_unchecked'}
                      </span>
                      Special character
                    </span>
                  </div>
                </div>
                {errors.password && (
                  <p role="alert" className="font-body text-body-sm text-error">
                    {errors.password}
                  </p>
                )}
              </div>

              {/* Confirm Password */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="confirmPassword" className="font-label text-label-lg text-on-surface">
                  Confirm Password
                </label>
                <div className="relative">
                  <span
                    className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  >
                    lock
                  </span>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    value={confirmPassword}
                    onChange={(e) => handleConfirmChange(e.target.value)}
                    required
                    className="w-full pl-10 pr-11 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-md transition-colors duration-150"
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
                {errors.confirmPassword && (
                  <p role="alert" className="font-body text-body-sm text-error">
                    {errors.confirmPassword}
                  </p>
                )}
              </div>
            </div>

            {/* 3. Account Agreement */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label htmlFor="termsAccepted" className="inline-flex items-start gap-3 cursor-pointer">
                  <input
                    id="termsAccepted"
                    name="termsAccepted"
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => {
                      setTermsAccepted(e.target.checked);
                      if (errors.termsAccepted) setErrors((prev) => ({ ...prev, termsAccepted: undefined }));
                    }}
                    required
                    className="mt-0.5 w-4 h-4 rounded-sm bg-surface-card border-outline text-primary focus:ring-primary focus:ring-offset-surface accent-[#7047FF]"
                  />
                  <span className="font-body text-body-sm text-on-surface-muted">
                    I agree to the{' '}
                    <button
                      type="button"
                      onClick={() => onOpenLegal('terms')}
                      className="text-highlight underline hover:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm cursor-pointer"
                    >
                      Terms of Service
                    </button>{' '}
                    and{' '}
                    <button
                      type="button"
                      onClick={() => onOpenLegal('privacy')}
                      className="text-highlight underline hover:text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm cursor-pointer"
                    >
                      Privacy Policy
                    </button>
                    .
                  </span>
                </label>
                {errors.termsAccepted && (
                  <p role="alert" className="font-body text-body-sm text-error pl-7">
                    {errors.termsAccepted}
                  </p>
                )}
              </div>

              <label htmlFor="marketingOptIn" className="inline-flex items-start gap-3 cursor-pointer">
                <input
                  id="marketingOptIn"
                  name="marketingOptIn"
                  type="checkbox"
                  checked={marketingOptIn}
                  onChange={(e) => setMarketingOptIn(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded-sm bg-surface-card border-outline text-primary focus:ring-primary focus:ring-offset-surface accent-[#7047FF]"
                />
                <span className="font-body text-body-sm text-on-surface-muted">
                  Send me product updates and learning resources.
                </span>
              </label>
            </div>

            {/* 4. Primary Actions */}
            <div className="flex flex-col gap-4 pt-1">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-highlight transition-colors duration-150 shadow-lg shadow-primary/25 cursor-pointer"
              >
                {isSubmitting && (
                  <span
                    className="w-4 h-4 border-2 border-on-primary/30 border-t-on-primary rounded-full animate-spin"
                    aria-hidden="true"
                  />
                )}
                <span className="font-label text-label-lg">
                  {isSubmitting ? 'Creating Account...' : 'Create Account'}
                </span>
              </button>

              <p className="text-center font-body text-body-sm text-on-surface-muted">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="font-label text-label-lg text-highlight hover:text-secondary underline ml-1 cursor-pointer"
                >
                  Log In
                </button>
              </p>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};
