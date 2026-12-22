import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Two-Factor Authentication · fitte',
  description: 'Enter your six-digit verification code to access your account.',
};

export default function MfaLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
