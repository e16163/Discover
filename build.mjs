import { readFileSync, writeFileSync } from "node:fs";
const read = (file) => readFileSync(new URL(file, import.meta.url), "utf8");
const html = read("index.html")
  .replace(
    '<link rel="stylesheet" href="style.css" />',
    () => "<style>" + read("style.css") + "</style>",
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
