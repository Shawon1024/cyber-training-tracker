import type {
  Metadata,
} from "next";
import {
  Geist,
  Geist_Mono,
} from "next/font/google";

import "./globals.css";

const geistSans =
  Geist({
    variable:
      "--font-geist-sans",

    subsets: [
      "latin",
    ],
  });

const geistMono =
  Geist_Mono({
    variable:
      "--font-geist-mono",

    subsets: [
      "latin",
    ],
  });

const siteUrl =
  process.env
    .NEXT_PUBLIC_SITE_URL ??
  "https://tracker.meetshawon.com";

export const metadata:
  Metadata = {
  metadataBase:
    new URL(
      siteUrl,
    ),

  title: {
    default:
      "Cybersecurity Training Tracker",

    template:
      "%s — Meet Shawon",
  },

  description:
    "An interactive Next.js and MySQL dashboard demonstrating cybersecurity qualification compliance, certification expiry, renewals, and missing training requirements.",

  applicationName:
    "Cybersecurity Training Tracker",

  authors: [
    {
      name:
        "Md Samsudduha Shawon",

      url:
        "https://meetshawon.com",
    },
  ],

  creator:
    "Md Samsudduha Shawon",

  publisher:
    "Meet Shawon",

  alternates: {
    canonical:
      "/",
  },

  robots: {
    index:
      true,

    follow:
      true,
  },

  openGraph: {
    type:
      "website",

    locale:
      "en_GB",

    url:
      siteUrl,

    siteName:
      "Meet Shawon",

    title:
      "Cybersecurity Training Tracker",

    description:
      "Explore an interactive cybersecurity qualification compliance dashboard built with Next.js, TypeScript, MySQL, and parameterised SQL reporting.",
  },

  icons: {
    icon: [
      {
        url:
          "/icon.svg",
      },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children:
    React.ReactNode;
}>) {
  return (
    <html
      lang="en-GB"
      className="min-h-full"
    >
      <body
        className={`${geistSans.variable} ${geistMono.variable} min-h-screen antialiased`}
      >
        {children}
      </body>
    </html>
  );
}