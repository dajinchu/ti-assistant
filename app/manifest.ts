import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TI Assistant",
    short_name: "TI Assistant",
    description: "Companion app for Twilight Imperium 4",
    // start_url is deliberately omitted. Per the manifest spec it then defaults
    // to the URL of the document that referenced the manifest, so adding a game
    // page to the home screen reopens that game (Chrome Android uses the
    // current page URL; iOS Safari already uses the page you added from). A
    // fixed "/" would always open the home page. `id` is set explicitly so the
    // app identity stays stable now that start_url no longer provides it.
    id: "/",
    scope: "/",
    display: "standalone",
    // --background-color in public/site.css
    background_color: "#050608",
    theme_color: "#050608",
    icons: [
      { src: "/images/pwa/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/images/pwa/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/images/pwa/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
