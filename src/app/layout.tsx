import type { Metadata, Viewport } from "next";
import "@fontsource-variable/public-sans/wght.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import { PwaRegister } from "@/components/shared/PwaRegister";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Wayfind",
    template: "%s | Wayfind",
  },
  description: "Humanitarian shelter and case-records management application.",
  applicationName: "Wayfind",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Wayfind",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icons/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/icons/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/favicon.ico", type: "image/x-icon" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#F1EFE9",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
