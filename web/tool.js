panel(
  "Review queue",
  '<div class="list" id="changes"></div>',
  btn("export", "↓  Change log") + btn("reset", "Example"),
  '<label>Original<textarea maxlength="9000" id="a" rows="6"></textarea></label><label>Revision<textarea maxlength="9000" id="b" rows="6"></textarea></label>' +
    btn("check", "Compare drafts", true) +
    '<p class="note">One clause per line works best. Text stays on your device.</p>',
);
let pairs = [];
function compare() {
  note("");
  el("export").disabled = true;
  el("changes").innerHTML = "";
  text("status", "Awaiting drafts");
  try {
    pairs = Core.compare(el("a").value, el("b").value, Retrieval.tokenize);
    let flags = pairs.filter((r) => r.changes.length);
    text("status", flags.length + " flagged");
    el("changes").innerHTML =
      flags
        .map(
          ({ before, after, changes }) =>
            '<section class="item"><b>' +
            esc(changes.join("   /   ")) +
            "</b>" +
            (before ? "<p>−  " + esc(before) + "</p>" : "") +
            (after ? "<div>+  " + esc(after) + "</div>" : "") +
            "</section>",
        )
        .join("") || "<p>No differences detected.</p>";
    el("export").disabled = false;
  } catch (e) {
    note(e.message);
  }
}
function sample() {
  el("a").value =
    "Returns are accepted within 30 days.\nDelivery is free above $50.\nThe trial will not renew automatically.\nEmail support is included.";
  el("b").value =
    "Delivery is free above $80.\nReturns are accepted within 14 days.\nThe trial will renew automatically.\nEmail support is included.\nPremium members get weekend support.";
  compare();
}
el("check").onclick = compare;
el("reset").onclick = sample;
el("export").onclick = () =>
  save("changes.json", JSON.stringify(pairs, null, 2));
for (let id of ["a", "b"])
  el(id).oninput = () => {
    el("export").disabled = true;
    text("status", "Draft changed");
  };
sample();
