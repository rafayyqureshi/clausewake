const test = require("node:test"),
  assert = require("node:assert/strict"),
  C = require("../web/core.js");
test("reordered numeric edit", () => {
  let rows = C.compare(
    "Delivery costs $30. Returns allowed.",
    "Returns allowed. Delivery costs $50.",
    require("../web/retrieval").tokenize,
  );
  assert.match(rows[0].changes[0], /Numbers/);
  assert.equal(rows[0].after, "Delivery costs $50.");
});
test("negative clause", () => {
  assert.ok(
    C.compare(
      "We store files.",
      "We do not store files.",
      require("../web/retrieval").tokenize,
    )[0].changes.includes("Polarity flag"),
  );
});
