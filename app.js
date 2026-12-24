const $ = s => document.querySelector(s);
const app = $("#app"), root = document.documentElement;
let lang = "ar";
let q = "", cat = "";
let deferredInstallPrompt = null;
let splashReady = Promise.resolve();
try { localStorage.removeItem("ma-goat-api-key"); } catch (error) {
  console.warn("Could not remove the retired GoatCounter API key from local storage.", error);
}
try { lang = localStorage.getItem("lang") || "ar"; } catch (e) {}

const L = x => (x && !Array.isArray(x) && typeof x === "object") ? x[lang] : x;
const T = k => UI[lang][k];
const IC = {
  sun: '<svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
  moon: '<svg class="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
  l: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
  r: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  tg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
  ig: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/></svg>',
  gh: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>'
};
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function highlightCode(source) {
  const tokenPattern = /(<!--[\s\S]*?-->|\/\*[\s\S]*?\*\/|\/\/.*?$|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|<\/?[A-Za-z][^>]*>|\b(?:const|let|var|function|return|if|else|for|while|switch|case|break|class|new|async|await|try|catch|throw|this|document|window|navigator|addEventListener|querySelector|querySelectorAll|display|grid|flex|position|width|height|color|background|border|margin|padding|font|transform|transition|rgba|repeat|var)\b|\b\d+(?:\.\d+)?(?:px|rem|vw|vh|deg|s|ms|%)?\b)/gm;
  return source.split("\n").map((line, index) => {
    let html = "";
    let last = 0;
    for (const match of line.matchAll(tokenPattern)) {
      html += esc(line.slice(last, match.index));
      const token = match[0];
      let cls = "syn-number";
      if (/^(<!--|\/\*|\/\/)/.test(token)) cls = "syn-comment";
      else if (/^["'`]/.test(token)) cls = "syn-string";
      else if (/^<[!/]/.test(token) || /^<\//.test(token) || /^<[A-Za-z]/.test(token)) cls = "syn-tag";
      else cls = "syn-keyword";
      html += `<span class="${cls}">${esc(token)}</span>`;
      last = match.index + token.length;
    }
    html += esc(line.slice(last));
    return `<span class="code-line"><span class="line-no" aria-hidden="true">${index + 1}</span><span class="line-code">${html || " "}</span></span>`;
  }).join("");
}

const card = p => `
<article class="card proj">
  <img src="${p.img}" alt="${L(p.desc).slice(0, 90)}"
        loading="lazy" decoding="async"${p.fit ? ` style="object-fit:${p.fit};object-position:center"` : ""}>
  <div class="pb">
    <h3>${p.title}</h3>
    <p>${L(p.desc)}</p>
    <div class="tags">${p.tags.map(t => `<span>${t}</span>`).join("")}</div>
    <div class="btns">
      ${p.live ? `<a class="btn" href="${p.live}" target="_blank" rel="noopener" data-live="${p.live}" data-t="${p.title}">${T("open")}</a>` : `<span class="note">${T("nolive")}</span>`}
      <a class="btn ghost" href="${p.code}" target="_blank" rel="noopener">${T("code")}</a>
    </div>
  </div>
</article>`;

const swipe = () => `
<div class="car">
  <button class="arr glass" data-d="-1" aria-label="left">${IC.l}</button>
  <button class="arr glass" data-d="1" aria-label="right">${IC.r}</button>
  <div class="swipe">${PROJECTS.map(card).join("")}</div>
  <div class="dots glass">${PROJECTS.map(() => "<i></i>").join("")}</div>
</div>
<p class="hint">${T("hint")}</p>`;

const suggest = () => `<div class="card sg glass">
  <b>${T("suggest_t")}</b>
  <small>${T("suggest_s")}</small>
  <form id="suggest-form" style="display:grid;gap:8px;margin-top:10px;width:100%">
    <input name="idea" required
      placeholder="${lang === 'ar' ? 'شو بدك تتعلم؟' : 'What do you want to learn?'}"
      class="search glass" style="margin:0">
    <button class="btn" type="submit" style="justify-self:start">${T("suggest_b")}</button>
  </form>
</div>`;

const mediaLinks = (t, className = "btn") =>
  `${t.reel ? `<a class="${className}" href="${t.reel}" target="_blank" rel="noopener">${T("reel")}</a>` : ""}${t.post ? `<a class="${className}" href="${t.post}" target="_blank" rel="noopener">${T("post")}</a>` : ""}`;
const ACC = [["sage", "#9bbfa9"], ["gold", "#d8c39a"], ["blue", "#8fb4de"], ["orange", "#f0a35e"]];
const accRow = () => `<div class="acc"><span>${T("color")}</span>${ACC.map(([name, color]) => `<button type="button" data-accent="${name}" style="--c:${color}" class="${root.dataset.accent === name ? "on" : ""}" aria-label="${name}"></button>`).join("")}</div>`;
const installRow = () => `<button type="button" class="inst" id="inst">${T("install")}</button>`;
const latest = () => {
  const t = TUTORIALS.find(item => item.latest) || TUTORIALS[TUTORIALS.length - 1];
  if (!t) return "";
  return `<section class="view"><div class="card latest glass"><span class="lbl">${T("latest")}</span><b>${L(t.title)}</b><small>${L(t.desc)}</small>
<div class="btns"><a class="btn" href="#learn/${t.id}">${T("start")}</a>${mediaLinks(t, "btn ghost")}</div></div></section>`;
};
const quiz = t => t.quiz ? `<div class="quiz glass"><b>${T("quiz")}</b>${t.quiz.map((item, i) => `<div class="qz" data-a="${item.a}"><p>${i + 1}. ${L(item.q)}</p><div class="qo">${L(item.o).map((option, j) => `<button type="button" class="qb" data-j="${j}">${esc(option)}</button>`).join("")}</div></div>`).join("")}<p class="qs" aria-live="polite"></p></div>` : "";
const dailyQuizEngine = (() => {
  const storageKey = "daily-quiz";
  const pool = TUTORIALS.flatMap(t => (t.quiz || []).map((question, index) => ({
    id: `${t.id}:${index}`,
    question
  })));
  const questionById = new Map(pool.map(item => [item.id, item]));
  const today = () => {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  };
  const makeRecord = date => {
    let seed = 2166136261;
    for (const char of date) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619);
    const random = () => {
      seed += 0x6D2B79F5;
      let value = seed;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
    const shuffled = pool.slice();
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const ids = shuffled.slice(0, Math.min(5, shuffled.length)).map(item => item.id);
    return { date, ids, answers: ids.map(() => null), score: null };
  };
  let storageAvailable = true;
  let record;
  const persist = () => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(record));
    } catch (error) {
      storageAvailable = false;
    }
  };
  const get = () => {
    const date = today();
    if (record && record.date === date) {
      return { record, questions: record.ids.map(id => questionById.get(id)), storageAvailable };
    }

    let saved;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        try { saved = JSON.parse(raw); } catch (error) {}
      }
    } catch (error) {
      storageAvailable = false;
    }
    const validIds = saved && saved.date === date && Array.isArray(saved.ids) &&
      saved.ids.length === Math.min(5, pool.length) &&
      new Set(saved.ids).size === saved.ids.length &&
      saved.ids.every(id => questionById.has(id));
    if (validIds) {
      const savedAnswers = Array.isArray(saved.answers) && saved.answers.length === saved.ids.length
        ? saved.answers
        : saved.ids.map(() => null);
      record = {
        date,
        ids: saved.ids,
        answers: savedAnswers.map((answer, index) => {
          const optionCount = L(questionById.get(saved.ids[index]).question.o).length;
          return Number.isInteger(answer) && answer >= 0 && answer < optionCount ? answer : null;
        })
      };
      const complete = record.answers.every(answer => answer !== null);
      record.score = complete
        ? record.answers.reduce((score, answer, index) => score + (answer === questionById.get(record.ids[index]).question.a ? 1 : 0), 0)
        : null;
    } else {
      record = makeRecord(date);
      persist();
    }
    return { record, questions: record.ids.map(id => questionById.get(id)), storageAvailable };
  };
  const answer = (index, choice) => {
    const state = get();
    if (!Number.isInteger(index) || index < 0 || index >= state.questions.length ||
        !Number.isInteger(choice) || choice < 0 ||
        choice >= L(state.questions[index].question.o).length ||
        state.record.answers[index] !== null) return state;
    state.record.answers[index] = choice;
    const complete = state.record.answers.every(value => value !== null);
    state.record.score = complete
      ? state.record.answers.reduce((score, value, i) => score + (value === state.questions[i].question.a ? 1 : 0), 0)
      : null;
    persist();
    return { ...state, storageAvailable };
  };
  return { get, answer };
})();
const dailyQuizCard = () => `<section class="view"><a class="daily-cta glass" href="#daily"><b>${T("daily_title")}</b><small>${T("daily_desc")}</small><span class="btn">${T("daily_start")}</span></a></section>`;
const dailyQuizView = () => {
  const { record, questions, storageAvailable } = dailyQuizEngine.get();
  const [year, month, day] = record.date.split("-").map(Number);
  const dateLabel = new Intl.DateTimeFormat(lang === "ar" ? "ar" : "en", { dateStyle: "full" }).format(new Date(year, month - 1, day));
  const complete = record.score !== null;
  return `<section class="view daily-quiz">
    <h2>${T("daily_title")}</h2>
    <p class="mu">${T("daily_desc")}</p>
    <time class="daily-date glass" datetime="${record.date}">${dateLabel}</time>
    <div class="quiz glass">
      ${questions.map((item, index) => {
        const answer = record.answers[index];
        const options = L(item.question.o);
        return `<div class="qz daily-qz${answer !== null ? " done" : ""}" data-index="${index}">
          <p>${index + 1}. ${L(item.question.q)}</p>
          <div class="qo">${options.map((option, choice) => {
            const classes = answer === choice ? (answer === item.question.a ? "ok" : "bad") : (answer !== null && choice === item.question.a ? "ok" : "");
            return `<button type="button" class="qb${classes ? ` ${classes}` : ""}" data-j="${choice}"${answer !== null ? " disabled" : ""}>${esc(option)}</button>`;
          }).join("")}</div>
        </div>`;
      }).join("")}
      <p class="qs daily-score" aria-live="polite">${complete ? `${T("score")} ${record.score}/${questions.length}` : T("daily_progress")}</p>
      <p class="daily-storage mu" role="status"${storageAvailable ? " hidden" : ""}>${T("daily_storage_error")}</p>
    </div>
  </section>`;
};
const rmState = () => {
  try {
    const saved = JSON.parse(localStorage.getItem("roadmap-progress") || "[]");
    return Array.isArray(saved) ? saved.filter(cat => ROADMAP.some(step => step.cat === cat)) : [];
  } catch (e) {
    return [];
  }
};
const rmCta = () => `<section class="view"><a class="rmcta glass" href="#roadmap"><b>${T("rm_t")}</b><small>${T("rm_cta")}</small></a></section>`;
const roadmapStep = (step, index, done) => {
  const tutorials = TUTORIALS.filter(t => t.cat === step.cat);
  return `<div class="rs glass${done ? " done" : ""}" data-k="${step.cat}"><span class="rn">${index + 1}</span><div class="rb"><b>${L(step.title)}</b><small>${L(step.desc)}</small><span class="rt">${L(step.time)}</span><div class="rl">${tutorials.length ? tutorials.map(t => `<a href="#learn/${t.id}">${L(t.title)}</a>`).join("") : `<em>${T("rm_soon")}</em>`}</div><button type="button" class="rd">${done ? T("rm_undo") : T("rm_done")}</button></div></div>`;
};
const roadmap = () => {
  const done = rmState();
  return `<section class="view"><h2>${T("rm_t")}</h2><p class="mu">${T("rm_sub")}</p>
<div class="rmbar glass"><span>${T("rm_prog")}</span><div class="rmtrack"><i style="width:${done.length / ROADMAP.length * 100}%"></i></div><b>${done.length}/${ROADMAP.length}</b></div>
<div class="rm">${ROADMAP.map((step, i) => roadmapStep(step, i, done.includes(step.cat))).join("")}</div></section>`;
};
const channel = () => `<section class="view"><div class="chan"><span class="ico">${IC.tg}</span><div class="tx"><b>${T("chan_t")}</b><small>${T("chan_s")}</small></div><a class="btn" href="${SITE.telegram}" target="_blank" rel="noopener">${T("chan_b")}</a></div></section>`;
const tnav = t => {
  const i = TUTORIALS.indexOf(t), p = TUTORIALS[i - 1], n = TUTORIALS[i + 1];
  if (!p && !n) return "";
  const a = (x, k) => x ? `<a class="tnav glass ${k}" href="#learn/${x.id}"><small>${T(k)}</small><b>${L(x.title)}</b></a>` : "<span></span>";
  return `<div class="tnavs">${a(p, "prev")}${a(n, "next")}</div>`;
};
const cats = () => [...new Set(["CSS", "JavaScript", "HTML", "Git & GitHub", ...TUTORIALS.map(t => t.cat).filter(Boolean)])];
const list = () => {
  const r = TUTORIALS.filter(t => (!cat || t.cat === cat) && JSON.stringify([t.title, t.desc, t.cat]).toLowerCase().includes(q.trim().toLowerCase()));
  return r.length ? r.map(t => `<a class="card tut" href="#learn/${t.id}"><span class="th"><b>${L(t.title)}</b>${t.isNew ? `<em class="new">${T("new")}</em>` : ""}</span><small>${L(t.desc)}</small>${t.cat ? `<span class="tag">${t.cat}</span>` : ""}</a>`).join("") : `<p class="mu">${T("none")}</p>`;
};
const chips = () => [["", T("all")], ...cats().map(c => [c, c])].map(([v, n]) => `<button class="chip glass${v === cat ? " on" : ""}" data-c="${v}">${n}</button>`).join("");
const asyncAwaitDemo = t => {
  const labels = L(t.demoLabels);
  return `<div class="demo async-demo"><div class="async-card">
    <span class="async-badge">${labels.badge}</span>
    <h3>${labels.title}</h3>
    <button class="btn" id="load-data" type="button">${labels.load}</button>
    <p class="async-status" id="status" aria-live="polite">${labels.waiting}</p>
    <form class="async-user-form" id="visitor-form" hidden>
      <label>${labels.name}<input name="name" autocomplete="name" required></label>
      <label>${labels.age}<input name="age" type="number" min="1" max="120" inputmode="numeric" required></label>
      <label>${labels.city}<input name="city" autocomplete="address-level2" required></label>
      <button class="btn" type="submit">${labels.submit}</button>
    </form>
    <p class="async-result" id="result" aria-live="polite" hidden></p>
  </div></div>`;
};

const tutorial = t => `
<section class="view">
  <a class="back" href="#learn">${T("back")}</a>
  <h2>${L(t.title)}</h2>
  <p class="mu">${L(t.desc)}</p>
  <div class="acts">${mediaLinks(t)}<button class="btn ghost" id="share">${T("share")}</button><button class="btn ghost" id="share-card">${T("share_card")}</button></div>
  ${t.asyncDemo ? asyncAwaitDemo(t) : (L(t.demo) || "")}
  ${t.controls ? `<div class="play glass"><b>${T("try")}</b>${t.controls.map(c => `<label><span>${L(c.label)}</span><input type="range" id="c-${c.id}" min="${c.min}" max="${c.max}" value="${c.value}"><output id="v-${c.id}"></output></label>`).join("")}</div>` : ""}
  ${t.img ? `<img class="tut-img" src="${t.img}" alt="${L(t.title)}" loading="lazy" decoding="async">` : ""}
  <ol>${L(t.steps).map(s => `<li>${s}</li>`).join("")}</ol>
  <div class="code"><button class="copy glass" id="copy">${T("copy")}</button><pre><code id="code">${esc(t.code)}</code></pre></div>
  ${quiz(t)}
  ${tnav(t)}
  ${suggest()}
</section>`;

const views = {
  daily: dailyQuizView,
  home: () => `
<section class="hero">
  <div class="avatar"><img src="${SITE.photo}" alt="${SITE.name}" fetchpriority="high" decoding="async"></div>
  <h1 class="nm" aria-label="${SITE.name}"><span class="nm-t" aria-hidden="true">${[...SITE.name].map((ch, i) => ch === " " ? '<span class="sp"> </span>' : `<span class="ch" style="--k:${i}">${ch}</span>`).join("")}</span><span class="nm-box" aria-hidden="true"><i></i><i></i><i></i><i></i></span></h1>
  <p class="role">${SITE.role}</p>
  <p class="bio">${L(SITE.bio)}</p>
  <div class="btns">
    <a class="btn" href="#projects">${T("see")}</a>
    <a class="btn ghost" href="#learn">${T("learn")}</a>
  </div>
  <div class="soc"><a class="glass" href="${SITE.instagram}" target="_blank" rel="noopener">${IC.ig}Instagram</a><a class="glass" href="${SITE.github}" target="_blank" rel="noopener">${IC.gh}GitHub</a><a class="glass" href="#contact">${IC.chat}${T("contact_btn")}</a></div>
  <div class="visitor-counter glass" role="group" aria-label="${T("visitor_count")}">
    <span>${T("visitor_count")}</span>
    <strong id="site-visit-count">—</strong>
    <small class="mu" id="visitor-count-status" aria-live="polite">${T("visitor_count_loading")}</small>
  </div>
</section>
${dailyQuizCard()}
${latest()}
${rmCta()}
<section class="view"><h2>${T("projects")}</h2>${swipe()}</section>
${channel()}`,
  projects: () => `<section class="view"><h2>${T("projects")}</h2>${swipe()}</section>${channel()}`,
  contact: () => `<section class="view"><h2>${T("contact")}</h2><p class="mu">${T("contact_sub")}</p>
<div class="cl-list">${CONTACT.map(c => `<a class="glass cl" href="${c.url}" target="_blank" rel="noopener"><span class="ico glass">${IC[c.icon]}</span><span class="tx"><b>${L(c.title)}</b><small>${c.handle}</small></span><span class="go">↗</span></a>`).join("")}</div></section>`,
  learn: () => `<section class="view"><h2>${T("learn")}</h2>
<input class="search glass" id="q" type="search" placeholder="${T("search")}" value="${esc(q)}">
${cats().length > 1 ? `<div class="chips">${chips()}</div>` : ""}
<div class="tl">${list()}</div>${suggest()}</section>`,
  roadmap
};

function setLang(l) {
  lang = l;
  root.lang = l;
  root.dir = l === "ar" ? "rtl" : "ltr";
  $("#lang").textContent = l === "ar" ? "EN" : "ع";
  $("#nav").innerHTML = ["home", "projects", "learn", "daily", "roadmap", "contact"].map(k => `<a href="#${k}">${T("nav_" + k)}</a>`).join("") + accRow() + installRow();
}

function copyText(txt, btn, back = T("copy")) {
  const done = () => { btn.textContent = T("copied"); setTimeout(() => { btn.textContent = back; }, 1500); };
  const fallback = () => {
    const ta = document.createElement("textarea");
    ta.value = txt; ta.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    ta.remove(); done();
  };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(done, fallback);
  else fallback();
}

function wrapCanvasText(ctx, text, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = "";
  words.forEach(word => {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  });
  if (line) lines.push(line);
  return lines;
}

function canvasRoundRect(ctx, x, y, width, height, radius) {
  if (typeof ctx.roundRect === "function") {
    ctx.roundRect(x, y, width, height, radius);
    return;
  }
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function dataURLtoFile(dataUrl, filename) {
  const arr = dataUrl.split(",");
  const mime = (arr[0].match(/:(.*?);/) || [])[1] || "image/png";
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8 = new Uint8Array(n);
  while (n--) u8[n] = bstr.charCodeAt(n);
  return new File([u8], filename, { type: mime });
}

async function shareTutorialCard(t) {
  const button = $("#share-card");
  if (!button) return;
  button.disabled = true;
  const oldText = button.textContent;
  button.textContent = lang === "ar" ? "جاري تجهيز البطاقة..." : "Preparing card...";

  const openImageModal = dataUrl => {
    const box = document.createElement("div");
    box.className = "share-modal";
    box.innerHTML = `
      <div class="share-box">
        <button type="button" class="share-close glass" aria-label="close">✕</button>
        <img src="${dataUrl}" alt="${esc(L(t.title))}">
        <p class="share-hint">${lang === "ar"
          ? "اضغط مطولاً على الصورة لحفظها بمعرض الصور أو مشاركتها"
          : "Long-press the image to save it or share it"}</p>
        <a class="btn" href="${dataUrl}" download="ma-${t.id}.png">${lang === "ar" ? "تحميل الصورة" : "Download image"}</a>
      </div>`;
    document.body.appendChild(box);
    document.body.style.overflow = "hidden";
    const close = () => {
      box.remove();
      document.body.style.overflow = "";
    };
    box.querySelector(".share-close").onclick = close;
    box.onclick = e => { if (e.target === box) close(); };
  };

  try {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext("2d");
    const gradient = ctx.createLinearGradient(0, 0, 1080, 1920);
    gradient.addColorStop(0, "#152a22");
    gradient.addColorStop(0.55, "#0e1513");
    gradient.addColorStop(1, "#26372f");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1080, 1920);

    ctx.fillStyle = "rgba(255,255,255,0.07)";
    ctx.beginPath();
    ctx.arc(920, 220, 280, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(180, 1740, 260, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "rgba(216,195,154,0.55)";
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    canvasRoundRect(ctx, 70, 70, 940, 1780, 46);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#d8c39a";
    ctx.textAlign = "right";
    ctx.direction = "rtl";
    ctx.font = "700 74px sans-serif";
    ctx.fillText("MA", 940, 175);

    ctx.fillStyle = "#ecefe9";
    ctx.font = "700 58px sans-serif";
    const title = L(t.title);
    const titleLines = wrapCanvasText(ctx, title, 820).slice(0, 4);
    let y = 330;
    titleLines.forEach(line => {
      ctx.fillText(line, 940, y);
      y += 82;
    });

    ctx.fillStyle = "#9aa8a1";
    ctx.font = "400 36px sans-serif";
    ctx.direction = lang === "ar" ? "rtl" : "ltr";
    ctx.textAlign = lang === "ar" ? "right" : "left";
    const desc = wrapCanvasText(ctx, L(t.desc), 820).slice(0, 3);
    y += 24;
    desc.forEach(line => {
      ctx.fillText(line, lang === "ar" ? 940 : 140, y);
      y += 54;
    });

    ctx.direction = "ltr";
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(255,255,255,0.055)";
    ctx.strokeStyle = "rgba(236,239,233,0.14)";
    ctx.beginPath();
    canvasRoundRect(ctx, 140, y + 80, 800, 650, 32);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    canvasRoundRect(ctx, 140, y + 80, 800, 650, 32);
    ctx.clip();
    ctx.fillStyle = "#dfe9e3";
    ctx.font = "600 31px monospace";
    const codeLines = t.code.replace(/\s+/g, " ").trim().slice(0, 270).split(/(.{0,42}(?:\s|$))/).filter(Boolean).slice(0, 16);
    let codeY = y + 150;
    codeLines.forEach(line => {
      ctx.fillText(line.trim(), 180, codeY);
      codeY += 43;
    });
    ctx.restore();

    ctx.fillStyle = "#d8c39a";
    ctx.font = "700 38px sans-serif";
    ctx.textAlign = "center";
    ctx.direction = "ltr";
    ctx.fillText("mhamad7dev.github.io/Mhamad-Dev-S.website", 540, 1690);

    ctx.fillStyle = "#9aa8a1";
    ctx.font = "400 30px sans-serif";
    ctx.fillText(lang === "ar" ? "تعلم برمجة الواجهات خطوة بخطوة" : "Learn front-end development step by step", 540, 1745);

    // ✅ توليد الصورة بشكل متزامن (بدون await) حتى ما نضيع نقرة المستخدم
    const dataUrl = canvas.toDataURL("image/png");
    const file = dataURLtoFile(dataUrl, `ma-${t.id}.png`);
    const shareData = { files: [file], title: L(t.title), text: `${L(t.title)}\n${location.href}` };

    // 1) قائمة المشاركة الأصلية إذا مدعومة
    if (navigator.share) {
      let can = true;
      try { can = !navigator.canShare || navigator.canShare(shareData); } catch (e) { can = false; }
      if (can) {
        try {
          await navigator.share(shareData);
          return;
        } catch (err) {
          if (err && err.name === "AbortError") return;
          console.warn("Web Share failed, falling back:", err);
        }
      }
    }

    // 2) Fallback: موبايل → مودال للحفظ بالضغط المطول / لابتوب → تنزيل مباشر
    const isTouch = matchMedia("(pointer: coarse)").matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isTouch) {
      openImageModal(dataUrl);
    } else {
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `ma-${t.id}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      if (typeof showToast === "function") {
        showToast(lang === "ar" ? "✅ نزلت البطاقة كصورة" : "✅ Card downloaded as image", 3000);
      }
    }
  } catch (error) {
    console.error("Could not share tutorial card", error);
    if (typeof showToast === "function") {
      showToast(lang === "ar" ? "⚠️ تعذر تجهيز البطاقة" : "⚠️ Could not prepare card", 3500);
    }
  } finally {
    button.disabled = false;
    button.textContent = oldText;
  }
}

function initTutorial(t) {
  document.title = `${L(t.title)} | Mohamed Adel`;
  const demo = $(".demo"), code = $("#code");
  const showCode = value => {
    code.dataset.raw = value;
    code.innerHTML = highlightCode(value);
  };
  showCode(t.code);
  if (t.asyncDemo && demo) {
    const labels = L(t.demoLabels);
    const loadButton = demo.querySelector("#load-data");
    const status = demo.querySelector("#status");
    const form = demo.querySelector("#visitor-form");
    const result = demo.querySelector("#result");
    let attempts = 0;
    const fetchUserData = async () => {
      await new Promise(resolve => setTimeout(resolve, 700));
      attempts += 1;
      if (attempts === 1) throw new Error(labels.error);
      return { ready: true };
    };
    loadButton.onclick = async () => {
      loadButton.disabled = true;
      status.textContent = labels.loading;
      try {
        await fetchUserData();
        status.textContent = labels.success;
        form.hidden = false;
      } catch (error) {
        status.textContent = error.message;
      } finally {
        loadButton.disabled = false;
      }
    };
    form.addEventListener("submit", event => {
      event.preventDefault();
      const details = new FormData(form);
      const name = details.get("name");
      const age = details.get("age");
      const city = details.get("city");
      result.textContent = lang === "ar"
        ? `${labels.result} ${labels.greeting} ${name}، عمرك ${age} ${labels.years} ${city}.`
        : `${labels.result} ${labels.greeting} ${name}, ${age} ${labels.years} ${city}.`;
      result.hidden = false;
    });
  }
  if (t.id === "theme-toggle" && demo) {
    const card = demo.querySelector("[data-theme-demo]");
    const button = demo.querySelector(".theme-toggle-button");
    const icon = demo.querySelector(".theme-toggle-icon");
    if (card && button) {
      let theme = "dark";
      try {
        theme = localStorage.getItem("theme-demo") || "dark";
      } catch (error) {}
      const applyDemoTheme = value => {
        card.dataset.themeDemo = value;
        button.setAttribute("aria-pressed", value === "dark");
        button.setAttribute("aria-label", value === "dark" ? "Switch to light mode" : "Switch to dark mode");
        if (icon) icon.textContent = value === "dark" ? "☀️" : "🌙";
      };
      applyDemoTheme(theme);
      button.onclick = () => {
        const next = card.dataset.themeDemo === "dark" ? "light" : "dark";
        applyDemoTheme(next);
        try { localStorage.setItem("theme-demo", next); } catch (error) {}
      };
    }
  }
  if (t.rating) {
    const card = demo && demo.querySelector("[data-emoji-rating]");
    if (card) {
      const emoji = card.querySelector(".emoji-rating-emoji");
      const comment = card.querySelector(".emoji-rating-comment");
      const rating = card.querySelector(".emoji-rating-input");
      const update = () => {
        const index = Number(rating.value) - 1;
        emoji.textContent = t.rating.emojis[index];
        comment.textContent = L(t.rating.comments)[index];
        rating.setAttribute("aria-label", lang === "ar" ? "قيّم تجربتك" : "Rate your experience");
      };
      rating.addEventListener("input", update);
      update();
    }
  }
  if (t.controls) {
    const upd = () => {
      let out = t.code;
      t.controls.forEach(c => {
        const v = +($("#c-" + c.id).value / (c.div || 1)).toFixed(2) + (c.unit || "");
        if (demo) demo.style.setProperty("--" + c.id, v);
        $("#v-" + c.id).textContent = v;
        out = out.split("{" + c.id + "}").join(v);
      });
      showCode(out);
    };
    t.controls.forEach(c => { $("#c-" + c.id).oninput = upd; });
    upd();
  }
  document.querySelectorAll(".qz").forEach(question => question.querySelectorAll(".qb").forEach(button => {
    button.onclick = () => {
      if (question.classList.contains("done")) return;
      question.classList.add("done");
      const correct = Number(button.dataset.j) === Number(question.dataset.a);
      button.classList.add(correct ? "ok" : "bad");
      if (correct) question.dataset.score = "1";
      else question.querySelector(`.qb[data-j="${question.dataset.a}"]`).classList.add("ok");
      const questions = [...document.querySelectorAll(".qz")];
      if (questions.every(item => item.classList.contains("done"))) {
        $(".qs").textContent = `${T("score")} ${questions.filter(item => item.dataset.score).length}/${questions.length}`;
      }
    };
  }));
  $("#copy").onclick = () => copyText(code.dataset.raw || t.code, $("#copy"));
  $("#share-card").onclick = () => shareTutorialCard(t);
  $("#share").onclick = () => {
    if (navigator.share) navigator.share({ title: L(t.title), url: location.href }).catch(() => {});
    else copyText(location.href, $("#share"), T("share"));
  };
  wireSuggestForm();
}

/* ===== اقتراح شرح → نسخ + فتح إنستغرام ===== */
function showToast(html, ms = 4500) {
  let t = document.querySelector(".toast");
  if (!t) {
    t = document.createElement("div");
    t.className = "toast glass";
    document.body.appendChild(t);
  }
  t.innerHTML = html;
  t.classList.add("show");
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove("show"), ms);
}

function wireSuggestForm() {
  const f = $("#suggest-form");
  if (!f) return;
  f.onsubmit = e => {
    e.preventDefault();
    const idea = (new FormData(f).get("idea") || "").trim();
    if (!idea) return;
    const btn = f.querySelector("button[type='submit']");
    if (btn) btn.disabled = true;

    // 1) نسخ متزامن (يشتغل حتى بدون HTTPS وبأغلب المتصفحات)
    let copied = false;
    try {
      const ta = document.createElement("textarea");
      ta.value = idea;
      ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      copied = document.execCommand("copy");
      ta.remove();
    } catch (err) {}
    // + محاولة عبر Clipboard API (أفضل على HTTPS/الموبايل)
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(idea).then(() => { copied = true; }).catch(() => {});
    }

    // 2) فتح محادثة إنستغرام فوراً (بنفس نقرة المستخدم حتى ما يحجبها المتصفح)
    window.open(SITE.dm, "_blank", "noopener");

    // 3) إشعار صغير
    showToast(
      lang === "ar"
        ? (copied
            ? "✅ اقتراحك انتسخ! بمحادثة إنستغرام اضغط <b>لصق (Ctrl+V)</b> وبعدين <b>إرسال</b>."
            : "افتح محادثة إنستغرام، الصق اقتراحك، وبعدين اضغط إرسال.")
        : (copied
            ? "✅ Your idea is copied! In the Instagram chat press <b>Paste (Ctrl+V)</b>, then <b>Send</b>."
            : "Open the Instagram chat, paste your idea, then press Send."),
      5500
    );

    // 4) رسالة ثابتة بالفورم + زر "نسخ مرة ثانية" و "فتح إنستغرام"
    f.innerHTML = `
      <p class="mu" style="margin:0;font-size:0.88rem;line-height:1.7">
        ${lang === "ar"
          ? "✅ اقتراحك انتسخ تلقائياً. بمحادثة إنستغرام اضغط <b>لصق / Ctrl+V</b> وبعدين <b>إرسال</b>."
          : "✅ Your idea is copied. In the Instagram chat press <b>Paste / Ctrl+V</b>, then <b>Send</b>."}
      </p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
        <button type="button" class="btn" id="re-copy">${lang === "ar" ? "نسخ مرة ثانية" : "Copy again"}</button>
        <a class="btn ghost" href="${SITE.dm}" target="_blank" rel="noopener">${lang === "ar" ? "فتح إنستغرام" : "Open Instagram"}</a>
      </div>
    `;
    const reCopy = f.querySelector("#re-copy");
    if (reCopy) reCopy.onclick = () => {
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(idea).then(() =>
          showToast(lang === "ar" ? "✅ تم نسخ الاقتراح مرة ثانية" : "✅ Copied again", 3000)
        ).catch(() => {});
      }
    };
  };
}

function initDailyQuiz() {
  const daily = $(".daily-quiz");
  if (!daily) return;
  daily.addEventListener("click", event => {
    const button = event.target.closest(".daily-qz .qb");
    if (!button || button.disabled) return;
    const questionElement = button.closest(".daily-qz");
    const index = Number(questionElement.dataset.index);
    const state = dailyQuizEngine.answer(index, Number(button.dataset.j));
    const correctAnswer = state.questions[index].question.a;
    questionElement.classList.add("done");
    questionElement.querySelectorAll(".qb").forEach(option => {
      const choice = Number(option.dataset.j);
      option.disabled = true;
      if (choice === Number(button.dataset.j)) option.classList.add(choice === correctAnswer ? "ok" : "bad");
      else if (choice === correctAnswer) option.classList.add("ok");
    });
    $(".daily-score").textContent = state.record.score === null
      ? T("daily_progress")
      : `${T("score")} ${state.record.score}/${state.questions.length}`;
    $(".daily-storage").hidden = state.storageAvailable;
  });
}

let nameT, nameStart, nameFrame;
function initName() {
  clearInterval(nameT);
  clearTimeout(nameStart);
  cancelAnimationFrame(nameFrame);
  const h = $(".nm");
  if (!h) return;
  const chars = [...h.querySelectorAll(".ch")], box = h.querySelector(".nm-box");

  const metrics = () => {
    const nr = h.getBoundingClientRect();
    h.style.setProperty("--tw", nr.width + "px");
    chars.forEach(c => c.style.setProperty("--x", c.getBoundingClientRect().left - nr.left + "px"));
  };
  metrics();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(metrics);
  addEventListener("resize", metrics);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  let busy = false;
  const place = i => {
    const hr = h.getBoundingClientRect(), r = chars[i].getBoundingClientRect();
    box.style.cssText = `left:${r.left - hr.left - 3}px;top:${r.top - hr.top + r.height * 0.14}px;width:${r.width + 6}px;height:${r.height * 0.72}px`;
    chars.forEach((x, j) => x.classList.toggle("on", j === i));
  };
  const sweep = async () => {
    if (busy || !document.body.contains(h)) return;
    busy = true; h.classList.add("run");
    for (let i = 0; i < chars.length; i++) { place(i); await new Promise(r => setTimeout(r, 170)); }
    h.classList.remove("run"); chars.forEach(x => x.classList.remove("on"));
    busy = false;
  };
  const startSweep = () => {
    if (!document.body.contains(h)) return;
    metrics();
    nameStart = setTimeout(sweep, 260);
    nameT = setInterval(sweep, 7000);
    h.addEventListener("touchstart", sweep, { passive: true });
    h.addEventListener("mouseenter", sweep);
  };
  h.classList.add("decode");
  const symbols = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!<>-_\\/[]{}=+*^?#";
  const charDelay = 65, resolveAfter = 650;
  const started = performance.now();
  const decode = now => {
    if (!document.body.contains(h)) {
      h.classList.remove("decode");
      chars.forEach(char => delete char.dataset.scramble);
      return;
    }
    let complete = true;
    chars.forEach((char, i) => {
      if (now - started - i * charDelay >= resolveAfter) {
        char.dataset.scramble = char.textContent;
      } else {
        char.dataset.scramble = symbols[Math.floor(Math.random() * symbols.length)];
        complete = false;
      }
    });
    if (complete) {
      h.classList.remove("decode");
      chars.forEach(char => delete char.dataset.scramble);
      startSweep();
      return;
    }
    nameFrame = requestAnimationFrame(decode);
  };
  splashReady.then(() => {
    if (document.body.contains(h)) nameFrame = requestAnimationFrame(decode);
  });
}

// بحث وفلترة الشروحات
function initLearn() {
  const qi = $("#q");
  if (!qi) return;
  const upd = () => { $(".tl").innerHTML = list(); reveal(); };
  qi.oninput = () => { q = qi.value; upd(); };
  document.querySelectorAll(".chip").forEach(b => b.onclick = () => {
    cat = b.dataset.c;
    document.querySelectorAll(".chip").forEach(x => x.classList.toggle("on", x === b));
    upd();
  });
}

// ظهور العناصر واحد ورا التاني (بيشتغل لما العنصر يدخل الشاشة)
const io = new IntersectionObserver(es => {
  es.filter(e => e.isIntersecting).forEach(e => {
    e.target.classList.add("in");
    io.unobserve(e.target);
  });
}, { threshold: 0.08 });

function reveal() {
  io.disconnect();
  document.querySelectorAll(".hero, .view, .cl-list, .swipe, .soc, .tl").forEach(g => {
    let order = 0;
    [...g.children].forEach(el => {
      if (el.matches(".car, .soc, .cl-list, .swipe, .tl, .visitor-counter")) return;
      el.classList.add("rv");
      el.style.setProperty("--dl", Math.min(order++, 5) * 100 + "ms");
      if (!el.classList.contains("in")) io.observe(el);
    });
  });
}

// شريط تقدم القراءة بصفحات الشروحات
const prog = document.createElement("div");
prog.id = "prog";
document.body.appendChild(prog);
const updProg = () => {
  const m = document.documentElement.scrollHeight - innerHeight;
  prog.style.width = (m > 0 ? Math.min(100, scrollY / m * 100) : 0) + "%";
};
addEventListener("scroll", updProg, { passive: true });
addEventListener("resize", updProg);

app.addEventListener("click", e => {
  const button = e.target.closest(".rd");
  if (!button) return;
  const step = button.closest(".rs");
  step.classList.toggle("done");
  button.textContent = step.classList.contains("done") ? T("rm_undo") : T("rm_done");
  const completed = [...document.querySelectorAll(".rs.done")].map(item => item.dataset.k);
  $(".rmtrack i").style.width = completed.length / ROADMAP.length * 100 + "%";
  $(".rmbar b").textContent = `${completed.length}/${ROADMAP.length}`;
  try { localStorage.setItem("roadmap-progress", JSON.stringify(completed)); } catch (error) {}
});

function render() {
  const [requestedPage, id] = (location.hash.slice(1) || "home").split("/");
  if (requestedPage === "admin") history.replaceState(null, "", `${location.pathname}${location.search}#home`);
  const p = requestedPage === "admin" ? "home" : requestedPage;
  const t = p === "learn" && TUTORIALS.find(x => x.id === id);
  document.title = t ? `${L(t.title)} | Mohamed Adel` : "Mohamed Adel | Front-end Developer";
  app.innerHTML = t ? tutorial(t) : (views[p] || views.home)();
  reveal();
  prog.style.opacity = t ? 1 : 0;
  updProg();
  if (t) initTutorial(t);
  if (p === "daily") initDailyQuiz();
  if (p === "home") loadVisitorCount();
  initLearn();
  initName();
  document.querySelectorAll("nav a").forEach(a => a.classList.toggle("on", a.hash === "#" + p));
  $("#nav").classList.remove("open");
  $("#menu").setAttribute("aria-expanded", "false");
  scrollTo(0, 0);
  initCar();
  wireSuggestForm();
}

// انتقال زجاجي بين الصفحات: تغبيش ثم إظهار الصفحة الجديدة
const veil = $("#veil") || document.body.appendChild(Object.assign(document.createElement("div"), { id: "veil" }));
$("#nav").classList.add("glass");
let vt;
function route() {
  veil.classList.add("on");
  clearTimeout(vt);
  vt = setTimeout(() => { render(); track(); veil.classList.remove("on"); }, 280);
}

function track() {
  if (window.goatcounter && window.goatcounter.count) {
    window.goatcounter.count({ path: "/" + (location.hash.slice(1) || "home") });
  }
}

function initStats() {
  if (!SITE.stats) return;
  if (location.hostname === "localhost" || location.hostname === "127.0.0.1") return;
  if (!document.querySelector("script[data-goatcounter]")) {
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://gc.zgo.at/count.js";
    script.dataset.goatcounter = `https://${SITE.stats}.goatcounter.com/count`;
    script.dataset.goatcounterSettings = '{"no_onload":true}';
    script.onload = track;
    document.head.appendChild(script);
  }
}

function animateVisitorCount(element, target) {
  const format = new Intl.NumberFormat(lang === "ar" ? "ar" : "en");
  if (target === 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    element.textContent = format.format(target);
    return;
  }
  element.textContent = format.format(0);
  const duration = 1800;
  let start;
  const frame = now => {
    if (!element.isConnected) return;
    if (start === undefined) start = now;
    const progress = Math.min((now - start) / duration, 1);
    const eased = progress < 0.5
      ? 4 * progress * progress * progress
      : 1 - Math.pow(-2 * progress + 2, 3) / 2;
    element.textContent = format.format(Math.round(target * eased));
    if (progress < 1) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

async function loadVisitorCount() {
  const counter = $("#site-visit-count");
  const status = $("#visitor-count-status");
  if (!counter || !status) return;
  try {
    const response = await fetch(`https://${SITE.stats}.goatcounter.com/counter/TOTAL.json`);
    if (!response.ok) throw new Error(`GoatCounter returned ${response.status}`);
    const data = await response.json();
    const digits = String(data.count).replace(/[٠-٩]/g, digit => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
      .replace(/[۰-۹]/g, digit => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
      .replace(/\D/g, "");
    const count = Number(digits);
    if (!digits || !Number.isSafeInteger(count)) throw new Error("GoatCounter returned an invalid total");
    await splashReady;
    if (!counter.isConnected) return;
    animateVisitorCount(counter, count);
    status.textContent = "";
  } catch (error) {
    if (!counter.isConnected) return;
    status.textContent = T("visitor_count_error");
    console.error("Could not load the GoatCounter visitor count.", error);
  }
}

try { root.dataset.theme = localStorage.getItem("theme") || "dark"; } catch (e) { root.dataset.theme = "dark"; }
try { root.dataset.accent = localStorage.getItem("accent") || "sage"; } catch (e) { root.dataset.accent = "sage"; }
$("#theme").innerHTML = IC.sun + IC.moon;
$("#theme").onclick = event => {
  const t = root.dataset.theme === "dark" ? "light" : "dark";
  const applyTheme = () => {
    root.dataset.theme = t;
    try { localStorage.setItem("theme", t); } catch (e) {}
  };
  if (document.startViewTransition) {
    const button = event.currentTarget.getBoundingClientRect();
    root.style.setProperty("--theme-origin", `${event.clientX || button.left + button.width / 2}px ${event.clientY || button.top + button.height / 2}px`);
    document.startViewTransition(applyTheme);
  } else {
    applyTheme();
  }
};
$("#lang").onclick = () => {
  const l = lang === "ar" ? "en" : "ar";
  setLang(l);
  try { localStorage.setItem("lang", l); } catch (e) {}
  render();
};
$("#menu").onclick = () => {
  const open = $("#nav").classList.toggle("open");
  $("#menu").setAttribute("aria-expanded", open);
};
document.addEventListener("click", event => {
  const nav = $("#nav"), menu = $("#menu");
  if (nav.classList.contains("open") && !nav.contains(event.target) && !menu.contains(event.target)) {
    nav.classList.remove("open");
    menu.setAttribute("aria-expanded", "false");
  }
});
$("#nav").onclick = async e => {
  const installButton = e.target.closest("#inst");
  if (installButton) {
    if (!deferredInstallPrompt) {
      window.alert(T("install_hint"));
      return;
    }
    const prompt = deferredInstallPrompt;
    deferredInstallPrompt = null;
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch (error) {
      console.error("App installation prompt failed", error);
    }
    return;
  }
  const button = e.target.closest("[data-accent]");
  if (button) {
    root.dataset.accent = button.dataset.accent;
    try { localStorage.setItem("accent", button.dataset.accent); } catch (error) {}
    document.querySelectorAll(".acc [data-accent]").forEach(item => item.classList.toggle("on", item === button));
    return;
  }
  $("#nav").classList.remove("open");
  $("#menu").setAttribute("aria-expanded", "false");
};
function initCar() {
  document.querySelectorAll(".car").forEach(car => {
    const sw = car.querySelector(".swipe"), cards = [...sw.children];
    const dots = [...car.querySelectorAll(".dots i")], [bl, br] = car.querySelectorAll(".arr");
    const upd = () => {
      const max = sw.scrollWidth - sw.clientWidth, p = Math.abs(sw.scrollLeft), rtl = root.dir === "rtl";
      const mid = sw.getBoundingClientRect().left + sw.clientWidth / 2;
      let best = 0, bd = 1e9;
      cards.forEach((el, i) => {
        const r = el.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mid);
        if (d < bd) { bd = d; best = i; }
      });
      if (p <= 2) best = 0; else if (p >= max - 2) best = cards.length - 1;
      dots.forEach((d, i) => d.classList.toggle("on", i === best));
      bl.classList.toggle("off", rtl ? p >= max - 2 : p <= 2);
      br.classList.toggle("off", rtl ? p <= 2 : p >= max - 2);
    };
    car.querySelectorAll(".arr").forEach(b => b.onclick = () => sw.scrollBy({ left: b.dataset.d * (cards[0].offsetWidth + 14), behavior: "smooth" }));
    dots.forEach((d, i) => d.onclick = () => cards[i].scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" }));
    sw.addEventListener("scroll", upd, { passive: true });
    upd();
  });
}

// عرض صورة المشروع بحجم كبير
const lb = document.createElement("div");
lb.className = "lb";
lb.innerHTML = '<button class="glass" aria-label="close">✕</button><img alt="">';
document.body.appendChild(lb);
const closeLb = () => { lb.classList.remove("show"); document.body.style.overflow = ""; };
app.addEventListener("click", e => {
  const im = e.target.closest(".proj img");
  if (!im) return;
  const big = lb.querySelector("img");
  big.src = im.src; big.alt = im.alt;
  lb.classList.add("show");
  document.body.style.overflow = "hidden";
});
lb.onclick = closeLb;

const pv = document.createElement("div");
pv.className = "pv";
pv.innerHTML = '<div class="pvf glass"><div class="pvh"><b></b><a target="_blank" rel="noopener"></a><button class="glass" aria-label="close">✕</button></div><div class="pv-loading" role="status" aria-live="polite"><i class="pv-spinner"></i><span></span></div><iframe title="preview" allow="geolocation" sandbox="allow-scripts allow-same-origin allow-forms allow-popups"></iframe></div>';
document.body.appendChild(pv);
const pvFrame = pv.querySelector("iframe");
pvFrame.addEventListener("load", () => pv.classList.remove("loading"));
const closePv = () => { pv.classList.remove("show", "loading"); pvFrame.src = "about:blank"; document.body.style.overflow = ""; };
app.addEventListener("click", e => {
  const b = e.target.closest("[data-live]");
  if (!b) return;
  e.preventDefault();
  const link = pv.querySelector("a");
  pv.querySelector("b").textContent = b.dataset.t;
  link.href = b.dataset.live; link.textContent = T("openTab") + " ↗";
  pv.querySelector(".pv-loading span").textContent = T("previewLoading");
  pvFrame.title = b.dataset.t;
  pv.classList.add("show", "loading");
  pvFrame.src = b.dataset.live;
  document.body.style.overflow = "hidden";
});
pv.onclick = e => { if (e.target === pv || e.target.closest("button")) closePv(); };
addEventListener("keydown", e => { if (e.key === "Escape") { closeLb(); closePv(); } });

addEventListener("hashchange", route);
addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  setLang(lang);
});
addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
});
if ("serviceWorker" in navigator && location.protocol.startsWith("http")
    && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") {
  const hadController = Boolean(navigator.serviceWorker.controller);
  let refreshing = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || refreshing) return;
    refreshing = true;
    location.reload();
  });
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" })
    .then(registration => registration.update())
    .catch(error => console.error("Service worker update failed", error));
}
function initSplash() {
  let seen = false;
  try { seen = sessionStorage.getItem("ma-splash") === "1"; } catch (error) {}
  if (seen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const splash = document.createElement("div");
  splash.className = "splash";
  splash.setAttribute("role", "presentation");
  splash.innerHTML = '<div class="splash-mark"><span>MA</span></div>';
  document.body.appendChild(splash);
  try { sessionStorage.setItem("ma-splash", "1"); } catch (error) {}
  splashReady = new Promise(resolve => {
    setTimeout(() => splash.classList.add("hide"), 120);
    setTimeout(() => { splash.remove(); resolve(); }, 420);
  });
}
initSplash();
initStats();
setLang(lang);
render();