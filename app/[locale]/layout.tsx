import { Metadata, Viewport } from "next";
import { Suspense } from "react";
import "../../public/tokens.css";
import "../../public/site.css";
import "../../public/neon.css";
import "../../public/states.css";
import { getMessages } from "../../src/util/server";
import { InnerLayout, LoadingLayout } from "./inner-layout";
import TouchActive from "../../src/components/TouchActive/TouchActive";
import { Finlandica, Jura } from "next/font/google";
import localFont from "next/font/local";

const finlandica = Finlandica({
  subsets: ["latin", "latin-ext", "cyrillic"],
  variable: "--font-finlandica",
});

// Codex Night type system. Saira for headings, Finlandica for body text and
// timers, Cinzel for VP and roman numerals. Finlandica covers Latin Extended
// and Cyrillic; Russo One is the heading fallback for those scripts.
const saira = localFont({
  src: "../../src/fonts/saira-var-latin.woff2",
  weight: "500 800",
  style: "normal",
  display: "swap",
  variable: "--font-saira",
  fallback: ["Arial Narrow", "Arial", "sans-serif"],
});


const cinzel = localFont({
  src: "../../src/fonts/cinzel-700-latin.woff2",
  weight: "700",
  style: "normal",
  display: "swap",
  variable: "--font-cinzel",
  fallback: ["Trajan Pro", "Georgia", "serif"],
});

// Neon HUD type: Jura, a monoline face whose strokes read as beam lines. Two
// weights only: 500 for everything, 700 for names, titles and buttons.
const jura = Jura({
  subsets: ["latin", "latin-ext", "cyrillic", "greek"],
  weight: ["500", "700"],
  variable: "--font-jura",
});

export const metadata: Metadata = {
  title: "TI Assistant",
  description:
    "Help your Twilight Imperium 4 games run more smoothly with TI Assistant, a fully featured assistant application that can be used by any number of players on their phone and on a shared screen.",
  icons: {
    shortcut: "/images/favicon.ico",
    apple: [{ url: "/images/pwa/apple-touch-icon-180.png", sizes: "180x180" }],
  },
  // "black" (opaque status bar, page starts below it) rather than
  // "black-translucent": the app has many position:fixed bars that would all
  // need safe-area-inset-top handling to avoid sitting under the notch.
  appleWebApp: {
    capable: true,
    title: "TI Assistant",
    statusBarStyle: "black",
  },
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#07060d",
  // Lets env(safe-area-inset-*) report the home indicator, so the phone tab
  // bar can pad itself clear of it.
  viewportFit: "cover",
};

export async function generateStaticParams() {
  return [
    { locale: "en" },
    { locale: "de" },
    { locale: "fr" },
    { locale: "ru" },
    { locale: "pl" },
    { locale: "pt-BR" },
  ];
}

export default async function RootLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  const messagePromise = getMessages(locale);

  return (
    <html lang={locale} data-theme="dark" className={`${finlandica.variable} ${saira.variable} ${cinzel.variable} ${jura.variable}`}>
      <body>
        {/* Phosphor bloom: each stroke glows in its own colour (neon.css). */}
        <svg width="0" height="0" aria-hidden style={{ position: "absolute" }}>
          <filter
            id="phosphor"
            x="-20%"
            y="-20%"
            width="140%"
            height="140%"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur in="SourceGraphic" stdDeviation="2.4" />
            <feColorMatrix
              type="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.65 0"
            />
            <feMerge>
              <feMergeNode />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </svg>
        <TouchActive />
        <Suspense fallback={<LoadingLayout />}>
          <InnerLayout locale={locale} messagePromise={messagePromise}>
            {children}
          </InnerLayout>
        </Suspense>
      </body>
    </html>
  );
}
