import { config } from "./config.mjs";
import { openStore } from "./store.mjs";
import { createApp } from "./app.mjs";
const options = config(),
  store = openStore(options),
  server = createApp({ ...options, store });
server.listen(options.port, options.host, () =>
  console.log(
    `AURA Care account server: ${options.origin} (hospital SSO not configured)`,
  ),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () =>
    server.close(() => {
      store.close();
      process.exit(0);
    }),
  );
