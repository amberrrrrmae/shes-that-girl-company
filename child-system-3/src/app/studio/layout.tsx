import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'The Cube · fitte Studio',
  description: 'Manager analytics, OLAP multi-dimensional engine, inventory, and order operations.',
};

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
