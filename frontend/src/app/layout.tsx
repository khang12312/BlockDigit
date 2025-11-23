import type { Metadata } from 'next';
// import { Inter } from 'next/font/google' // Commented out due to network issues;
import './globals.css';
import { Providers } from './providers';
import { Toaster } from 'react-hot-toast';
import { ThemeToggleButton } from '@/components/layout/ThemeToggleButton';
import { GlobalQRScanner } from '@/components/qr/GlobalQRScanner';
import { UserProfileButton } from '@/components/layout/UserProfileButton';
import { ConditionalAnnouncementBanner } from '@/components/layout/ConditionalAnnouncementBanner';
import { CryptoPriceTicker } from '@/components/layout/CryptoPriceTicker';

// const inter = Inter({ subsets: ['latin'] }); // Commented out due to network issues

export const metadata: Metadata = {
  title: 'Block Digit Wallet - Hybrid Web3 Fintech Platform',
  description: 'Experience the future of digital finance with our hybrid Web3 platform combining crypto wallet, simulated mining, and referral rewards.',
  keywords: 'crypto wallet, web3, mining, referral, blockchain, USDT, ethereum',
  authors: [{ name: 'Block Digit Team' }],
  creator: 'Block Digit',
  publisher: 'Block Digit',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  openGraph: {
    title: 'Block Digit Wallet',
    description: 'Hybrid Web3 Fintech Platform',
    url: '/',
    siteName: 'Block Digit Wallet',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'Block Digit Wallet',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Block Digit Wallet',
    description: 'Hybrid Web3 Fintech Platform',
    images: ['/og-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: 'your-google-verification-code',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#1e40af" />
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  const theme = localStorage.getItem('theme') || 'light';
                  document.documentElement.classList.remove('light', 'dark');
                  // Only add 'dark' class for dark mode, leave empty for light mode
                  if (theme === 'dark') {
                    document.documentElement.classList.add('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="font-sans antialiased">
        <Providers>
          <ThemeToggleButton />
          <CryptoPriceTicker />
          <ConditionalAnnouncementBanner />
          <div className="min-h-screen bg-white dark:bg-[#0B0F1C] transition-colors duration-300">
            {children}
          </div>
          <GlobalQRScanner />
          <UserProfileButton />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#1e293b',
                color: '#f1f5f9',
                border: '1px solid #334155'
              }
            }}
          />
        </Providers>
      </body>
    </html>
  );
}
