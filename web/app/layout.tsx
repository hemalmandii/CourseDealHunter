import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SITE_URL } from "@/lib/seo";
import "./globals.css";

const googleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "SkillLoot — Free Udemy Courses, Every Day",
    template: "%s | SkillLoot",
  },
  description: "Discover free Udemy courses curated from around the web. Save, vote, and earn XP while learning for free.",
  keywords: [
    "free udemy courses",
    "udemy 100% off coupon",
    "free courses with certificate",
    "free online courses",
    "udemy free courses today",
    "skillloot",
  ],
  applicationName: "SkillLoot",
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  ...(googleVerification ? { verification: { google: googleVerification } } : {}),
  openGraph: {
    title: "SkillLoot — Free Udemy Courses, Every Day",
    description: "Discover free Udemy courses curated from around the web.",
    url: SITE_URL,
    siteName: "SkillLoot",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "SkillLoot — Free Udemy Courses, Every Day",
    description: "Discover free Udemy courses curated from around the web.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <Header />
        <main style={{ minHeight: 'calc(100vh - 64px)' }}>
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
