// app/layout.js
import "./globals.css";
import Providers from "@/components/Providers";

export const metadata = {
  title: "BharatScreen — AI Indian Stock Screener",
  description: "AI-powered NSE/BSE stock screener with live Nifty 50, Midcap & Smallcap signals",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="true" />
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-[#0a0d0f] text-white min-h-screen"><Providers>{children}</Providers></body>
    </html>
  );
}
