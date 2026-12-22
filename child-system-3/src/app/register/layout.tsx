import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Create Account · fitte',
  description: 'Create a personal account to track orders and save boutique pieces.',
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
