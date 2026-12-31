import { readFileSync, writeFileSync } from "node:fs";
const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
const font = readFileSync(new URL("inter.woff2", import.meta.url), "base64");
const css = read("style.css").replace(
  "url(inter.woff2)",
  "url(data:font/woff2;base64," + font + ")",
);
const html = read("index.html")
  .replace(
    '<link rel="stylesheet" href="style.css" />',
    () => "<style>" + css + "</style>",
  )
  .replace(
    /<script src="([\w.]+)"><\/script>/g,
    (_, file) => "<script>" + read(file) + "</script>",
  );
writeFileSync("Discover.html", html);
writeFileSync(
  "dashboard.html",
  html
    .replace("<head>", '<head><meta name="qualia-dashboard" content="1">')
    .replace("<body>", '<body class="native">'),
);
