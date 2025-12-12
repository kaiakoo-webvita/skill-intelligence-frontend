import "./style.css";

const VERSION = "SI v0.2.0 (clean)";

const I18N = {
  de: {
    brand: "Skill - Intelligence",
    claim: "Saubere Demo. Stabiler Kern. Jetzt erst Features.",
    language: "Sprache",
    cvLabel: "CV-Kurztext",
    cvHint: "3–8 Sätze. Fokus: Tätigkeiten, Stärken, Tools, Branchen.",
    jobLabel: "Stellenprofil",
    jobHint: "Kopiere die wichtigsten Anforderungen (Aufgaben, Skills, Umfeld).",
    valuesTitle: "Wertekompass",
    appetence: "Appetenz (zieht an)",
    aversion: "Aversionswerte (stößt ab)",
    valuesHint: "Klick: auswählen/abwählen. Wir nutzen das zunächst als Zusatzsignal.",
    tilesTitle: "Analyse",
    score: "SCORE",
    match: "MATCH",
    gap: "GAP",
    scoreHint: "Schätzwert (0–100) aus Text-Overlap + grobem Werte-Signal.",
    matchHint: "Überschneidungen (Begriffe/Skills), die wir finden.",
    gapHint: "Begriffe/Skills aus dem Stellenprofil, die im CV fehlen.",
    jsonTitle: "JSON-Profilobjekt (Preview)",
    jobsBtn: "Jobs suchen (Stub)",
    jobsNote:
      "Platzhalter ohne Webzugriff. Echte Suche bauen wir danach sauber via Netlify Function/Proxy.",
    jobsResults: "Platzhalter-Ergebnisse",
    emptyJobs: "Noch keine Ergebnisse. Button drücken.",
    emptyInput: "Trag erst CV-Kurztext und Stellenprofil ein.",
    footer: "Offline-Demo. Stabil. Keine CORS-Fallen."
  },
  en: {
    brand: "Skill - Intelligence",
    claim: "Clean demo. Stable core. Features later.",
    language: "Language",
    cvLabel: "Short CV text",
    cvHint: "3–8 sentences. Focus: work, strengths, tools, industries.",
    jobLabel: "Job profile",
    jobHint: "Paste key requirements (tasks, skills, context).",
    valuesTitle: "Values compass",
    appetence: "Approach values (attractors)",
    aversion: "Avoidance values (repellents)",
    valuesHint: "Click to toggle. For now: light extra signal.",
    tilesTitle: "Analysis",
    score: "SCORE",
    match: "MATCH",
    gap: "GAP",
    scoreHint: "Estimate (0–100) from text overlap + light values signal.",
    matchHint: "Overlaps (terms/skills) we detect.",
    gapHint: "Terms/skills from the job profile missing in the CV text.",
    jsonTitle: "Profile JSON (Preview)",
    jobsBtn: "Search jobs (stub)",
    jobsNote:
      "Placeholder without web access. Real search will come next via Netlify Function/proxy.",
    jobsResults: "Placeholder results",
    emptyJobs: "No results yet. Click the button.",
    emptyInput: "Please enter CV text and job profile first.",
    footer: "Offline demo. Stable. No CORS traps."
  }
};

const APPETENCE = [
  { de: "Autonomie", en: "Autonomy" },
  { de: "Wachstum", en: "Growth" },
  { de: "Sinn", en: "Meaning" },
  { de: "Klarheit", en: "Clarity" },
  { de: "Gestaltung", en: "Craft" },
  { de: "Lernen", en: "Learning" },
  { de: "Verantwortung", en: "Responsibility" },
  { de: "Teamgeist", en: "Team spirit" }
];

const AVERSION = [
  { de: "Chaos", en: "Chaos" },
  { de: "Mikromanagement", en: "Micromanagement" },
  { de: "Stillstand", en: "Stagnation" },
  { de: "Politik", en: "Office politics" },
  { de: "Unklarheit", en: "Ambiguity" },
  { de: "Überstunden", en: "Overtime" },
  { de: "Ellenbogen", en: "Cut-throat" },
  { de: "Leerlauf", en: "Idle time" }
];

const STOPWORDS = new Set([
  "und","oder","aber","denn","weil","dass","dies","diese","dieser","ein","eine","einer","einem","einen",
  "ich","du","er","sie","es","wir","ihr","man","mit","ohne","für","von","im","in","am","an","auf","aus",
  "bei","zum","zur","als","ist","sind","war","waren","sein","haben","hat","habe","nicht","nur","auch","sehr",
  "mehr","weniger","sowie","wenn","dann","über","unter","zwischen","durch","gegen","bis","nach","vor","seit",
  "and","or","but","because","that","this","these","those","a","an","the","i","you","he","she","it","we","they",
  "with","without","for","from","in","on","at","to","of","as","is","are","was","were","be","been","have","has",
  "not","only","also","very","more","less","if","then","over","under","between","through","against","until","after",
  "before","since"
]);

const state = {
  lang: "de",
  cvText: "",
  jobText: "",
  appetence: new Set(),
  aversion: new Set(),
  jobs: []
};

const $ = (sel) => document.querySelector(sel);
const t = (k) => I18N[state.lang][k] ?? k;

function esc(str) {
  return (str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function norm(str) {
  return (str || "")
    .toLowerCase()
    .replace(/[’'`]/g, "")
    .replace(/[^a-zäöüß0-9+\-/#.\s]/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(str) {
  const raw = norm(str).split(" ").map(s => s.trim()).filter(Boolean);
  const out = [];
  for (const w of raw) {
    if (w.length < 3) continue;
    if (STOPWORDS.has(w)) continue;
    out.push(w);
  }
  return out;
}

function uniq(arr) { return Array.from(new Set(arr)); }

function top(tokens, n = 6) {
  const m = new Map();
  for (const w of tokens) m.set(w, (m.get(w) || 0) + 1);
  return Array.from(m.entries()).sort((a,b) => b[1]-a[1]).map(([k]) => k).slice(0,n);
}

function analysis() {
  const cv = uniq(tokenize(state.cvText));
  const job = uniq(tokenize(state.jobText));
  const cvSet = new Set(cv);
  const jobSet = new Set(job);

  const match = [];
  const gap = [];
  for (const term of jobSet) (cvSet.has(term) ? match : gap).push(term);

  let valuesSignal = 0;
  const jobNorm = norm(state.jobText);

  for (const v of state.appetence) if (jobNorm.includes(norm(v))) valuesSignal += 2;
  for (const v of state.aversion) if (jobNorm.includes(norm(v))) valuesSignal -= 3;
  valuesSignal = Math.max(-12, Math.min(10, valuesSignal));

  const base = job.length ? (match.length / job.length) : 0;
  const scoreRaw = Math.round(base * 90 + (valuesSignal + 12) * (10 / 22));
  const score = Math.max(0, Math.min(100, scoreRaw));

  return {
    score,
    matchCount: match.length,
    gapCount: gap.length,
    matchTerms: match.sort(),
    gapTerms: gap.sort(),
    cvKeywords: top(tokenize(state.cvText), 6),
    jobKeywords: top(tokenize(state.jobText), 6),
    valuesSignal
  };
}

function profile() {
  const a = analysis();
  return {
    meta: { app: "Skill-Intelligence", version: VERSION, language: state.lang, createdAt: new Date().toISOString() },
    input: { cvShortText: state.cvText, jobProfileText: state.jobText },
    values: { appetence: Array.from(state.appetence), aversion: Array.from(state.aversion) },
    analysis: a,
    jobsStub: { results: state.jobs }
  };
}

function chipLabel(v) { return state.lang === "de" ? v.de : v.en; }

function chipHtml(v, kind) {
  const label = chipLabel(v);
  const set = kind === "appetence" ? state.appetence : state.aversion;
  const selected = set.has(label);
  return `<button class="chip ${selected ? "selected" : ""}" data-kind="${kind}" data-label="${esc(label)}" type="button">${esc(label)}</button>`;
}

function jobCard(job) {
  const tags = (job.tags || []).map(s => `<span class="tag">${esc(s)}</span>`).join("");
  return `
    <div class="jobCard">
      <div class="jobHead">
        <div class="jobTitle">${esc(job.title)}</div>
        <div class="jobMeta">${esc(job.meta || "")}</div>
      </div>
      <div class="jobBody">${esc(job.snippet || "")}</div>
      <div class="jobTags">${tags}</div>
    </div>
  `;
}

function migrate(list, oldSet, from, to) {
  const next = new Set();
  for (const it of list) {
    const fromLabel = from === "de" ? it.de : it.en;
    const toLabel = to === "de" ? it.de : it.en;
    if (oldSet.has(fromLabel) || oldSet.has(toLabel)) next.add(toLabel);
  }
  return next;
}

function jobsStub() {
  const a = analysis();
  const core = a.jobKeywords.length ? a.jobKeywords : top(tokenize(state.jobText), 4);

  const baseTitle = state.lang === "de"
    ? `Rolle: ${core.slice(0,2).join(" / ") || "Profil"}`
    : `Role: ${core.slice(0,2).join(" / ") || "Profile"}`;

  const mk = (i) => ({
    title: i === 1 ? baseTitle : (state.lang === "de" ? `Alternative: ${core.slice(0,3).join(" / ")}` : `Alternative: ${core.slice(0,3).join(" / ")}`),
    meta: state.lang === "de" ? "Stub • keine API" : "Stub • no API",
    snippet: state.lang === "de"
      ? `Platzhalter. Keywords: ${core.slice(0,4).join(", ")}.`
      : `Placeholder. Keywords: ${core.slice(0,4).join(", ")}.`,
    tags: core.slice(0,6)
  });

  return [mk(1), mk(2), mk(3)];
}

function wire() {
  document.querySelectorAll("[data-lang]").forEach(btn => {
    btn.addEventListener("click", () => {
      const next = btn.getAttribute("data-lang");
      if (!next || next === state.lang) return;
      const old = state.lang;
      state.lang = next;
      state.appetence = migrate(APPETENCE, state.appetence, old, next);
      state.aversion = migrate(AVERSION, state.aversion, old, next);
      render();
    });
  });

  $("#cvText").addEventListener("input", (e) => { state.cvText = e.target.value; render(); });
  $("#jobText").addEventListener("input", (e) => { state.jobText = e.target.value; render(); });

  document.querySelectorAll(".chip").forEach(ch => {
    ch.addEventListener("click", () => {
      const kind = ch.getAttribute("data-kind");
      const label = ch.getAttribute("data-label");
      const set = kind === "appetence" ? state.appetence : state.aversion;
      set.has(label) ? set.delete(label) : set.add(label);
      render();
    });
  });

  $("#jobsBtn").addEventListener("click", () => {
    if (!norm(state.cvText) || !norm(state.jobText)) {
      state.jobs = [{
        title: state.lang === "de" ? "Hinweis" : "Note",
        meta: state.lang === "de" ? "Eingaben fehlen" : "Missing input",
        snippet: t("emptyInput"),
        tags: []
      }];
    } else {
      state.jobs = jobsStub();
    }
    render();
  });
}

function render() {
  const a = analysis();
  const p = profile();

  const appChips = APPETENCE.map(v => chipHtml(v, "appetence")).join("");
  const avChips = AVERSION.map(v => chipHtml(v, "aversion")).join("");

  const jobs = state.jobs.length
    ? state.jobs.map(jobCard).join("")
    : `<div class="muted">${esc(t("emptyJobs"))}</div>`;

  $("#app").innerHTML = `
    <div class="bg"></div>
    <div class="wrap">
      <header class="top">
        <div class="brand">
          <div class="logoMark" aria-hidden="true"></div>
          <div>
            <div class="title">${esc(t("brand"))} <span class="badge">${esc(VERSION)}</span></div>
            <div class="claim">${esc(t("claim"))}</div>
          </div>
        </div>

        <div class="lang">
          <span class="label">${esc(t("language"))}</span>
          <button class="pill ${state.lang === "de" ? "active" : ""}" data-lang="de">DE</button>
          <button class="pill ${state.lang === "en" ? "active" : ""}" data-lang="en">EN</button>
        </div>
      </header>

      <main class="grid">
        <section class="card span2">
          <h2>${esc(t("cvLabel"))}</h2>
          <p class="hint">${esc(t("cvHint"))}</p>
          <textarea id="cvText" rows="7" placeholder="...">${esc(state.cvText)}</textarea>

          <div class="divider"></div>

          <h2>${esc(t("jobLabel"))}</h2>
          <p class="hint">${esc(t("jobHint"))}</p>
          <textarea id="jobText" rows="7" placeholder="...">${esc(state.jobText)}</textarea>
        </section>

        <section class="card">
          <h2>${esc(t("valuesTitle"))}</h2>
          <p class="hint">${esc(t("valuesHint"))}</p>

          <div class="sub">${esc(t("appetence"))}</div>
          <div class="chips">${appChips}</div>

          <div class="sub mt">${esc(t("aversion"))}</div>
          <div class="chips">${avChips}</div>

          <div class="mini">
            <div><span class="k">+ </span>${esc(state.lang === "de" ? "Ausgewählt" : "Selected")}: ${state.appetence.size}</div>
            <div><span class="k">− </span>${esc(state.lang === "de" ? "Ausgewählt" : "Selected")}: ${state.aversion.size}</div>
          </div>
        </section>

        <section class="card">
          <h2>${esc(t("tilesTitle"))}</h2>

          <div class="tiles">
            <div class="tile">
              <div class="tileTop">
                <div class="tileLabel">${esc(t("score"))}</div>
                <div class="tileHint">${esc(t("scoreHint"))}</div>
              </div>
              <div class="tileValue">${a.score}</div>
            </div>

            <div class="tile">
              <div class="tileTop">
                <div class="tileLabel">${esc(t("match"))}</div>
                <div class="tileHint">${esc(t("matchHint"))}</div>
              </div>
              <div class="tileValue">${a.matchCount}</div>
            </div>

            <div class="tile">
              <div class="tileTop">
                <div class="tileLabel">${esc(t("gap"))}</div>
                <div class="tileHint">${esc(t("gapHint"))}</div>
              </div>
              <div class="tileValue">${a.gapCount}</div>
            </div>
          </div>

          <div class="divider"></div>

          <div class="row">
            <button id="jobsBtn" class="btn">${esc(t("jobsBtn"))}</button>
            <div class="note">${esc(t("jobsNote"))}</div>
          </div>

          <div class="jobs">
            <div class="sub">${esc(t("jobsResults"))}</div>
            ${jobs}
          </div>
        </section>

        <section class="card span2">
          <h2>${esc(t("jsonTitle"))}</h2>
          <pre class="json">${esc(JSON.stringify(p, null, 2))}</pre>
        </section>
      </main>

      <footer class="foot">${esc(t("footer"))}</footer>
    </div>
  `;

  wire();
}

render();
