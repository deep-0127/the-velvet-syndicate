import type { Metadata, Viewport } from 'next';
import { Cinzel, Cormorant_Garamond, Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { UndoToastProvider } from '@/components/UndoToastProvider';
import { CommandMenu } from '@/components/CommandMenu';

const cinzel = Cinzel({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-cinzel',
  display: 'swap',
});

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-cormorant',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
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
    'An invitation to belong. A temptation to betray. Private Members’ Club Noir social deduction for parties, hosts, and large groups.',
  openGraph: {
    title: 'THE VELVET SYNDICATE — A Game of Deceit',
    description: 'An invitation to belong. A temptation to betray.',
    url: 'https://www.thevelvetsyndicate.app',
    siteName: 'The Velvet Syndicate',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'THE VELVET SYNDICATE — A Game of Deceit',
    description: 'An invitation to belong. A temptation to betray.',
  },
};

export const viewport: Viewport = {
  themeColor: '#070606',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`dark ${cinzel.variable} ${cormorant.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#070606] text-[#E0C097] velvet-surface selection:bg-[#8F2426]/70 selection:text-[#F3DDBB]">
        <UndoToastProvider>
          {children}
          <CommandMenu />
        </UndoToastProvider>
      </body>
    </html>
  );
}
