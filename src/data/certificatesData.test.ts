import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INITIAL_CERTIFICATES,
  PENDING_CERTIFICATE_COURSES,
  buildCertificateDocumentText,
  buildVerificationUrl,
  computeCertificateMetrics,
  filterAndSortCertificates,
} from './certificatesData.ts';

test('filterAndSortCertificates filters by search query, category, status, and quick filter', () => {
  const byId = filterAndSortCertificates(INITIAL_CERTIFICATES, {
    query: '8412',
    category: 'all',
    status: 'all',
    quickFilter: 'all',
    sortBy: 'newest',
  });
  assert.equal(byId.length, 1);
  assert.equal(byId[0].title, 'Python Programming Fundamentals');

  const verifiedRecent = filterAndSortCertificates(INITIAL_CERTIFICATES, {
    query: '',
    category: 'all',
    status: 'verified',
    quickFilter: 'recent',
    sortBy: 'oldest',
  });
  assert.equal(verifiedRecent.length, 2);
  assert.equal(verifiedRecent[0].id, 'EDV-MLI-2026-5190');
  assert.equal(verifiedRecent[1].id, 'EDV-PYF-2026-8412');
});

test('filterAndSortCertificates sorts alphabetically by title', () => {
  const alpha = filterAndSortCertificates(INITIAL_CERTIFICATES, {
    query: '',
    category: 'all',
    status: 'all',
    quickFilter: 'all',
    sortBy: 'alpha',
  });
  assert.equal(alpha[0].title, 'Database Management Systems');
  assert.equal(alpha[alpha.length - 1].title, 'Software Engineering Essentials');
});

test('computeCertificateMetrics accurately counts earned, verified, pending, and revoked records', () => {
  const metrics = computeCertificateMetrics(INITIAL_CERTIFICATES, PENDING_CERTIFICATE_COURSES);
  assert.equal(metrics.earnedTotal, 4);
  assert.equal(metrics.verifiedCount, 2);
  assert.equal(metrics.pendingVerificationCount, 1);
  assert.equal(metrics.revokedCount, 1);
  assert.equal(metrics.pendingCoursesCount, 2);
});

test('buildVerificationUrl and buildCertificateDocumentText produce authoritative record metadata', () => {
  const sample = INITIAL_CERTIFICATES[0];
  assert.equal(
    buildVerificationUrl(sample.id),
    'https://verify.edvoskill.example/cert/EDV-PYF-2026-8412'
  );
  const doc = buildCertificateDocumentText(sample);
  assert.ok(doc.includes('Python Programming Fundamentals'));
  assert.ok(doc.includes('EDV-PYF-2026-8412'));
  assert.ok(doc.includes('Dr. Elena Ross'));
});
