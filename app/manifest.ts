import type { MetadataRoute } from "next";

// Shared with app/api/manifest, which game pages point at so an install
// made from a game opens that game on its first launch.
export function buildManifest(
  startUrl = "/?source=pwa",
): MetadataRoute.Manifest {
  return {
    name: "TI Assistant",
    short_name: "TI Assistant",
    description: "Companion app for Twilight Imperium 4",
    // Always launch on the home page. The app remembers the last game in
    // localStorage and, when launched from the home screen within a few hours
    // of opening a game, resumes it (see ResumeGame). The next game night it
    // opens the home page instead of a stale game. ?source=pwa marks launches.
    // Installs made from a game page add ?resume=, used only on the very first
    // launch, when the installed app's storage is still empty.
    start_url: startUrl,
    // Explicit id so the app identity is stable.
    id: "/",
    scope: "/",
    display: "standalone",
    // --background-color in public/site.css
    background_color: "#050608",
    theme_color: "#050608",
    icons: [
      {
        src: "/images/pwa/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/images/pwa/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/images/pwa/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}

export default function manifest(): MetadataRoute.Manifest {
  return buildManifest();
}
