const Core = (() => {
  function compare(a, b, tokenize) {
    const split = (s) =>
      s
        .trim()
        .split(/\n+|(?<=[.!?])\s+/)
        .map((x) => x.trim())
        .filter(Boolean);
    const old = split(a),
      now = split(b);
    if (!old.length || !now.length || Math.max(old.length, now.length) > 90)
      throw Error("Enter 1 to 90 sentences in each version.");
    const features = (s) =>
        new Set(
          tokenize(s.toLowerCase().replace(/\d+/g, " ")).filter(
            (t) => !["not", "no", "never"].includes(t),
          ),
        ),
      x = old.map(features),
      y = now.map(features);
    let edges = [],
      used = new Set(),
      assigned = new Map();
    x.forEach((xs, i) =>
      y.forEach((ys, j) => {
        let score =
          old[i] === now[j]
            ? 1.01
            : (2 * [...xs].filter((t) => ys.has(t)).length) /
              Math.max(1, xs.size + ys.size);
        if (score >= 0.32) edges.push({ i, j, score });
      }),
    );
    for (let { i, j } of edges.sort((a, b) => b.score - a.score))
      if (!assigned.has(i) && !used.has(j)) {
        assigned.set(i, j);
        used.add(j);
      }
    const nums = (s) =>
        (s.match(/[$£€]?\d[\d,]*(?:\.\d+)?%?/g) || []).join(", "),
      neg = (s) =>
        /\b(no|not|never|cannot|forbidden|prohibited|excluded)\b|n['’]t\b/i.test(
          s,
        );
    return [
      ...old.map((before, i) => {
        let j = assigned.get(i),
          after = now[j],
          changes = [];
        if (after == null) changes.push("Removed");
        else {
          if (nums(before) !== nums(after))
            changes.push(
              "Numbers · " +
                (nums(before) || "none") +
                " → " +
                (nums(after) || "none"),
            );
          if (neg(before) !== neg(after)) changes.push("Polarity flag");
          if (!changes.length && before !== after) changes.push("Wording");
          if (i !== j) changes.push("Line " + (i + 1) + " → " + (j + 1));
        }
        return { before, after, changes };
      }),
      ...now.flatMap((after, i) =>
        used.has(i) ? [] : [{ after, changes: ["Added"] }],
      ),
    ];
  }
  return { compare };
})();
if (typeof module !== "undefined") module.exports = Core;
