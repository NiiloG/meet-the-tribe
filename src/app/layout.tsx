import type { Metadata } from "next";
import { Hanken_Grotesk, IBM_Plex_Mono, Satisfy } from "next/font/google";
import { cookies } from "next/headers";
import { SITE_URL } from "@/lib/siteUrl";
import "./globals.css";
import { LocaleProvider } from "@/context/LocaleContext";

const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--font-hanken",
  display: "swap",
});

const ibmMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-ibm-mono",
  display: "swap",
});

const satisfy = Satisfy({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-caveat",
  display: "swap",
});

export const metadata: Metadata = {
  // Makes relative Open Graph / canonical URLs resolve against the real origin
  metadataBase: new URL(SITE_URL),
  title: "Meet the Tribe — Your trip should belong to the people who host it",
  description:
    "Book stays and tours straight from Indigenous communities — every payment goes to them, in full. No agency. No middle cut.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
  openGraph: {
    title: "Meet the Tribe",
    description: "Your trip should belong to the people who host it.",
    type: "website",
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const lang = cookieStore.get("mtt-lang")?.value === "es" ? "es" : "en";
  return (
    <html lang={lang} className={`${hanken.variable} ${ibmMono.variable} ${satisfy.variable}`}>
      <body>
        <LocaleProvider>{children}</LocaleProvider>
      </body>
    </html>
  );
}
