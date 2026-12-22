import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Manager Studio Sign In · fitte',
  description: 'Authorized manager access portal for fitte — She’s That Girl Co.',
};

export default function StudioLoginLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
