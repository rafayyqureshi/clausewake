"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const R = require("../web/retrieval.js"),
  C = require("../web/collection.js");
const index = R.build(C.docs);
const doc = (text, id = "a") => ({ id, title: "Field log " + id, text });
test("demo scores are reproducible and checked against independent passage labels", () => {
  assert.equal(index.passages.length, 26);
  assert.equal(index.rank, 9);
  const h = R.evaluate(index, C.cases, "hybrid"),
    b = R.evaluate(index, C.cases, "bm25");
  assert.deepEqual([h.hits, h.correct, h.abstained, h.mrr], [12, 12, 4, 1]);
  assert.deepEqual([b.hits, b.correct, b.abstained], [12, 10, 4]);
  assert.ok(Math.abs(b.mrr - 0.9027777777777777) < 1e-12);
  assert.equal(
    R.build(C.docs).search(C.cases[0][0]).items[0].score,
    index.search(C.cases[0][0]).items[0].score,
  );
});
test("all benchmark evidence uses unmodified source offsets", () => {
  for (const [q] of C.cases) {
    const result = index.search(q);
    for (const a of result.answers) {
      const text = C.docs.find((d) => d.id === a.p.doc).text;
      assert.equal(text.slice(a.start, a.end), a.text);
      assert.ok(a.p.start <= a.start && a.p.end >= a.end);
    }
    for (const i of result.items) {
      assert.ok(i.semantic >= 0 && i.semantic <= 1);
      assert.ok(i.score >= 0 && i.score <= 1);
      assert.ok(
        Math.abs(
          i.score - (i.lexical * 0.5 + i.semantic * 0.25 + i.coverage * 0.25),
        ) < 1e-10,
      );
    }
  }
});
test("Unicode, decimal values, Markdown headings and CRLF survive extraction", () => {
  const text =
    " # Notes\r\n  Water arrived.   The café stored 17.4 litres of water!  \r\n## Notes\r\nAnother record.";
  const cat = R.build([doc(text)]);
  const a = cat.search("café stored water").answers[0];
  assert.equal(cat.passages.length, 2);
  assert.equal(a.text, "The café stored 17.4 litres of water!");
  assert.equal(text.slice(a.start, a.end), a.text);
  assert.equal(a.p.n, 2);
});
test("very long unbroken strings never split a Unicode surrogate pair", () => {
  const text = "g".repeat(559) + "𐐷" + "z".repeat(600);
  const cat = R.build([doc(text)]);
  assert.equal(cat.all.length, 3);
  assert.equal(cat.all.map((p) => p.text).join(""), text);
  assert.ok(
    cat.all.every(
      (p) =>
        !/[\uD800-\uDBFF]$/.test(p.text) && p.text.length <= R.limits.width,
    ),
  );
});
test("concept expansion works even when all BM25 keywords are absent", () => {
  const cat = R.build([
    doc(
      "Client orders cost £20.\nWinter drainage ends early.\nA lamp stays lit.",
    ),
  ]);
  assert.equal(cat.search("customer price", "bm25").items.length, 0);
  const a = cat.search("customer price").answers[0];
  assert.equal(a.text, "Client orders cost £20.");
  assert.equal(a.raw, 0);
  assert.equal(a.coverage, 1);
  assert.ok(a.semantic > 0.9);
});
test("latent dimensions adapt to duplicate rows without singularity or duplicated citations", () => {
  const cat = R.build([doc("Alpha beta."), doc("Alpha beta.", "b")]);
  assert.equal(cat.rank, 1);
  const r = cat.search("alpha beta");
  assert.equal(r.answers.length, 1);
  assert.equal(r.items.length, 2);
  assert.ok(r.items.every((i) => Number.isFinite(i.score)));
});
test("a lower-ranked sentence wins if it matches more query concepts", () => {
  const cat = R.build([
    doc("The station is quiet. Station doors close early."),
  ]);
  assert.equal(
    cat.search("station doors close").answers[0].text,
    "Station doors close early.",
  );
});
test("BM25 length normalization favors a focused passage at equal term frequency", () => {
  const cat = R.build([
    doc(
      "Alder basin.\nAlder basin beside several trees near a long stone wall.",
    ),
  ]);
  const items = cat.search("alder basin", "bm25").items;
  assert.ok(items[0].raw > items[1].raw);
  assert.equal(items[0].p.n, 1);
});
test("insufficient evidence abstains even if one term overlaps", () => {
  for (const q of [
    "",
    "who?",
    "  and the  ",
    "meteorite",
    "alien meadow",
    "What was the parking tariff at the meadow?",
  ]) {
    assert.equal(index.search(q).answers.length, 0);
  }
  assert.ok(index.search("alien meadow").items.length > 0);
  assert.equal(R.build([]).search("Rain").items.length, 0);
});
test("library limits reject overlarge, empty, binary and unsearchable inputs", () => {
  assert.throws(() => R.build([doc("x".repeat(R.limits.chars + 1))]), /large/);
  assert.throws(
    () => R.build([doc("text\n".repeat(R.limits.passages + 1))]),
    /passages/,
  );
  assert.throws(
    () =>
      R.build(
        Array.from({ length: R.limits.files + 1 }, (_, i) => doc("ok", i)),
      ),
    /24/,
  );
  for (const bad of ["  ", "\0binary", "!!", "and the"])
    assert.throws(() => R.build([doc(bad)]));
  assert.equal(
    R.build([doc("# Isolated heading")]).search("isolated").answers[0].text,
    "# Isolated heading",
  );
});
test("source-specific offsets and ranking remain correct across a larger synthetic library", () => {
  const docs = Array.from({ length: 12 }, (_, i) =>
    doc(
      Array.from(
        { length: 45 },
        (_, j) => `Batch${i} reference code${i * 45 + j} amount ${j} units.`,
      ).join("\n"),
      "d" + i,
    ),
  );
  const cat = R.build(docs);
  assert.equal(cat.passages.length, 540);
  for (const id of [0, 12, 277, 433, 539]) {
    const a = cat.search("batch" + Math.floor(id / 45) + " code" + id)
      .answers[0];
    assert.equal(a.p.doc, "d" + Math.floor(id / 45));
    assert.equal(a.p.n, (id % 45) + 1);
  }
});
