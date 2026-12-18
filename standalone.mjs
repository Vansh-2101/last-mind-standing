import { readFileSync, writeFileSync } from "node:fs";
const read = (name) => readFileSync("dist/" + name, "utf8");
const html = read("index.html")
  .replace(
    /<link rel="stylesheet"[^>]+href="\/([^"]+)"[^>]*>/,
    (_, file) =>
      "<style>" +
      read(file).replace(
        /url\(\/([^)]+)\)/g,
        (_, name) =>
          "url(data:font/" +
          name.split(".").pop() +
          ";base64," +
          readFileSync("dist/" + name).toString("base64") +
          ")",
      ) +
      "</style>",
  )
  .replace(
    /<script type="module"[^>]+src="\/([^"]+)"[^>]*><\/script>/,
    (_, file) =>
      '<script type="module">' +
      read(file).replaceAll("</script", "<\\/script") +
      "</script>",
  );
if (html.includes('="/assets/')) throw Error("External assets remain");
writeFileSync("LastMindStanding.html", html);
