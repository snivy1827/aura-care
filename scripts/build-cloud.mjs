import { build } from "vite";
import { writeFile } from "node:fs/promises";

// A self-contained Pages advanced-mode upload; never copy local account databases.
await build({ base: "/", build: { outDir: "cloud-dist" } });
await build({
  configFile: false,
  publicDir: false,
  build: {
    outDir: "cloud-dist",
    emptyOutDir: false,
    minify: true,
    sourcemap: false,
    lib: {
      entry: "cloud/worker.mjs",
      formats: ["es"],
      fileName: () => "_worker.js",
    },
  },
});
await writeFile(
  "cloud-dist/_routes.json",
  JSON.stringify({
    version: 1,
    include: ["/api/*", "/runtime.json"],
    exclude: [],
  }),
);
await writeFile(
  "cloud-dist/_headers",
  `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  X-Frame-Options: DENY
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Strict-Transport-Security: max-age=31536000
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; media-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'
`,
);
console.log("Cloud upload prepared in cloud-dist (synthetic accounts only).");
