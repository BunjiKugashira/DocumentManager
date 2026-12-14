import "./globals.css";

import type { Metadata } from "next";
import type { ReactNode } from "react";

/** Metadata for the application. */
export const metadata: Metadata = {
  description: "AI-assisted document scanning and archive management.",
  title: "AI-Assisted Scanner",
};

/**
 * Wraps every page in the document structure.
 *
 * @param children - The page content.
 * @returns The HTML document.
 */
export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
