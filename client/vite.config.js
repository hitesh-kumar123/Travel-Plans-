import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "packgo-offline",
      apply: "build",
      enforce: "post",
      writeBundle(options, bundle) {
        const dir = options.dir;
        const shell = [
          "/index.html",
          "/favicon.svg",
          "/manifest.webmanifest",
          ...Object.keys(bundle)
            .filter((f) => f.startsWith("assets/") && !f.endsWith(".map"))
            .map((f) => "/" + f),
        ];
        const worker = readFileSync(
          new URL("./worker.js", import.meta.url),
          "utf8",
        );
        const hash = createHash("sha256")
          .update(shell.join())
          .update(worker)
          .update(readFileSync(resolve(dir, "index.html")))
          .digest("hex")
          .slice(0, 16);
        writeFileSync(
          resolve(dir, "sw.js"),
          "const release=" +
            JSON.stringify("packgo-shell-" + hash) +
            ", shell=" +
            JSON.stringify(shell) +
            ";\n" +
            worker,
        );
      },
    },
  ],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
    },
  },
});
