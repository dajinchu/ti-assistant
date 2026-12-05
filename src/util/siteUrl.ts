// Public URL of this deployment, used for QR codes and share links.
// Override with NEXT_PUBLIC_SITE_URL; on Vercel the production domain is used
// automatically.
export function getSiteUrl(devUrl: string) {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  }
  if (process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  return process.env.GAE_SERVICE === "dev"
    ? devUrl
    : "https://ti-assistant.com";
}
