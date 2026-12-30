import { defineConfig, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const PRODUCTION_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "connect-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

/** 프로덕션 빌드에만 엄격한 CSP를 주입한다. 개발 모드의 HMR 웹소켓은 막지 않는다. */
function productionCsp(): Plugin {
  return {
    name: "mini-nation-production-csp",
    apply: "build",
    transformIndexHtml(html) {
      return html.replace(
        "<!--CSP-->",
        `<meta http-equiv="Content-Security-Policy" content="${PRODUCTION_CSP}" />`,
      );
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [
    productionCsp(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "icons/*.png"],
      manifest: {
        name: "마이크로 국가 헌법 놀이터",
        short_name: "미니 네이션",
        description:
          "6명의 가상 시민과 헌법 5조를 만들고 30일 동안 사건을 겪으며 시민의 삶이 어떻게 달라지는지 비교하는 민주시민 놀이터",
        lang: "ko",
        start_url: "./",
        scope: "./",
        display: "standalone",
        orientation: "any",
        background_color: "#f4f4f2",
        theme_color: "#d3202a",
        categories: ["education", "government", "games"],
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "icons/icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,webmanifest}"],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        navigateFallback: "index.html",
        navigateFallbackDenylist: [/^\/api\//],
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  build: {
    target: "es2022",
    cssCodeSplit: false,
    sourcemap: false,
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
  },
});
