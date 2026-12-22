import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Reset Password · fitte',
  description: 'Request a password reset link for your fitte account.',
};

export default function ForgotPasswordLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
