// profiler.js - Initialize Cloud Profiler (used by `npm start` on App Engine).
// The profiler is an optional dependency because its native module does not
// build everywhere (e.g. Vercel), so skip it when it isn't installed.
let profiler;
try {
  profiler = require("@google-cloud/profiler");
} catch (err) {
  console.log(`Cloud Profiler not available: ${err.message}`);
}

if (profiler) {
  profiler.start({}).catch((err) => {
    console.log(`Failed to start profiler: ${err}`);
  });
}
