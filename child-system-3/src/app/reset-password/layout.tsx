import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Set New Password · fitte',
  description: 'Choose a new password for your fitte account.',
};

export default function ResetPasswordLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
