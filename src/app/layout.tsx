import type { Metadata } from 'next';
import './globals.css';
import { AppShell } from '@/components/shared/AppShell';

export const metadata: Metadata = {
  title: 'DealerWish - Vehicle Wishlist System',
  description: 'Modern dealership CRM for managing vehicle wishlists and customer matches',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-slate-950 text-gray-100 font-sans">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
