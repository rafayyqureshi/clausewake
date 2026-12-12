"use strict";
const $ = (s) => document.querySelector(s);
const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const icon = (id, size = 17) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round">${shapes[id] || ""}</svg>`;
const button = (action, text, cls = "green", value = "") =>
  `<button class="${cls}" type="button" data-action="${action}" data-value="${esc(value)}">${text}</button>`;
const mini = (action, label, image, val = "", disabled = false) =>
  `<button type="button" class="mini" aria-label="${label}" title="${label}" data-action="${action}" data-value="${val}" ${disabled ? "disabled" : ""}>${icon(image)}</button>`;
const fmt = (n, label) => n + " " + label + (n === 1 ? "" : "s");
const meter = (v) =>
  `<span class="track"><span style="width:${Math.min(100, v * 100)}%"></span></span>`;
const R = Retrieval,
  C = Collection;
const demo = R.build(C.docs);
const first = C.cases[0][0];
let index = demo,
  result = null,
  active = null,
  reading = null,
  expanded = false,
  serial = 0,
  toastTimer,
  evaluationMode = "hybrid";
const modal = $("#modal");
const docFor = (id) => index.docs.find((d) => d.id === id);
const passage = (p, idx = index) =>
  idx.docs.find((d) => d.id === p.doc)?.title + " · ¶ " + p.n;
const sampleLinks = [
  ["Meadow water", 0],
  ["Pollinators", 4],
  ["Trail repairs", 7],
  ["Night temperatures", 9],
];
document
  .querySelectorAll("i[data-icon]")
  .forEach(
    (el) =>
      (el.outerHTML = icon(
        el.dataset.icon,
        el.parentElement.id === "ask" ? 21 : 17,
      )),
  );
function notify(msg) {
  const el = $("#notice");
  el.hidden = false;
  el.textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 3200);
}
function dialog(title, body) {
  modal.innerHTML = `<div class="modalhead"><h2 id="modalTitle">${title}</h2>${mini("close", "Close", "x")}</div>${body}`;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function workspace(query, docId = null) {
  $("#fileCount").textContent = index.docs.length;
  $("#indexStats").textContent =
    fmt(index.docs.length, "source") +
    " · " +
    fmt(index.passages.length, "indexed passage");
  $("#query").value = query;
  const isDemo =
    index.docs.length === C.docs.length && index.docs.every((d) => d.seed);
  $("#suggestions").innerHTML = isDemo
    ? `<span>Try</span>` +
      sampleLinks
        .filter(([, i]) => C.cases[i][0] !== query)
        .slice(0, 3)
        .map(([text, n]) => button("sample", text, "", n))
        .join("")
    : `${icon("library")} Searching ${fmt(index.docs.length, "source")} in this tab ${button("library", "Manage library", "")}`;
  result = query ? index.search(query) : null;
  expanded = false;
  active = result?.answers[0]?.p.id || null;
  reading =
    docId ||
    result?.answers[0]?.p.doc ||
    result?.items[0]?.p.doc ||
    index.docs[0]?.id;
  renderResult();
  renderReader();
}
function renderResult() {
  const panel = $("#result");
  if (!index.docs.length) {
    panel.innerHTML = `<div class="card empty"><h2>Your library is empty</h2><p>Add a plain text or Markdown file to search, or bring back the example field notes.</p>${button("import", "Add a source")}${button("reset", "Restore sample library", "link")}</div>`;
    return;
  }
  if (!result) {
    panel.innerHTML = `<div class="card empty"><h2>Ready to search</h2><p>Ask a specific question above. Matching sentences will appear here, with links to their exact positions in your sources.</p>${button("focus", "Write a question")}</div>`;
    return;
  }
  const { items, answers } = result;
  const body = answers.length
    ? `<div class="card">
    <div class="cardheading"><h2>${icon("book-open-text", 23)}Answer</h2><span class="tag">${fmt(answers.length, "citation")}</span></div>
    ${answers.map((a, i) => `<p class="answer">${esc(a.text)}<button type="button" class="cite" data-action="select" data-value="${a.p.id}" aria-label="Go to citation ${i + 1}" aria-pressed="${active === a.p.id}">${i + 1}</button></p>`).join("")}
    <div class="details"><span>Extracted from ${fmt(new Set(answers.map((a) => a.p.doc)).size, "source")}</span>${button("copy", icon("copy", 15) + "Copy answer", "link")}</div>
  </div>`
    : `<div class="card empty"><h2>No supported answer</h2><p>${!result.words.length ? "Use a specific subject, name or phrase." : items.length ? "Some words match, but no passage has enough evidence to quote. Try a shorter, more focused question." : "None of the sources matched your question. Try a different phrase or add a relevant document."}</p>${button("focus", "Refine question", "outline")}</div>`;
  const ranks = items
    .slice(0, expanded ? 30 : 3)
    .map(({ p, score, matched }) => {
      const doc = docFor(p.doc);
      return `<button class="rank" data-action="select" data-value="${p.id}" aria-pressed="${p.id === active}">
      <span class="box">${icon("file-chart-column", 19)}</span>
      <span class="txt"><span class="title">${esc(doc.title)}</span><small>Passage ${p.n} · ${matched.length} of ${fmt(result.terms.length, "concept")}</small></span>
      <span class="score" aria-label="Hybrid score ${score.toFixed(2)}">${score.toFixed(2)}${meter(score)}</span>
    </button>`;
    })
    .join("");
  panel.innerHTML =
    body +
    (items.length
      ? `<div class="line listhead"><h2>Ranked passages</h2>${button("method", "Score details " + icon("circle-help", 15), "link")}</div>
    <div class="ranks">${ranks}</div>${items.length > 3 ? `<div class="dialogline">${button("expand", expanded ? "Show fewer" : "View top " + Math.min(30, items.length), "link")}</div>` : ""}`
      : "");
}
function select(id) {
  const hit = result?.items.find((row) => row.p.id === id);
  if (!hit) return;
  active = id;
  reading = hit.p.doc;
  if (result.items.indexOf(hit) > 2 && !expanded) {
    expanded = true;
    renderResult();
  }
  document
    .querySelectorAll('[data-action="select"]')
    .forEach((el) =>
      el.setAttribute("aria-pressed", String(el.dataset.value === id)),
    );
  renderReader();
  if (matchMedia("(max-width:850px)").matches)
    $("#reader").scrollIntoView({ block: "start" });
}
function renderReader() {
  const panel = $("#reader"),
    doc = docFor(reading);
  panel.hidden = !doc;
  if (!doc) return;
  const parts = index.all.filter((p) => p.doc === reading);
  const selected = parts.find((p) => p.id === active);
  const items = (result?.items || []).slice(0, 30);
  const n = items.findIndex((i) => i.p.id === active);
  panel.innerHTML = `<div class="readtop"><h2>${icon("book-open", 22)}Source reader</h2>
    <div class="flex">${mini("jump", "Previous ranked passage", "chevron-left", n - 1, n < 1)}${mini("jump", "Next ranked passage", "chevron-right", n + 1, n + 1 >= items.length)}</div></div>
    <div class="selector">${icon("files")}<select id="choose" aria-label="Read source">${index.docs.map((d) => `<option value="${d.id}" ${d.id === reading ? "selected" : ""}>${esc(d.title)}</option>`).join("")}</select>${icon("chevron-down")}</div>
    <div class="readerBody" tabindex="0" aria-label="Source text for ${esc(doc.title)}">
    ${parts
      .map((p) => {
        const on = p.id === active;
        const quote = result?.answers.find((a) => a.p.id === p.id);
        let text = esc(p.heading ? p.text.replace(/^#{1,6}\s+/, "") : p.text);
        if (quote)
          text =
            esc(doc.text.slice(p.start, quote.start)) +
            "<mark>" +
            esc(quote.text) +
            "</mark>" +
            esc(doc.text.slice(quote.end, p.end));
        else if (on) text = "<mark>" + esc(p.text) + "</mark>";
        return `<div class="para${p.heading ? " head" : ""}${on ? " active" : ""}"><small>${String(p.n).padStart(2, "0")}</small><div>${text}</div></div>`;
      })
      .join("")}</div>
    <div class="readbottom"><span class="flex">${icon("highlighter", 15)}${selected ? "Passage " + selected.n + " of " + parts.length : fmt(parts.length, "passage")}</span>
    ${doc.seed ? "<span>Fictional field notes</span>" : "<span>Local document</span>"}</div>`;
  const scroller = panel.querySelector(".readerBody"),
    target = scroller.querySelector(".active");
  if (target) {
    const hit = target.querySelector("mark") || target;
    scroller.scrollTop =
      hit.getBoundingClientRect().top -
      scroller.getBoundingClientRect().top -
      Math.min(115, scroller.clientHeight * 0.23);
  }
  $("#choose").onchange = (e) => {
    reading = e.currentTarget.value;
    const p = items.find((i) => i.p.doc === reading);
    if (p) select(p.p.id);
    else {
      active = null;
      renderResult();
      renderReader();
    }
    $("#choose").focus({ preventScroll: true });
  };
}
function library() {
  const list = index.docs
    .map(
      (d) =>
        `<div class="fileitem">${button("read", icon("book-text", 21) + `<span>${esc(d.title)}<small>${d.seed ? "Sample" : "Local"} · ${d.text.length.toLocaleString()} characters</small></span>`, "file", d.id)}${mini("remove", "Remove source", "trash-2", d.id)}</div>`,
    )
    .join("");
  dialog(
    "Source library",
    `<p>Your documents stay in this tab. Reloading clears imports and restores the fictional Alder Basin collection.</p>
    ${list || "<p>No sources yet.</p>"}<div class="dialogline">${button("reset", "Reset demo", "outline")}${button("import", icon("plus") + "Add source")}</div>`,
  );
}
function importDialog(paste = false) {
  dialog(
    "Add a source",
    `<p>Read plain text or Markdown locally. This session holds up to 24 documents, 160,000 characters and 1,000 passages.</p>
    <div class="tabs"><button data-action="import" aria-pressed="${!paste}">Upload files</button><button data-action="paste" aria-pressed="${paste}">Paste text</button></div>
    <form id="importForm" autocomplete="off">
    ${paste ? `<label>Document title<input name="title" maxlength="110" required placeholder="Meeting notes"></label><label>Document text<textarea rows="7" name="text" required placeholder="Paste paragraphs here"></textarea></label>` : `<label class="drop">${icon("file-up", 26)}Choose .txt, .md or .markdown files<input type="file" accept=".txt,.md,.markdown" name="docs" multiple required></label>`}
    ${index.docs.some((d) => d.seed) ? '<label style="display:flex"><input name="hide" type="checkbox" checked> Remove example documents from this search</label>' : ""}
    <p class="danger" role="alert" id="error"></p><button class="green" type="submit">Add to library</button></form>`,
  );
  $("#importForm").onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target,
      submit = form.querySelector("button[type=submit]"),
      error = form.querySelector("#error");
    const old = index.docs.filter(
      (d) => !d.seed || !form.elements.hide?.checked,
    );
    const fresh = [];
    submit.disabled = true;
    try {
      if (paste) {
        const title = form.elements.title.value.trim();
        if (!title) throw Error("Give this source a title.");
        fresh.push({
          id: "local" + ++serial,
          title,
          text: form.elements.text.value,
        });
      } else {
        const files = Array.from(form.elements.docs.files);
        if (files.length + old.length > R.limits.files)
          throw Error("Use at most 24 files in this session.");
        if (files.reduce((sum, f) => sum + f.size, 0) > 640000)
          throw Error("Choose smaller UTF-8 text files.");
        for (const file of files) {
          if (!/\.(txt|md|markdown)$/i.test(file.name))
            throw Error("Please choose .txt, .md or .markdown files.");
          let text;
          try {
            text = new TextDecoder("utf-8", { fatal: true }).decode(
              await file.arrayBuffer(),
            );
          } catch {
            throw Error("Could not read this file. Save it as UTF-8 text.");
          }
          fresh.push({ id: "local" + ++serial, title: file.name, text });
        }
      }
      if (!modal.open || !form.isConnected) return;
      const names = new Set(old.map((d) => d.title));
      for (const d of fresh) {
        if (names.has(d.title))
          throw Error(
            "A document with that title exists. Choose a different name.",
          );
        names.add(d.title);
      }
      index = R.build([...old, ...fresh]);
      modal.close();
      location.hash = "research";
      workspace("", fresh[0].id);
      $("#query").focus();
      notify(fmt(fresh.length, "document") + " added");
    } catch (err) {
      error.textContent = err.message;
    } finally {
      submit.disabled = false;
    }
  };
}
function confirmChange(id) {
  const reset = !id,
    d = docFor(id);
  dialog(
    reset ? "Restore the sample library?" : "Remove this source?",
    `<p>${reset ? "This clears all imports from this tab and brings back the four fictional field notebooks." : "Remove “" + esc(d.title) + "” from the current session? The original file on your device is unchanged."}</p><div class="dialogline">${button("library", "Cancel", "outline")}${button(reset ? "restore" : "delete", reset ? "Restore demo" : "Remove", "green", id || "")}</div>`,
  );
}
function method() {
  const rows = result?.items.slice(0, expanded ? 30 : 3) || [];
  dialog(
    "How ranking works",
    `<p>The hybrid score combines 50% keyword relevance (BM25), 25% latent similarity and 25% query concept coverage. A score near one is a strong text match. It is not a probability of correctness.</p>
    <p>Word families connect related terms such as rain and rainfall. A compact ${index.rank}-dimensional projection learns additional context from the current library.</p>
    <p>A quoted passage needs a score of at least 0.22 and at least half of the query concepts. Multi-concept questions require two or more matches. The selected sentence must cover at least 40%. Verify meaning in the original text.</p>
    ${rows
      .map(
        (i) => `<div class="breakdown"><h3>${esc(passage(i.p))}</h3>
      ${[
        ["BM25 scaled", i.lexical],
        ["Latent cosine", i.semantic],
        ["Coverage", i.coverage],
        ["Hybrid", i.score],
      ]
        .map(
          ([name, v]) =>
            `<div class="barline"><span>${name}</span>${meter(v)}<b>${v.toFixed(3)}</b></div>`,
        )
        .join("")}
      <p class="muted">Matched roots · ${esc(i.matched.join(", "))}</p></div>`,
      )
      .join("")}`,
  );
}
function evalPage() {
  const data = R.evaluate(demo, C.cases, evaluationMode);
  const metrics = [
    [
      "Top citation",
      data.correct + " / " + data.positive,
      "Correct first passage",
    ],
    [
      "Hit rate @ 3",
      data.hits + " / " + data.positive,
      "Relevant in top three",
    ],
    ["Mean reciprocal rank", data.mrr.toFixed(3), "Higher is better"],
    [
      "Abstentions",
      data.abstained + " / " + data.negative,
      "Unanswerable prompts",
    ],
  ];
  $("#evaluation").innerHTML =
    `<div class="eyebrow">Alder Basin · Demo collection</div>
  <h1>Retrieval evaluation</h1><p class="lead">Compare two search methods on 12 questions with a labeled source passage and 4 without an answer. These hand-written checks run on the four original documents, separate from your imports.</p>
  <div class="tabs"><button aria-pressed="${evaluationMode === "hybrid"}" data-action="mode" data-value="hybrid">Hybrid</button><button aria-pressed="${evaluationMode === "bm25"}" data-action="mode" data-value="bm25">BM25 only</button></div>
  <div class="metrics">${metrics.map(([label, count, help]) => `<div class="metric"><span>${label}</span><b>${count}</b><small>${help}</small></div>`).join("")}</div>
  <div class="casebox"><table><thead><tr><th>Question</th><th>Expected passage</th><th>Rank</th><th>Result</th><th>Inspect</th></tr></thead>
  <tbody>${data.rows
    .map(
      (r, i) =>
        `<tr><td>${esc(r.query)}</td><td>${
          r.gold
            ? esc(
                passage(
                  demo.all.find((p) => p.id === r.gold),
                  demo,
                ),
              )
            : "Abstain"
        }</td><td>${r.rank || "—"}</td><td><span class="${r.pass ? "pass" : "fail"}">${icon(r.pass ? "circle-check" : "circle-alert", 16)} ${r.pass ? "Pass" : "Miss"}</span></td><td>${button("case", "Review", "link", i)}</td></tr>`,
    )
    .join("")}</tbody></table></div>
  <p class="muted">A pass means the first quoted passage matches the label, or the system correctly declined to answer. The rank column measures retrieval before the answer filter. This small example suite cannot estimate production accuracy.</p>`;
  $("#indexStats").textContent = "16 demo queries · 4 sample sources";
}
function review(n) {
  const [q, gold] = C.cases[n],
    out = demo.search(q, evaluationMode);
  const p = demo.all.find((p) => p.id === gold);
  dialog(
    "Query review",
    `<h3>${esc(q)}</h3>
  <div class="breakdown"><div class="eyebrow">Expected evidence</div>${p ? `<p>${esc(p.text)}</p><p class="muted">${esc(passage(p, demo))}</p>` : "<p>Abstain</p>"}</div>
  <div class="breakdown"><div class="eyebrow">${evaluationMode === "hybrid" ? "Hybrid" : "BM25"} · First citation</div>${out.answers.length ? `<p>${esc(out.answers[0].text)}</p><p class="muted">${esc(passage(out.answers[0].p, demo))}</p>` : "<p>No supported answer</p>"}</div>
  <div class="breakdown"><div class="eyebrow">Top retrievals</div>${
    out.items
      .slice(0, 3)
      .map(
        (i) =>
          `<p class="muted">${esc(passage(i.p, demo))} · ${i.score.toFixed(3)}</p>`,
      )
      .join("") || "No matches"
  }</div>`,
  );
}
function view() {
  const evaluation = location.hash === "#evaluation";
  $("#research").hidden = evaluation;
  $("#evaluation").hidden = !evaluation;
  for (const [id, current] of [
    ["research", !evaluation],
    ["evaluation", evaluation],
  ]) {
    const link = $("#" + id + "Tab");
    if (current) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (evaluation) evalPage();
  else {
    $("#indexStats").textContent =
      fmt(index.docs.length, "source") +
      " · " +
      fmt(index.passages.length, "indexed passage");
    renderReader();
  }
  window.scrollTo(0, 0);
}
async function copyAnswer() {
  const text =
    result.answers.map((a, i) => a.text + " [" + (i + 1) + "]").join("\n\n") +
    "\n\n" +
    result.answers
      .map((a, i) => "[" + (i + 1) + "] " + passage(a.p))
      .join("\n");
  try {
    await navigator.clipboard.writeText(text);
    notify("Answer and citations copied");
  } catch {
    dialog(
      "Copy answer",
      `<p>Copy the selected text and citations.</p><textarea readonly style="width:100%;margin-top:14px" rows="8">${esc(text)}</textarea>`,
    );
    modal.querySelector("textarea").select();
  }
}
$("#ask").onsubmit = (e) => {
  e.preventDefault();
  const question = $("#query").value.trim();
  if (!question) {
    $("#query").focus();
    notify("Enter a question first.");
    return;
  }
  workspace(question);
};
document.addEventListener("click", (e) => {
  const target = e.target.closest("button[data-action]");
  if (!target || target.disabled) return;
  const v = target.dataset.value;
  switch (target.dataset.action) {
    case "library":
      library();
      break;
    case "import":
      importDialog();
      break;
    case "paste":
      importDialog(true);
      break;
    case "close":
      modal.close();
      break;
    case "focus":
      $("#query").focus();
      $("#query").select();
      break;
    case "sample":
      workspace(C.cases[Number(v)][0]);
      break;
    case "copy":
      copyAnswer();
      break;
    case "select":
      select(v);
      break;
    case "expand":
      expanded = !expanded;
      renderResult();
      break;
    case "jump":
      select(result.items[Number(v)].p.id);
      break;
    case "method":
      method();
      break;
    case "read":
      modal.close();
      location.hash = "research";
      reading = v;
      active = null;
      renderResult();
      renderReader();
      $("#reader").scrollIntoView({ block: "nearest" });
      break;
    case "remove":
      confirmChange(v);
      break;
    case "reset":
      confirmChange();
      break;
    case "delete":
      index = R.build(index.docs.filter((d) => d.id !== v));
      modal.close();
      location.hash = "research";
      workspace(result?.query || "");
      notify("Source removed");
      break;
    case "restore":
      index = demo;
      modal.close();
      location.hash = "research";
      workspace(first);
      notify("Demo restored");
      break;
    case "mode":
      evaluationMode = v;
      evalPage();
      break;
    case "case":
      review(Number(v));
      break;
  }
});
window.addEventListener("hashchange", view);
workspace(first);
view();
