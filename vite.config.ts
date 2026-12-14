import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
export default defineConfig(({ mode }) => ({
  plugins: [
    {
      name: "drillverse-boot-fonts",
      transformIndexHtml: {
        order: "pre",
        handler(html) {
          return html.replace(/__FONT_(EXO|BARLOW)__/g, (_, id) => {
            const file =
              id === "EXO"
                ? "exo-2/files/exo-2-latin-900-italic"
                : "barlow-condensed/files/barlow-condensed-latin-700-normal";
            return readFileSync(
              new URL(
                "./node_modules/@fontsource/" + file + ".woff2",
                import.meta.url,
              ),
            ).toString("base64");
          });
        },
      },
    },
  ],
  base: "./",
  build: {
    outDir: mode === "crazygames" ? "dist/crazygames" : "dist/standalone",
  },
}));
