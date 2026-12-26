import './globals.css';
import { Toaster } from '@/components/ui/toaster';
import { VideoPlayerProvider } from '@/context/video-provider';
import { FirebaseClientProvider } from '@/firebase/client-provider';
import { Metadata, Viewport } from 'next';
import { ClientShell } from '@/components/layout/client-shell';
import { PwaRegister } from '@/components/layout/pwa-register';
import { SplashScreen } from '@/components/layout/splash-screen';

export const metadata: Metadata = {
  title: {
    default: "CINEVEXIA | Where Movies Come Alive",
    template: "%s | CINEVEXIA",
  },
  description: "Discover and stream OTT movies and TV shows with IMDb and Rotten Tomatoes ratings on CINEVEXIA.",
  applicationName: "CINEVEXIA",
  openGraph: {
    type: "website",
    siteName: "CINEVEXIA",
    title: "CINEVEXIA | Where Movies Come Alive",
    description: "Discover and stream OTT movies and TV shows with IMDb and Rotten Tomatoes ratings.",
  },
  twitter: {
    card: "summary_large_image",
    title: "CINEVEXIA | Where Movies Come Alive",
    description: "Discover and stream OTT movies and TV shows with IMDb and Rotten Tomatoes ratings.",
  },
  icons: {
    icon: [
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { url: '/cinevexia-logo.svg', type: 'image/svg+xml' },
    ],
    apple: '/icon-192.png',
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
  themeColor: "#000000",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://image.tmdb.org" />
        <link rel="preconnect" href="https://cinesrc.st" />
        <link rel="preconnect" href="https://vidsrc.sbs" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700;900&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=PT+Sans:wght@400;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased selection:bg-[#e50914]/40 overflow-x-hidden bg-black">
          <PwaRegister />
          <SplashScreen />
          <FirebaseClientProvider>
            <VideoPlayerProvider>
                <ClientShell>{children}</ClientShell>
                <Toaster />
            </VideoPlayerProvider>
          </FirebaseClientProvider>
      </body>
    </html>
  );
}
