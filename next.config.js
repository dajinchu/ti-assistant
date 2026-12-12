module.exports = {
  distDir: "build",
  // No floating Next.js dev badge over the UI.
  devIndicators: false,
  // Dev only: extra hosts (e.g. this machine's LAN IP, for testing on a phone)
  // allowed to load the dev server's assets. Set DEV_ORIGINS in .env.local.
  allowedDevOrigins: process.env.DEV_ORIGINS
    ? process.env.DEV_ORIGINS.split(",")
    : [],
  // experimental: {
  //   useLightningcss: true,
  //   lightningCssFeatures: {
  //     include: [],
  //     // Never transpile these features, even if targets don't support them
  //     exclude: ["colors"],
  //   },
  // },
};
