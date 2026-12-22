import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign In · fitte',
  description: 'Sign in to your fitte account to view orders and manage your saved wardrobe.',
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
