import React, { useEffect, useState } from 'react';
import { buildVerificationUrl } from '../../data/certificatesData';
import {
  CertificateVerificationStatus,
  IssuedCertificate,
} from '../../types/edvoskill';

export const STATUS_DISPLAY_MAP: Record<
  CertificateVerificationStatus,
  {
    label: string;
    icon: string;
    textClass: string;
    borderClass: string;
    sheetBadgeClass: string;
    note: string;
  }
> = {
  verified: {
    label: 'Verified',
    icon: 'verified',
    textClass: 'text-success',
    borderClass: 'border-success/40 bg-success/10',
    sheetBadgeClass: 'bg-success/15 text-on-success',
    note: 'Document availability is separate from official status. Confirmed as officially issued by EdvoSkill Certificate Service.',
  },
  pending: {
    label: 'Verification Pending',
    icon: 'schedule',
    textClass: 'text-warning',
    borderClass: 'border-warning/40 bg-warning/10',
    sheetBadgeClass: 'bg-warning/20 text-on-warning',
    note: 'Authoritative verification is currently pending final registrar confirmation.',
  },
  revoked: {
    label: 'Revoked',
    icon: 'cancel',
    textClass: 'text-error',
    borderClass: 'border-error/50 bg-error/10',
    sheetBadgeClass: 'bg-error/15 text-error',
    note: 'This certificate has been revoked by the issuing authority and is no longer valid.',
  },
  unavailable: {
    label: 'Verification Unavailable',
    icon: 'help_outline',
    textClass: 'text-on-surface-muted',
    borderClass: 'border-outline bg-surface-elevated',
    sheetBadgeClass: 'bg-surface-elevated text-on-surface',
    note: 'Verification service is temporarily unavailable. Official status cannot be confirmed right now.',
  },
};

interface CertificateDetailModalProps {
  certificate: IssuedCertificate | null;
  onClose: () => void;
  onDownload: (certificate: IssuedCertificate) => void;
  onOpenShare: (certificate: IssuedCertificate) => void;
  onAnnounce: (message: string) => void;
}

export const CertificateDetailModal: React.FC<CertificateDetailModalProps> = ({
  certificate,
  onClose,
  onDownload,
  onOpenShare,
  onAnnounce,
}) => {
  const [zoom, setZoom] = useState<number>(1);
  const [verifyStatus, setVerifyStatus] = useState<CertificateVerificationStatus>('verified');
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!certificate) return;
    setZoom(1);
    setVerifyStatus(certificate.status);
    setActionFeedback(null);
  }, [certificate]);

  useEffect(() => {
    if (!certificate) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [certificate, onClose]);

  if (!certificate) return null;

  const verifyMeta = STATUS_DISPLAY_MAP[verifyStatus];
  const verifyUrl = buildVerificationUrl(certificate.id);

  const handleCopyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(verifyUrl).catch(() => {});
    }
    setActionFeedback('Verification link copied to clipboard.');
    onAnnounce('Verification link copied to clipboard.');
  };

  const handlePrint = () => {
    setActionFeedback(`Print view prepared for ${certificate.title}.`);
    onAnnounce(`Print layout prepared for ${certificate.title}`);
  };

  const handleVerifyCheck = () => {
    setActionFeedback(`Authoritative record checked: ${verifyMeta.label}.`);
    onAnnounce(`Certificate verification status checked: ${verifyMeta.label}`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
      className="fixed inset-0 z-50 bg-background/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl rounded-xl bg-surface border border-outline shadow-2xl overflow-hidden my-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-surface-card border-b border-outline flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="material-symbols-outlined text-[22px] text-highlight shrink-0" aria-hidden="true">
              workspace_premium
            </span>
            <div className="min-w-0">
              <h2 id="detail-modal-title" className="font-headline text-headline-sm text-on-surface truncate">
                {certificate.title}
              </h2>
              <p className="font-label text-label-md text-on-surface-muted tabular-nums">
                ID: {certificate.id}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="hidden sm:flex items-center gap-1 rounded-DEFAULT bg-surface border border-outline p-1"
              role="group"
              aria-label="Certificate preview zoom"
            >
              {[0.9, 1, 1.08].map((level) => {
                const active = zoom === level;
                return (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setZoom(level)}
                    className={`px-2 py-1 rounded-sm font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface-muted hover:text-on-surface'
                    }`}
                  >
                    {Math.round(level * 100)}%
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              aria-label="Close certificate details"
              onClick={onClose}
              className="inline-flex items-center justify-center w-9 h-9 rounded-DEFAULT bg-surface border border-outline text-on-surface-muted hover:text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 overflow-y-auto max-h-[82vh]">
          {/* Left Formal Certificate Preview */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            <div className="rounded-lg bg-background border border-outline p-5 sm:p-8 flex items-center justify-center overflow-hidden">
              <div
                style={{ transform: `scale(${zoom})` }}
                className="w-full max-w-lg sm:aspect-[1.414/1] rounded-md bg-on-background text-background p-5 sm:p-7 border-2 border-primary/40 flex flex-col justify-between transition-transform duration-state-change"
              >
                <div className="border border-background/15 rounded-sm p-4 sm:p-5 h-full flex flex-col justify-between gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-DEFAULT bg-primary text-on-primary flex items-center justify-center font-headline text-label-lg shrink-0">
                        E
                      </span>
                      <div>
                        <p className="font-headline text-label-lg text-background leading-none">EdvoSkill</p>
                        <p className="font-label text-label-sm text-background/60">Velnix Solutions</p>
                      </div>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-sm font-label text-label-sm whitespace-nowrap shrink-0 ${verifyMeta.sheetBadgeClass}`}>
                      {verifyMeta.label}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1.5 my-auto">
                    <p className="font-label text-label-md text-primary">Certificate of Completion</p>
                    <p className="font-body text-body-sm text-background/70">This certifies that</p>
                    <p className="font-headline text-headline-md text-background">{certificate.recipient}</p>
                    <p className="font-body text-body-sm text-background/70">
                      has successfully completed all required coursework and assessments for
                    </p>
                    <p className="font-headline text-headline-sm text-primary text-balance">
                      {certificate.title}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-background/15 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="font-label text-label-sm text-background/60">Authorized Instructor</p>
                      <p className="font-label text-label-md text-background">{certificate.instructor}</p>
                    </div>
                    <div>
                      <p className="font-label text-label-sm text-background/60">Issue Date</p>
                      <p className="font-label text-label-md text-background tabular-nums">
                        {certificate.issueDate}
                      </p>
                    </div>
                    <div>
                      <p className="font-label text-label-sm text-background/60">Certificate ID</p>
                      <p className="font-label text-label-sm text-background tabular-nums">{certificate.id}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDownload(certificate);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  download
                </span>
                <span>Download PDF</span>
              </button>
              <button
                type="button"
                disabled={verifyStatus !== 'verified'}
                onClick={() => {
                  onClose();
                  onOpenShare(certificate);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated disabled:opacity-50 disabled:cursor-not-allowed font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  share
                </span>
                <span>Share Certificate</span>
              </button>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  link
                </span>
                <span>Copy Verification Link</span>
              </button>
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  print
                </span>
                <span>Print</span>
              </button>
            </div>

            {actionFeedback && (
              <p role="status" className="font-label text-label-md text-secondary">
                {actionFeedback}
              </p>
            )}
          </div>

          {/* Right Certificate Information & Authoritative Verification */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <div className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-3.5">
              <h3 className="font-headline text-headline-sm text-on-surface">Certificate Information</h3>
              <dl className="flex flex-col gap-2.5 font-body text-body-sm">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-subtle">
                  <dt className="text-on-surface-muted">Recipient</dt>
                  <dd className="text-on-surface font-label text-label-md">{certificate.recipient}</dd>
                </div>
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-subtle">
                  <dt className="text-on-surface-muted">Course</dt>
                  <dd className="text-on-surface font-label text-label-md text-right">{certificate.title}</dd>
                </div>
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-subtle">
                  <dt className="text-on-surface-muted">Issuer</dt>
                  <dd className="text-on-surface font-label text-label-md">{certificate.issuer}</dd>
                </div>
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-subtle">
                  <dt className="text-on-surface-muted">Issue Date</dt>
                  <dd className="text-on-surface font-label text-label-md tabular-nums">
                    {certificate.issueDate}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-on-surface-muted">Completion Hours</dt>
                  <dd className="text-on-surface font-label text-label-md tabular-nums">
                    {certificate.hoursLabel}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-headline text-headline-sm text-on-surface">Verification</h3>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm border font-label text-label-md whitespace-nowrap shrink-0 ${verifyMeta.borderClass} ${verifyMeta.textClass}`}
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    {verifyMeta.icon}
                  </span>
                  <span>{verifyMeta.label}</span>
                </span>
              </div>

              <p className="font-body text-body-sm text-on-surface-muted text-pretty">
                {verifyMeta.note}
              </p>

              <div className="rounded-md bg-surface border border-outline-subtle p-3 flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-surface-muted">Verification URL</span>
                <span className="font-label text-label-md text-secondary break-all">{verifyUrl}</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleVerifyCheck}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-DEFAULT bg-surface-elevated border border-outline text-on-surface hover:border-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    verified_user
                  </span>
                  <span>Verify Certificate</span>
                </button>
                <select
                  aria-label="Preview verification status"
                  value={verifyStatus}
                  onChange={(e) => setVerifyStatus(e.target.value as CertificateVerificationStatus)}
                  className="px-2.5 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface-muted font-label text-label-md focus:border-primary focus:outline-none"
                >
                  <option value="verified">Status: Verified</option>
                  <option value="pending">Status: Verification Pending</option>
                  <option value="revoked">Status: Revoked</option>
                  <option value="unavailable">Status: Unavailable</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ShareCertificateModalProps {
  certificate: IssuedCertificate | null;
  onClose: () => void;
  onAnnounce: (message: string) => void;
}

export const ShareCertificateModal: React.FC<ShareCertificateModalProps> = ({
  certificate,
  onClose,
  onAnnounce,
}) => {
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setFeedback(null);
  }, [certificate]);

  useEffect(() => {
    if (!certificate) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [certificate, onClose]);

  if (!certificate) return null;

  const shareUrl = buildVerificationUrl(certificate.id);

  const handleCopy = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl).catch(() => {});
    }
    setFeedback('Verification link copied to clipboard.');
    onAnnounce('Shareable verification link copied.');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      className="fixed inset-0 z-50 bg-background/85 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl bg-surface border border-outline shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-surface-card border-b border-outline flex items-center justify-between gap-4">
          <h2 id="share-modal-title" className="font-headline text-headline-sm text-on-surface">
            Share Certificate
          </h2>
          <button
            type="button"
            aria-label="Close share dialog"
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 rounded-DEFAULT bg-surface border border-outline text-on-surface-muted hover:text-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="p-6 flex flex-col gap-5">
          <div className="rounded-md bg-surface-card border border-outline p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-label text-label-lg text-on-surface truncate">{certificate.title}</p>
              <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                {certificate.recipient} · {certificate.id}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-success font-label text-label-md whitespace-nowrap shrink-0">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                public
              </span>
              <span>Publicly Verifiable</span>
            </span>
          </div>

          <div className="rounded-md bg-surface-card border border-outline-subtle p-3.5 flex items-start gap-2.5">
            <span className="material-symbols-outlined text-[18px] text-secondary shrink-0 mt-0.5" aria-hidden="true">
              shield
            </span>
            <p className="font-body text-body-sm text-on-surface-muted text-pretty">
              Only approved public certificate fields (recipient name, course title, issue date, and verification ID) are visible via this link. Private student records remain protected.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="share-url-input" className="font-label text-label-md text-on-surface">
              Shareable Verification URL
            </label>
            <div className="flex items-center gap-2">
              <input
                id="share-url-input"
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 min-w-0 px-3 py-2 rounded-DEFAULT bg-surface-card border border-outline text-on-surface font-label text-label-md focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="px-4 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90"
              >
                Copy Link
              </button>
            </div>
            {feedback && (
              <p role="status" className="font-label text-label-md text-success">
                {feedback}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-outline-subtle">
            <button
              type="button"
              onClick={() => {
                setFeedback(`Prepared ${certificate.title} credential entry for LinkedIn.`);
                onAnnounce('Prepared certificate share for LinkedIn.');
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-DEFAULT bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                badge
              </span>
              <span>Add to LinkedIn</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setFeedback(`Prepared email share containing verification link for ${certificate.id}.`);
                onAnnounce('Prepared certificate share via Email.');
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-DEFAULT bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px] text-highlight" aria-hidden="true">
                mail
              </span>
              <span>Share via Email</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
