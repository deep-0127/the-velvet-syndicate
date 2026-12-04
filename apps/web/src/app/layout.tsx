import type { Metadata, Viewport } from 'next';
import { Bodoni_Moda, IBM_Plex_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const bodoniModa = Bodoni_Moda({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'The Velvet Syndicate — Nocturnal Social Deduction',
  description:
    'Stage high-tension Mafia nights for 4 to 20 guests — live on every phone via QR or offline from a single host device.',
};

export const viewport: Viewport = {
  themeColor: '#070708',
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${bodoniModa.variable} ${plusJakartaSans.variable} ${ibmPlexMono.variable} dark scroll-smooth`}
    >
      <body className="bg-[#070708] text-[#F0ECE4] font-sans antialiased selection:bg-[#A61C26] selection:text-[#F0ECE4] overflow-x-clip">
        {children}
      </body>
    </html>
  );
}
