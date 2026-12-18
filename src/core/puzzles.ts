export const types = ["Arithmetic", "Sequence", "Deduction", "Memory"];
export function random(seed: number) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export type Puzzle = {
  kind: number;
  d: number;
  title: string;
  prompt: string;
  choices: string[];
  flash: string;
  explain: string;
};
export function solve(p: Puzzle) {
  const { kind, prompt, choices, flash } = p;
  const n = prompt.split(" ").map(Number);
  return choices.filter((c) => {
    if (!kind)
      return n[0] * n[2] + n[4] - (n[6] || 0) * (n[8] || 0) === Number(c);
    if (kind === 1) {
      const a = [...n.slice(0, -1), Number(c)];
      const diff = a.slice(1).map((x, i) => x - a[i]);
      return diff
        .slice(2)
        .every((x, i) => x - diff[i + 1] === diff[1] - diff[0]);
    }
    if (kind === 2) {
      const lines = prompt.split("\n");
      return lines.every(
        (l, i) =>
          (c[i] === "T") ===
          (i === 0
            ? l.endsWith("true.")
            : c[i - 1] === (l.endsWith("truth.") ? "T" : "F")),
      );
    }
    return c === flash;
  });
}
export function puzzle(seed: number, kind: number, d: number) {
  const r = random(seed),
    int = (m: number) => Math.floor(r() * m);
  let title = "",
    prompt = "",
    answer = "",
    flash = "",
    explain = "";
  if (!kind) {
    let a = 3 + int(5 + d * 3),
      b = 3 + int(4 + d * 2),
      c = 5 + int(9 * d),
      e = d >= 5 ? 3 + int(d) : 0,
      f = 2 + int(d);
    title = "Solve the expression";
    prompt = a + " × " + b + " + " + c + (e ? " − " + e + " × " + f : "");
    answer = String(a * b + c - e * f);
    explain = "Multiply first. " + a * b + " + " + c + (e ? " − " + e * f : "");
  } else if (kind === 1) {
    let x = 2 + int(d * 3),
      step = 2 + int(d * 2),
      inc = d < 3 ? 0 : 1 + int(d);
    let terms = [];
    for (let i = 0; i < 5; i++) {
      terms.push(x);
      x += step;
      step += inc;
    }
    prompt = terms.join(" ") + " ?";
    title = "What comes next? The gaps change by a fixed amount.";
    answer = String(x);
    explain =
      "Each gap grows by " + inc + ". The last jump is " + (step - inc) + ".";
  } else if (kind === 2) {
    title = "Who tells the truth? T = truthful, F = liar. Read A onward.";
    let value = r() < 0.5;
    answer = value ? "T" : "F";
    prompt = "A: 2 + 2 = " + (value ? 4 : 5) + " is true.";
    if (!value) prompt = "A: 2 + 2 = 4 is false.";
    for (let i = 1; i < 3 + Math.floor(d / 2); i++) {
      let same = r() < 0.5;
      prompt +=
        "\n" +
        "ABCDEFGH"[i] +
        ": " +
        "ABCDEFGH"[i - 1] +
        (same ? " tells the truth." : " lies.");
      value = value === same;
      answer += value ? "T" : "F";
    }
    explain = "Start with A. Flip the previous truth value for each “lies”.";
  } else {
    title = "Which string did you see?";
    for (let i = 0; i < 4 + d; i++) flash += int(10);
    answer = flash;
    explain = "Original sequence: " + flash;
  }
  const choices = [answer];
  while (choices.length < 4) {
    let i = int(answer.length);
    let c =
      kind < 2
        ? String(+answer + (r() < 0.5 ? -1 : 1) * (1 + int(13 - d)))
        : answer.slice(0, i) +
          (kind === 2 ? (answer[i] === "T" ? "F" : "T") : String(int(10))) +
          answer.slice(i + 1);
    if (!choices.includes(c)) choices.push(c);
  }
  let j = int(4);
  [choices[0], choices[j]] = [choices[j], choices[0]];
  let p = { kind, d, title, prompt, choices, flash, explain };
  const valid = solve(p);
  if (valid.length !== 1 || valid[0] !== answer)
    throw Error("Invalid puzzle " + seed);
  return p;
}
