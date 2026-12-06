import { Metadata, Viewport } from "next";
import { Suspense } from "react";
import "../../public/site.css";
import { getMessages } from "../../src/util/server";
import { InnerLayout, LoadingLayout } from "./inner-layout";
import { getTheme } from "../../src/util/theme";
import { Finlandica } from "next/font/google";
import localFont from "next/font/local";

const finlandica = Finlandica({
  subsets: ["latin", "cyrillic"],
  variable: "--font-finlandica",
});

// Codex Night type system. Saira for headings and numerals, Archivo for body
// text, Cinzel for VP and roman numerals. The Latin subsets are bundled;
// Finlandica and Russo One cover Cyrillic and Latin Extended as fallbacks.
const saira = localFont({
  src: "../../src/fonts/saira-var-latin.woff2",
  weight: "500 800",
  style: "normal",
  display: "swap",
  variable: "--font-saira",
  fallback: ["Arial Narrow", "Arial", "sans-serif"],
});

const archivo = localFont({
  src: "../../src/fonts/archivo-var-latin.woff2",
  weight: "400 800",
  style: "normal",
  display: "swap",
  variable: "--font-archivo",
  fallback: ["Helvetica Neue", "Arial", "sans-serif"],
});

const cinzel = localFont({
  src: "../../src/fonts/cinzel-700-latin.woff2",
  weight: "700",
  style: "normal",
  display: "swap",
  variable: "--font-cinzel",
  fallback: ["Trajan Pro", "Georgia", "serif"],
});

export const metadata: Metadata = {
  title: "TI Assistant",
  description:
    "Help your Twilight Imperium 4 games run more smoothly with TI Assistant, a fully featured assistant application that can be used by any number of players on their phone and on a shared screen.",
  icons: {
    shortcut: "/images/favicon.ico",
  },
};

export const viewport: Viewport = {
  colorScheme: "dark light",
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
    <html lang={locale} className={`${finlandica.variable} ${saira.variable} ${archivo.variable} ${cinzel.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: getTheme }} />
      </head>
      <body>
        <Suspense fallback={<LoadingLayout />}>
          <InnerLayout locale={locale} messagePromise={messagePromise}>
            {children}
          </InnerLayout>
        </Suspense>
      </body>
    </html>
  );
}
