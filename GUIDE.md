# Clausewake

A weighted match on normalized word sets pairs clauses across both drafts. Numbers and polarity are checked separately. Review suggested pairs yourself. This heuristic can miss paraphrases and cannot establish contractual meaning.

## Lab companion

Open [Ask documents](web/lab.html) for the separate Marginalia workspace. The following notes refer to that companion.

# Marginalia

Marginalia answers questions over a small document collection by returning exact, verifiable quotations. Open a citation to read it alongside the surrounding material. A second view compares the retrieval methods against a labeled example collection.

## Try it

1. Open `web/index.html` directly in a modern browser or serve `web/` as a static folder. The app starts with a question about a restored meadow and four fictional Alder Basin field notebooks.
2. Select citation 2 to see the measurement in context. Use the source menu to read a different document. Choose **Score details** to inspect lexical relevance, latent cosine and coverage for each visible passage.
3. Search for “What was the price of path repairs?” to exercise vocabulary expansion. Search for “What is the meadow parking tariff?” to see a weak retrieval without a quoted answer.
4. In **Evaluation**, switch between **Hybrid** and **BM25 only**. Review any row to compare the expected passage, the first returned quotation and the highest-ranked candidates. These checks use the original four documents even if you have changed your library.
5. Select **Add source** to paste a titled document or import one or more UTF-8 `.txt`, `.md` or `.markdown` files. A checked box removes the examples from your working collection. Imports append to existing personal sources. **Library** lets you open or remove documents and restore the sample collection.

### Data boundaries

The app works in tab memory with no model downloads, external services, API credentials, telemetry, document persistence or service worker. Reloading restores the example collection. Choosing **Copy answer** writes evidence and source labels to the system clipboard, which may outlive the session. Ordinary browser history and device policies still apply.

A library accepts 24 documents, 160,000 UTF-16 code units and 1,000 displayed passages, including headings. Search accepts 280 code units. Titles must be unique. The importer rejects non-text extensions, unreadable UTF-8, null bytes, empty documents and documents without searchable words. The new index replaces the old one only after the entire import has validated. Source strings are escaped for display. Markdown headings are styled, and the remaining content is displayed as literal text.

## Retrieval design

**Passages and provenance.** Each nonblank line becomes a passage. Lines exceeding 560 UTF-16 units split near a word boundary when possible. The reader numbers headings as well as body passages. Headings stay out of search when that document has searchable body text. Each indexed row keeps its source ID, displayed position and original half-open text offsets. A quotation carries its own offsets within that source. Citation navigation highlights the exact span even when a phrase appears more than once.

**Lexical signal.** Lowercase Unicode tokenization, English stopword removal and conservative plural handling precede a BM25 search over distinct query terms. For a term with document frequency `df` across `N` passages, the implementation uses

`idf = ln(1 + (N − df + 0.5) / (df + 0.5))`

`contribution = idf × 2.2 f / (f + 1.2 × (0.25 + 0.75 × length / meanLength))`

Here `f` counts occurrences in the passage. The hybrid channel divides the sum by the sum of query IDFs and clips at one. The baseline ranks with the original unsquashed BM25 sum.

**Local semantic signal.** A small, transparent English vocabulary maps word families such as “rain” and “rainfall” to the same concept. The app builds a sparse passage-by-concept matrix `X` with log term frequencies, smoothed inverse frequencies and unit-length rows. A deterministic block power iteration approximates the dominant left singular subspace. Five iterations multiply columns by `X Xᵀ` through sparse products, followed by modified Gram–Schmidt. Near-zero columns drop out. The basis `Q` has at most 16 columns. The term map `Xᵀ Q` embeds passages and a query in the same compact space. Similarity is the nonnegative cosine of these embeddings. The four sample documents produce nine dimensions from 26 searchable passages. Rebuilding a library refits this projection from its current contents.

**Ranking and extraction.** A candidate requires at least one matching concept. Its hybrid score is `0.50 × scaled BM25 + 0.25 × latent cosine + 0.25 × concept coverage`. Coverage divides matched distinct query concepts by all distinct query concepts. Scores describe relative text matches and have no calibrated probability interpretation.

A quotation requires a score of 0.22 or higher, at least 50% coverage and at least two distinct matches for multi-concept queries. The best sentence must cover 40% or more of the query concepts. The app keeps up to two distinct quotations. A second quotation must score at least 62% of the first passage’s score. Weak matches can remain visible as ranked passages even when extraction abstains. The comparison baseline uses the same cutoffs on raw BM25 and unexpanded query terms. The absolute score scales differ, so the baseline comparison includes threshold effects.

## Reproducibility and validation

No build, package installation or training service is required. From the project root run the tests with Node.js 20 or later.

```sh
node --test tests/*.test.cjs
```

The 11 tests check the labeled example suite, exact offsets, Unicode and Markdown, long unbroken strings, vocabulary expansion, rank-deficient inputs, sentence selection, BM25 length normalization, abstention, validation limits and retrieval over 540 synthetic passages. All 11 passed locally. The source files in `web/` are also the runnable application.

| Method | Correct first citation | Correct passage in top 3 | Mean reciprocal rank | Correct abstentions |
| --- | ---: | ---: | ---: | ---: |
| Hybrid | 12/12 | 12/12 | 1.000 | 4/4 |
| BM25 only | 10/12 | 12/12 | 0.903 | 4/4 |

The first three metrics use 12 answerable queries with one labeled passage each. Reciprocal rank averages `1 / rank` before extraction, with zero for a missing target. The fourth metric counts four unrelated or insufficiently supported queries. These original, hand-written examples exercise implementation behavior. They share vocabulary and design choices with the search engine, so the numbers do not estimate real-world quality. The two baseline misses involve “footpath” and “price of path repairs.” Family expansion contributes directly to those results. Isolating latent projection gains would require a separate ablation and independent examples.

## Limitations and interview discussion

- A quote may be relevant yet miss a qualification in the next sentence. The reader keeps neighboring text visible. This system does not infer entailment, combine numerically distinct claims or resolve contradictory sources.
- The vocabulary is English-oriented and the tokenizer needs word boundaries. Generic synonyms can introduce false positives, while unknown terms, negations and abbreviations can defeat coverage or sentence splitting. Very small collections offer little context for learning useful semantic structure.
- Indexing runs synchronously. Sparse operations avoid explicitly forming a dense passage-by-passage Gram matrix. For a larger collection, measure build latency, move fitting to a worker, benchmark inverted indexes and compare candidate recall before changing the semantic model.
- In an interview, explain why source offsets are stronger provenance than re-searching a quote, how score normalization changes the hybrid ranking and why retrieval success can coexist with abstention. For a defensible production study, hold out documents, collect independent paraphrases and hard negatives, tune thresholds on development data and estimate precision versus answer rate.

## Reading and credits

The example notebooks, labels, landscape canvas and book-and-leaf mark are original demo material. The figures in the notebooks are invented for this collection. The interface uses local Inter under the SIL Open Font License and Lucide icons under their ISC and MIT notices.

- [Apache Lucene BM25Similarity](https://lucene.apache.org/core/9_10_0/core/org/apache/lucene/search/similarities/BM25Similarity.html) gives the parameter and inverse-frequency conventions.
- [Manning, Raghavan and Schütze, Introduction to Information Retrieval](https://nlp.stanford.edu/IR-book/pdf/irbookprint.pdf) covers probabilistic retrieval and latent semantic indexing.
- [Halko, Martinsson and Tropp, Finding Structure with Randomness](https://arxiv.org/abs/0909.4061) provides background on randomized low-rank matrix approximation.

