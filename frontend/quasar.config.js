/* eslint-env node */

const { configure } = require("quasar/wrappers");

module.exports = configure(function (/* ctx */) {
  return {
    eslint: {
      fix: true,
      include: [],
      exclude: [],
      rawOptions: {},
      warnings: true,
      errors: true,
    },

    boot: ["axios", "pinia"],

    css: ["app.scss"],

    extras: ["roboto-font", "material-icons", "mdi-v7"],

    build: {
      target: {
        browser: ["es2019", "edge88", "firefox78", "chrome87", "safari13.1"],
        node: "node20",
      },
      vueRouterMode: "history",

      env: {
        API_URL: process.env.VITE_API_URL || "http://localhost:3000/api/v1",
        WS_URL: process.env.VITE_WS_URL || "http://localhost:3000",
      },
    },

    devServer: {
      port: 9000,
      open: false,
      proxy: {
        "/api": {
          target: "http://localhost:3000",
          changeOrigin: true,
        },
        "/socket.io": {
          target: "http://localhost:3000",
          changeOrigin: true,
          ws: true,
        },
      },
    },

    framework: {
      config: {
        dark: "auto",
        notify: {},
        loading: {},
      },

      plugins: [
        "Notify",
        "Loading",
        "LoadingBar",
        "Dialog",
        "LocalStorage",
        "SessionStorage",
        "Cookies",
      ],
    },

    animations: [],

    ssr: {
      pwa: false,
      prodPort: 3000,
      middlewares: ["render"],
    },

    pwa: {
      workboxMode: "generateSW",
      injectPwaMetaTags: true,
      swFilename: "sw.js",
      manifestFilename: "manifest.json",
      useCredentialsForManifestTag: false,
    },

    capacitor: {
      hideSplashscreen: true,
    },

    electron: {
      inspectPort: 5858,
      bundler: "packager",
      packager: {},
      builder: {
        appId: "saas-starter",
      },
    },

    bex: {
      contentScripts: ["my-content-script"],
    },
  };
});
