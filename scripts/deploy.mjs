// Builds the site with today's sea readings and puts it online: the finished files go on the gh-pages branch, which GitHub Pages serves.
import { execFileSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import { today } from "./today.mjs";

const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: "inherit" }), read = (args) => execFileSync("git", args).toString().trim();
const remote = read(["remote", "get-url", "origin"]);
await today({ hours: 3 }); // skips the slow part if the readings were fetched in the last 3 hours
run(process.execPath, ["node_modules/vite/bin/vite.js", "build"]);
writeFileSync("dist/.nojekyll", ""); rmSync("dist/.git", { recursive: true, force: true });
run("git", ["init", "-q", "-b", "gh-pages"], "dist"); run("git", ["add", "-A"], "dist");
run("git", ["commit", "-q", "-m", "Site built " + new Date().toISOString().slice(0, 10)], "dist");
run("git", ["push", "-q", "--force", remote, "gh-pages"], "dist"); // only ever built files, so replacing them is fine
rmSync("dist/.git", { recursive: true, force: true });
