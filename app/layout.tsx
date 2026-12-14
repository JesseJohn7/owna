import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Owna: own what you use",
  description: "Turn the brands you use into a tokenized stock basket, priced in naira.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;800&family=Figtree:wght@400;600&display=swap" />
      </head>
      <body className="bg-mint font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
