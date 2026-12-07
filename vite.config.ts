import { createServer, defineConfig } from "vite";
import { createEditionView, rampPack } from "./scripts/editionView.mjs";

let closeRampServer: (() => Promise<void>) | undefined;

export default defineConfig({
  plugins: [{
    name: "ramp-development-route",
    apply: "serve",
    async configureServer(server) {
      const view = createEditionView(rampPack, "ramp");
      const guest = await createServer({
        ...view.config, base: "/ramp/",
        server: {
          ...view.config.server, middlewareMode: true,
          ws: server.httpServer ? { server: server.httpServer } : false,
        },
      });
      server.middlewares.use((req, res, next) => {
        const url = req.url ?? "/";
        if (url.split("?")[0] === "/ramp") {
          res.writeHead(302, { Location: "/ramp/" + url.slice(5) });
          res.end();
        } else if (url.startsWith("/ramp/")) guest.middlewares(req, res, next);
        else next();
      });
      closeRampServer = () => guest.close().finally(view.dispose);
    },
    async closeBundle() {
      const close = closeRampServer;
      closeRampServer = undefined;
      await close?.();
    },
  }],
  server: {
    fs: {
      deny: [".env", ".env.*", "*.{crt,pem,key,p12,pfx,cer,der}", ".npmrc", ".yarnrc.yml",
        "**/.dev.vars", "**/.dev.vars.*", "**/editions/**", "**/.git/**", "**/.local/**", "**/skate20XX-dlc/**"],
    },
    watch: {
      // Ensure file updates from the editor are picked up reliably
      usePolling: true,
      interval: 300,
    },
  },
});
