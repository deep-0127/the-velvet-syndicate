import type { Metadata } from 'next';
import './globals.css';
import { UndoToastProvider } from '@/components/UndoToastProvider';
import { CommandMenu } from '@/components/CommandMenu';

export const metadata: Metadata = {
  title: 'The Velvet Syndicate · Theatrical Social Deduction After Dark',
  description:
    'An invitation to belong. A temptation to betray. Stage social deduction nights for 4 to 20 guests live on every phone via QR or offline from a single host device.',
  openGraph: {
    title: 'The Velvet Syndicate · Theatrical Social Deduction After Dark',
    description:
      'Stage social deduction nights for 4 to 20 guests live on every phone via QR or offline from a single host device.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className="dark scroll-smooth"
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400..700;1,6..96,400..700&family=IBM+Plex+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        suppressHydrationWarning
        className="bg-[#070708] text-[#F0ECE4] font-sans antialiased selection:bg-[#A61C26] selection:text-[#F0ECE4] overflow-x-hidden"
      >
        <UndoToastProvider>
          {children}
          <CommandMenu />
        </UndoToastProvider>
      </body>
    </html>
  );
}
