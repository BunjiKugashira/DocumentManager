import "./globals.css";

import type { Metadata } from "next";
import type { ReactNode } from "react";

/** Metadata for the starter application. */
export const metadata: Metadata = {
  description: "A starting point for a Next.js project.",
  title: "Project starter",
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
