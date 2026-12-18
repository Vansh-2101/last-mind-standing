import WebSocket from "ws";
import { performance } from "node:perf_hooks";
const n = Number(process.argv[2] || 100),
  url = process.argv[3] || "ws://localhost:8080/play";
const ack = [],
  results = [];
const timeout = setTimeout(() => {
  console.error("Timed out", ack.length, results.length);
  process.exit(1);
}, 55000);
for (let i = 0; i < n; i++) {
  const ws = new WebSocket(url);
  let sent = 0;
  ws.on("open", () => ws.send(JSON.stringify({ type: "join" })));
  ws.on("message", (data) => {
    const m = JSON.parse(data);
    if (m.id === -1) throw Error("Use an empty lobby");
    if (m.view?.phase === 2 && !sent) {
      sent = -1;
      setTimeout(() => {
        sent = performance.now();
        ws.send(
          JSON.stringify({ type: "answer", seq: 1, round: 1, pick: i % 4 }),
        );
      }, 700);
    }
    if (m.type === "ack") {
      if (!m.ok) throw Error("Rejected answer");
      ack.push(performance.now() - sent);
    }
    if (m.view?.phase === 3 && sent > 0) {
      results.push(performance.now() - sent);
      sent = 0;
      ws.close();
      if (results.length === n) {
        clearTimeout(timeout);
        for (const [label, a] of Object.entries({ ack, results })) {
          a.sort((a, b) => a - b);
          console.log(
            label,
            a.length,
            ...[0.5, 0.95, 0.99, 1].map((q) =>
              a[Math.ceil(a.length * q) - 1].toFixed(1),
            ),
          );
        }
      }
    }
  });
}
