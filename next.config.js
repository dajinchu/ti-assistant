module.exports = {
  distDir: "build",
  // Dev only: extra hosts (e.g. this machine's LAN IP, for testing on a phone)
  // allowed to load the dev server's assets. Set DEV_ORIGINS in .env.local.
  allowedDevOrigins: process.env.DEV_ORIGINS
    ? process.env.DEV_ORIGINS.split(",")
    : [],
  // Keep production stylesheets in import order. The default chunking can put
  // public/site.css after CSS modules, and then equally specific global rules
  // (a.outline etc.) override module layouts that work in dev.
  experimental: {
    cssChunking: "strict",
  },
  // experimental: {
  //   useLightningcss: true,
  //   lightningCssFeatures: {
  //     include: [],
  //     // Never transpile these features, even if targets don't support them
  //     exclude: ["colors"],
  //   },
  // },
};
