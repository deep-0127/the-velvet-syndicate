import type { Metadata, Viewport } from 'next';
import { EB_Garamond, Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { UndoToastProvider } from '@/components/UndoToastProvider';
import { CommandMenu } from '@/components/CommandMenu';

const ebGaramond = EB_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-garamond',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://www.thevelvetsyndicate.app'),
  title: 'THE VELVET SYNDICATE — A Game of Deceit',
  description:
    'Every seat at the table holds a secret. Every alibi has a crack. Social deduction for party organizers, game hosts, and large groups.',
  openGraph: {
    title: 'THE VELVET SYNDICATE — A Game of Deceit',
    description: 'Every seat at the table holds a secret. Every alibi has a crack.',
    url: 'https://www.thevelvetsyndicate.app',
    siteName: 'The Velvet Syndicate',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'THE VELVET SYNDICATE — A Game of Deceit',
    description: 'Every seat at the table holds a secret. Every alibi has a crack.',
  },
};

export const viewport: Viewport = {
  themeColor: '#110D0D',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`dark ${ebGaramond.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#171212] text-[#EAE0E0] velvet-surface selection:bg-[#7E191B] selection:text-[#F5E1BE]">
        <UndoToastProvider>
          {children}
          <CommandMenu />
        </UndoToastProvider>
      </body>
    </html>
  );
}
