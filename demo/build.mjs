// Bygger public/demo.html — the real AppShell, Login and print pages, but the
// database is swapped for sample data in memory (store.js). Nothing here talks to Supabase.
//   npm run demo
import * as esbuild from "esbuild";
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";
import { fileURLToPath } from "url";

const D = path.dirname(fileURLToPath(import.meta.url));
const R = path.resolve(D, "..");

// which real modules get a stand-in
const swap = {
  "app/actions": "mock-actions.js",
  "lib/session": "mock-session.js",
  "lib/supabase": "mock-supabase.js",
  "lib/data": "mock-data.js",
  "app/druk/PrintToolbar": "mock-toolbar.jsx",
};
const mocks = {
  name: "mocks",
  setup(b) {
    b.onResolve({ filter: /^next\/navigation$/ }, () => ({ path: path.join(D, "mock-navigation.js") }));
    b.onResolve({ filter: /^\./ }, (args) => {
      const abs = path.resolve(args.resolveDir, args.path).replace(/\.(js|jsx)$/, "");
      const hit = swap[path.relative(R, abs)];
      if (hit) return { path: path.join(D, hit) };
    });
  },
};

const out = await esbuild.build({
  entryPoints: [path.join(D, "main.jsx")], bundle: true, minify: true, format: "iife", write: false,
  jsx: "automatic", loader: { ".js": "jsx" },
  define: { "process.env.NODE_ENV": '"production"', "process.env.ORG_NAME": '""' },
  plugins: [mocks], logLevel: "warning",
});
const js = out.outputFiles[0].text.replace(/<\/script/gi, "<\\/script");

const cssFile = path.join(D, ".demo.css");
execFileSync(path.join(R, "node_modules/.bin/tailwindcss"),
  ["-c", path.join(D, "tailwind.demo.cjs"), "-i", path.join(R, "app/globals.css"), "-o", cssFile, "--minify"], { stdio: "ignore" });
const css = fs.readFileSync(cssFile, "utf8");
fs.unlinkSync(cssFile);

const html = fs.readFileSync(path.join(D, "shell.html"), "utf8")
  .replace("/*CSS*/", () => css)
  .replace("/*JS*/", () => js);
fs.mkdirSync(path.join(R, "public"), { recursive: true });
fs.writeFileSync(path.join(R, "public/demo.html"), html);
console.log("public/demo.html", Math.round(html.length / 1024) + " KB");
