import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TI Assistant",
    short_name: "TI Assistant",
    description: "Companion app for Twilight Imperium 4",
    // Always launch on the home page. The app remembers the last game in
    // localStorage and, when launched from the home screen within a few hours
    // of opening a game, resumes it (see ResumeGame). The next game night it
    // opens the home page instead of a stale game. ?source=pwa marks launches.
    start_url: "/?source=pwa",
    // Explicit id so the app identity is stable.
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
