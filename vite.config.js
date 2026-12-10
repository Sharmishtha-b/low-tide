import { today } from "./scripts/today.mjs";

// Fetch today's sea readings and headlines before the site starts or is built. If that fails, the last good copy stays in place.
const fresh = (options) => today(options).catch((e) => console.warn("today:", e.message));
export default {
  base: "./", // works in a subfolder, such as GitHub Pages
  plugins: [{
    name: "today",
    configureServer() { fresh(); setInterval(fresh, 36e5).unref(); },
    async buildStart() { if (this.meta.watchMode === false) await fresh(); },
  }],
};
