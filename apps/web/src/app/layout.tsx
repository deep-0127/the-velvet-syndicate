import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'THE VELVET SYNDICATE — A Game of Deceit',
  description:
    'An invitation to belong. A temptation to betray. Atmospheric Private Members’ Club Noir social deduction web application.',
};

export const viewport: Viewport = {
  themeColor: '#0E0D0B',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#0E0D0B] text-[#E0C097] velvet-surface selection:bg-[#8F2426]/60 selection:text-[#E0C097]">
        {children}
      </body>
    </html>
  );
}
