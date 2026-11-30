import type { Metadata } from "next";
import "./globals.css";
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";
import { LoadingProvider } from "@/components/providers/loading-provider";
import { GlobalLoading } from "@/components/global-loading";
import { NavigationHandler } from "@/components/navigation-handler";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

export const metadata: Metadata = {
  title: "Market Makers Incorporation",
  description: "Professional algo-trading solutions and MT5 Expert Advisors",
  icons: {
    icon: '/market-makers-logo-white.png',
    shortcut: '/market-makers-logo-white.png',
    apple: '/market-makers-logo-white.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={cn("font-sans", geist.variable)}>
      <body>
        <LoadingProvider>
          <NavigationHandler />
          <GlobalLoading />
          {children}
        </LoadingProvider>
      </body>
    </html>
  );
}
