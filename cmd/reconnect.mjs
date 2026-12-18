import WebSocket from "ws";
import assert from "node:assert/strict";
const url = process.argv[2] || "ws://localhost:8080/play";
const timeout = setTimeout(() => process.exit(1), 24000);
function connect(token = "") {
  return new Promise((resolve) => {
    const ws = new WebSocket(url);
    ws.on("open", () => ws.send(JSON.stringify({ type: "join", token })));
    ws.on("message", (data) => {
      const m = JSON.parse(data);
      if (m.type === "hello") resolve({ ws, ...m });
    });
  });
}
const first = await connect();
assert.equal(first.id, 0);
first.ws.on("message", async function wait(data) {
  if (JSON.parse(data).view?.phase !== 2) return;
  first.ws.off("message", wait);
  setTimeout(
    () =>
      first.ws.send(
        JSON.stringify({ type: "answer", round: 1, seq: 3, pick: 0 }),
      ),
    650,
  );
  first.ws.on("message", async function ack(data) {
    const m = JSON.parse(data);
    if (m.type !== "ack") return;
    assert(m.ok);
    first.ws.close();
    const resumed = await connect(first.token);
    assert.equal(resumed.id, 0);
    assert.equal(resumed.seq, 3);
    resumed.ws.send(
      JSON.stringify({ type: "answer", round: 1, seq: 2, pick: 3 }),
    );
    const late = await connect();
    assert.equal(late.id, -1);
    resumed.ws.once("message", (data) => {
      assert.equal(JSON.parse(data).pick, 0);
      late.ws.close();
      resumed.ws.close();
      clearTimeout(timeout);
      console.log("reconnect, stale sequence and late spectator passed");
    });
  });
});
