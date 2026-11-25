import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Soft Motive — Contract signing',
  description: 'Prepare and securely collect digital contract signatures.',
  icons: {
    icon: '/favicon.jpeg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
