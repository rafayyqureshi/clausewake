// Self-contained extractive retrieval. The offsets always refer to the original UTF-16 string.
(function (root) {
  "use strict";
  const limits = {
    chars: 160000,
    files: 24,
    passages: 1000,
    query: 280,
    width: 560,
  };
  const stop = new Set(
    "a an and at as be been by can could did do does for from had has have how i if in into is it its many may me more most much of on or our please should so some than that the their there these they this to up was were what when where which who why will with would you your tell about are we during after before give explain show find according".split(
      " ",
    ),
  );
  const stem = (s) =>
    s.length < 4 ? s : s.replace(/ies$/, "y").replace(/(?<!s|u|i)s$/, "");
  const families = [
    "rain rainfall precipitation rainwater",
    "retain retained retention hold held holding store stored storage",
    "restore restored restoration rehabilitated repaired repair",
    "meadow grassland pasture",
    "temperature temperatures warm warmth heat hotter hot",
    "insect pollinator",
    "cost price expense spending spent budget",
    "trail path footpath route track",
    "river stream brook creek",
    "flood flooding overflow",
    "visitor guest tourist",
    "count counted census total number",
    "flower flowering bloom blossom",
    "rise rose increased increase gain grew",
    "loss fall fell reduction decline decrease dropped reduced",
    "distance length long far",
    "staff employee worker",
    "policy rule guideline",
    "car vehicle automobile",
    "ship shipped delivery shipping deliver",
    "deadline due",
    "result outcome finding",
    "start began begin opened opening",
    "finish finished ended closed closing",
    "customer client buyer",
    "team group crew",
    "delay delayed late",
    "document report paper study",
    "buy bought purchase purchased",
    "work job employment",
    "meeting session",
    "device machine equipment",
    "test trial experiment",
    "measure measured measurement",
    "yearly annual",
    "speed fast quickly",
    "cold cool cooled cooler cooling",
    "snow snowfall",
    "wind windy",
    "costly expensive",
  ];
  const concepts = new Map();
  for (const group of families)
    for (const s of group.split(" "))
      concepts.set(stem(s), stem(group.split(" ")[0]));
  const concept = (t) => concepts.get(t) || t;
  const tokenize = (s) =>
    Array.from(
      s
        .toLowerCase()
        .normalize("NFC")
        .matchAll(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu),
      (m) => m[0],
    )
      .filter((s) => !stop.has(s))
      .map(stem);
  const unique = (items) => [...new Set(items)];
  const counter = (items) => {
    const counts = new Map();
    for (const t of items) counts.set(t, (counts.get(t) || 0) + 1);
    return counts;
  };
  const vectorNorm = (a) => Math.sqrt(a.reduce((sum, v) => sum + v * v, 0));
  const dot = (a, b) => a.reduce((sum, v, j) => sum + v * b[j], 0);
  const cosine = (a, b) =>
    Math.max(0, Math.min(1, dot(a, b) / (vectorNorm(a) * vectorNorm(b) || 1)));
  function chunks(doc) {
    const parts = [];
    for (const line of doc.text.matchAll(/[^\r\n]+/g)) {
      let i = 0;
      const s = line[0];
      while (i < s.length) {
        while (i < s.length && /\s/.test(s[i])) i++;
        if (i >= s.length) break;
        let end = Math.min(i + limits.width, s.length);
        if (end < s.length) {
          let cut = s.slice(i, end).lastIndexOf(" ");
          if (cut > limits.width / 2) end = i + cut;
          if (/[\uD800-\uDBFF]/.test(s[end - 1])) end--;
        }
        const text = s.slice(i, end).trimEnd();
        const start = line.index + i;
        parts.push({
          id: doc.id + "-" + parts.length,
          doc: doc.id,
          n: parts.length + 1,
          start,
          end: start + text.length,
          text,
          heading: /^#{1,6}\s/.test(text),
        });
        if (parts.length > limits.passages)
          throw Error(
            "Too many passages. Combine short lines or use a smaller file.",
          );
        i = end;
      }
    }
    return parts;
  }
  // Estimate a leading left singular subspace of sparse TF–IDF matrix X
  // via five block power iterations on X X^T with modified Gram–Schmidt.
  function subspace(X, width) {
    const n = X.length;
    let seed = 47;
    const rand = () =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296 - 0.5;
    const k = Math.min(
      n,
      width,
      16,
      Math.max(3, Math.ceil(Math.sqrt(n) * 1.6)),
    );
    let basis = Array.from({ length: k }, () =>
      Float64Array.from({ length: n }, rand),
    );
    for (let pass = 0; pass < 5; pass++) {
      const next = [];
      for (const column of basis) {
        const t = new Float64Array(width);
        for (let i = 0; i < n; i++)
          for (const [j, w] of X[i]) t[j] += column[i] * w;
        const v = Float64Array.from(X, (row) =>
          row.reduce((a, [j, w]) => a + t[j] * w, 0),
        );
        for (const prev of next) {
          const proj = dot(prev, v);
          for (let i = 0; i < n; i++) v[i] -= proj * prev[i];
        }
        const len = vectorNorm(v);
        if (len > 1e-9) next.push(v.map((x) => x / len));
      }
      basis = next;
    }
    // A row projects as x U, where U = X^T basis is a learned term map.
    const map = basis.map((column) => {
      const t = new Float64Array(width);
      X.forEach((row, i) => {
        for (const [j, w] of row) t[j] += column[i] * w;
      });
      return t;
    });
    const embed = (row) =>
      Float64Array.from(map, (t) => row.reduce((a, [j, w]) => a + t[j] * w, 0));
    return { embed, rank: basis.length, rows: X.map(embed) };
  }
  function build(docs) {
    if (docs.length > limits.files)
      throw Error("The library can hold up to 24 documents.");
    if (docs.reduce((n, d) => n + d.text.length, 0) > limits.chars)
      throw Error("Library too large. Keep under 160,000 characters in total.");
    const all = [];
    for (const d of docs) {
      if (!d.text.trim() || d.text.includes("\0"))
        throw Error("Choose a nonempty plain text or Markdown document.");
      const segments = chunks(d);
      if (segments.every((p) => !tokenize(p.text).length))
        throw Error("Include searchable words in each document.");
      if (all.length + segments.length > limits.passages)
        throw Error(
          "Use at most 1,000 passages. Combine short lines or remove documents.",
        );
      all.push(...segments);
    }
    const hasBody = new Set(
      all
        .filter((p) => !p.heading && tokenize(p.text).length)
        .map((p) => p.doc),
    );
    const P = all.filter((p) => !p.heading || !hasBody.has(p.doc));
    const n = P.length;
    const df = new Map(),
      vocab = new Map();
    for (const p of P) {
      const tokens = tokenize(p.text);
      p.tf = counter(tokens);
      p.cf = counter(tokens.map(concept));
      p.size = tokens.length;
      for (const t of p.tf.keys()) df.set(t, (df.get(t) || 0) + 1);
      for (const t of p.cf.keys()) {
        if (!vocab.has(t)) vocab.set(t, { id: vocab.size, df: 0 });
        vocab.get(t).df++;
      }
    }
    const avg = P.reduce((sum, p) => sum + p.size, 0) / n || 1;
    function vector(counts) {
      const row = [];
      let squared = 0;
      for (const [term, f] of counts) {
        const v = vocab.get(term);
        if (!v) continue;
        const w = (1 + Math.log(f)) * (1 + Math.log((n + 1) / (1 + v.df)));
        row.push([v.id, w]);
        squared += w * w;
      }
      const norm = Math.sqrt(squared) || 1;
      return row.map(([i, w]) => [i, w / norm]);
    }
    const latent = subspace(
      P.map((p) => vector(p.cf)),
      vocab.size,
    );
    const idf = (t) =>
      Math.log(1 + (n - (df.get(t) || 0) + 0.5) / ((df.get(t) || 0) + 0.5));
    function search(query, mode = "hybrid") {
      const words = unique(tokenize(query.slice(0, limits.query)));
      const terms = unique(words.map(concept));
      const embedding = latent.embed(vector(counter(terms)));
      const baseline = mode === "bm25";
      const items = [];
      const denom = words.reduce((s, t) => s + idf(t), 0) || 1;
      const hits = (text) =>
        unique(tokenize(text).map(concept)).filter((t) => terms.includes(t));
      for (const [i, p] of P.entries()) {
        const matched = baseline
          ? words.filter((t) => p.tf.has(t))
          : terms.filter((t) => p.cf.has(t));
        if (!matched.length) continue;
        const raw = words.reduce((sum, t) => {
          const f = p.tf.get(t) || 0;
          return (
            sum +
            (idf(t) * 2.2 * f) / (f + 1.2 * (0.25 + (0.75 * p.size) / avg))
          );
        }, 0);
        const lexical = Math.min(1, raw / denom);
        const semantic = cosine(embedding, latent.rows[i]);
        const coverage =
          matched.length / (baseline ? words.length : terms.length);
        const score = baseline
          ? raw
          : 0.5 * lexical + 0.25 * semantic + 0.25 * coverage;
        items.push({ p, matched, raw, lexical, semantic, coverage, score });
      }
      items.sort(
        (a, b) => b.score - a.score || b.coverage - a.coverage || b.raw - a.raw,
      );
      const answers = [];
      for (const item of items) {
        if (
          item.matched.length <
            Math.min(2, baseline ? words.length : terms.length) ||
          item.coverage < 0.5 ||
          item.score < 0.22 ||
          (answers.length && item.score < answers[0].score * 0.62)
        )
          continue;
        const p = item.p;
        let best = null;
        for (const sentence of p.text.matchAll(/.+?(?:[.!?]+(?=\s|$)|$)/gu)) {
          const text = sentence[0].trim();
          const match = baseline
            ? unique(tokenize(text)).filter((t) => words.includes(t))
            : hits(text);
          const points =
            match.length / (baseline ? words.length : terms.length);
          if (points < 0.4 || (best && points <= best.points)) continue;
          const start = p.start + sentence.index + sentence[0].indexOf(text);
          best = { start, end: start + text.length, text, points };
        }
        if (best && !answers.some((a) => a.text === best.text))
          answers.push({ ...item, ...best });
        if (answers.length === 2) break;
      }
      return { answers, items, terms, words, mode, query };
    }
    return { docs, all, passages: P, rank: latent.rank, search };
  }
  function evaluate(index, cases, mode) {
    const rows = cases.map(([query, gold]) => {
      const result = index.search(query, mode);
      const rank = result.items.findIndex((i) => i.p.id === gold) + 1;
      const actual = result.answers[0]?.p.id || null;
      return { query, gold, rank, actual, pass: actual === gold };
    });
    const positive = rows.filter((r) => r.gold);
    const negative = rows.filter((r) => !r.gold);
    return {
      mode,
      rows,
      positive: positive.length,
      negative: negative.length,
      hits: positive.filter((x) => x.rank && x.rank <= 3).length,
      correct: positive.filter((x) => x.pass).length,
      abstained: negative.filter((x) => x.pass).length,
      mrr:
        positive.reduce((s, x) => s + (x.rank ? 1 / x.rank : 0), 0) /
        positive.length,
    };
  }
  const api = { build, evaluate, tokenize, concept, limits };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Retrieval = api;
})(globalThis);
