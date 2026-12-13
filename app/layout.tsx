import type { Metadata, Viewport } from "next";
import "@fontsource/barlow-condensed/400.css";
import "@fontsource/barlow-condensed/500.css";
import "@fontsource/barlow-condensed/600.css";
import "./globals.css";
import "./components/faq-chat-widget.css";
import { BASE_URL, EMAIL_ADDRESS, SITE_NAME } from "@/app/lib/site";
import { UrgentContactPrompt } from "@/app/components/urgent-contact-prompt";
import { FaqChatWidget } from "@/app/components/faq-chat-widget";
import { isGeminiProviderEnabled } from "@/app/lib/faq-chat";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: "Northwest Bail Bondsman | 24/7 Montana Bail Bonds",
    template: "%s | Northwest Bail Bonds",
  },
  description:
    "A customer-service-first bail bond company based in Billings and serving all 56 Montana counties, 24 hours a day.",
  applicationName: SITE_NAME,
  keywords: [
    "Montana Bail Bonds",
    "Montana Bail Bondsman",
    "Billings Bail Bonds",
    "24 hour Bail Bonds Montana",
    "Yellowstone County Bail Bonds",
    "Bail Bondsman near me",
    "Northwest Bail Bonds",
    "licensed Bail Bond producer Montana",
    "Montana Bail Bond resources",
  ],
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "/",
    siteName: SITE_NAME,
    title: "Northwest Bail Bondsman | 24/7 Montana Bail Bonds",
    description: "A bail bond company built around customer service, based in Billings and serving all 56 Montana counties.",
    images: [{ url: "/images/marketing/northwest-bail-bonds-brand-card.jpg", width: 1792, height: 1008, alt: "Northwest Bail Bonds: 24/7 Montana bail bonds. Call (406) 601-1225." }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Northwest Bail Bondsman | 24/7 Montana Bail Bonds",
    description: "Personal, professional bail bond service throughout Montana—day or night.",
    images: ["/images/marketing/northwest-bail-bonds-brand-card.jpg"],
  },
  other: {
    "geo.region": "US-MT",
    "geo.placename": "Billings, Montana",
    "business:contact_data:phone_number": "+1-406-601-1225",
    "business:contact_data:email": EMAIL_ADDRESS,
    "business:contact_data:locality": "Billings",
    "business:contact_data:region": "Montana",
  },
  icons: {
    icon: [{ url: "/northwest-logo-icon.png", type: "image/png" }],
    shortcut: "/northwest-logo-icon.png",
    apple: "/northwest-logo-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#080a0c",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const faqChatEnabled = process.env.NEXT_PUBLIC_FAQ_CHAT_ENABLED === "true" &&
    (process.env.NODE_ENV !== "production" || isGeminiProviderEnabled());
  return (
    <html lang="en">
      <body>
        {children}
        <UrgentContactPrompt />
        <FaqChatWidget enabled={faqChatEnabled} />
      </body>
    </html>
  );
}
