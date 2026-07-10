import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Shell } from "@/components/layout/shell";
import { WebSocketProvider } from "@/lib/use-websocket";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.DASHBOARD_URL ?? "http://localhost:5678"),
  title: "Agents-Status - Observability Platform",
  description: "Local-first monitoring and observability for AI coding agents",
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
  openGraph: {
    title: "Agents-Status",
    description: "Local-first monitoring and observability for AI coding agents",
    images: "/logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="bg-[#060a13] text-text-primary antialiased">
        <WebSocketProvider>
          <Shell>{children}</Shell>
        </WebSocketProvider>
      </body>
    </html>
  );
}
