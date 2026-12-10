// Builds the web book: content/*.md + figures/* -> site/*.html
// Usage: node build/build.mjs            (whole book)
//        node build/build.mjs --only id  (one chapter plus the contents page; faster while drafting)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import MarkdownIt from 'markdown-it';
import mdContainer from 'markdown-it-container';
import mdFootnote from 'markdown-it-footnote';
import hljs from 'highlight.js';
import yaml from 'js-yaml';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// The study this book is built from. The book can live inside the study's
// repository (the default, one folder up) or in its own repository, with the
// study checked out elsewhere and named in BOOK_STUDY_DIR.
const REPO = path.resolve(process.env.BOOK_STUDY_DIR || path.join(ROOT, '..'));
if (!fs.existsSync(path.join(REPO, 'experiments'))) {
  console.error(`Study files not found in ${REPO}. Check out the study repository and set BOOK_STUDY_DIR to its folder.`);
  process.exit(1);
}
const CONTENT = path.join(ROOT, 'content');
const FIGURES = path.join(ROOT, 'figures');
const SITE = path.join(ROOT, 'site');

const args = process.argv.slice(2);
const onlyIdx = args.indexOf('--only');
const ONLY = onlyIdx >= 0 ? args[onlyIdx + 1] : null;

const warnings = [];
const warn = (where, msg) => warnings.push(`[${where}] ${msg}`);

// ---------------------------------------------------------------- outline
const book = yaml.load(fs.readFileSync(path.join(ROOT, 'book.yml'), 'utf8'));
// Links to the study's own files go to this address (see study_url in book.yml).
const STUDY_URL = book.study_url || '../../';
const chapters = [];
{
  let n = 0;
  let a = 0;
  for (const part of book.parts) {
    let partNo = null;
    if (!part.kind) partNo = book.parts.filter((p) => !p.kind).indexOf(part) + 1;
    for (const ch of part.chapters) {
      let number, label, shortLabel;
      if (part.kind === 'front') {
        number = null; label = ''; shortLabel = '';
      } else if (part.kind === 'appendix') {
        number = String.fromCharCode(65 + a++); label = `Appendix ${number}`; shortLabel = number;
      } else {
        number = String(++n); label = `Chapter ${number}`; shortLabel = number;
      }
      chapters.push({ ...ch, part, partNo, number, label, shortLabel, file: `${ch.id}.html` });
    }
  }
}
const byId = Object.fromEntries(chapters.map((c) => [c.id, c]));

// ---------------------------------------------------------------- helpers
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function slugify(s) {
  return String(s)
    .toLowerCase()
    .replace(/[–—]/g, '-')
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z]+;/g, '')
    .replace(/[`*_~"'’“”()[\]{}:;,.!?/\\]/g, '')
    .replace(/τ/g, 'tau')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}
function parseInfo(info) {
  // "figure {#fig:loop src=loop wide}" -> {name:'figure', id:'fig:loop', attrs:{src:'loop', wide:true}, rest:''}
  const m = info.trim().match(/^(\S+)\s*(.*)$/);
  const name = m ? m[1] : '';
  let rest = m ? m[2] : '';
  const attrs = {};
  let id = null;
  const am = rest.match(/\{([^}]*)\}\s*$/);
  if (am) {
    rest = rest.slice(0, am.index).trim();
    const re = /#([\w:.-]+)|([\w-]+)=("([^"]*)"|'([^']*)'|(\S+))|([\w-]+)/g;
    let t;
    while ((t = re.exec(am[1]))) {
      if (t[1]) id = t[1];
      else if (t[2]) attrs[t[2]] = t[4] ?? t[5] ?? t[6];
      else if (t[7]) attrs[t[7]] = true;
    }
  }
  return { name, id, attrs, rest: rest.trim() };
}
const anchorFor = (id) => id.replace(/[:.]/g, '-');

const EVIDENCE = {
  measured: ['Measured by the authors', 'A number the original authors measured under their own workload and controls.'],
  builder: ['Builder report', 'A builder’s account of a deployed or internal system. Useful, but not independently observable.'],
  ours: ['Our reproduction', 'Something this study ran or observed itself. The experiment states its fixtures and commands.'],
  reanalysis: ['Our re-analysis', 'This study re-counted, replayed or joined data that others released.'],
  demo: ['Controlled demonstration', 'A small fixture built to expose one mechanism. Shows that a failure can happen, not how often.'],
  source: ['Source inspection', 'Read directly from released code at a pinned revision. Applies to that snapshot only.'],
  spec: ['Specification', 'What a published specification says a system should do.'],
  docs: ['Documentation', 'What a vendor’s documentation states.'],
  firsthand: ['Firsthand accounts', 'Reports from users. Not a controlled measurement.'],
  design: ['Design recommendation', 'Advice derived from the evidence. It states its assumptions; it is not a measured result.'],
  deduction: ['Engineering deduction', 'A conclusion reasoned from how the system works, not measured.'],
  proposed: ['Proposed, not run', 'An experiment the study proposes. Not yet evidence.'],
};

// ---------------------------------------------------------------- glossary (for hover definitions)
const glossary = {};
function loadGlossary(md) {
  const f = path.join(CONTENT, 'glossary.md');
  if (!fs.existsSync(f)) return;
  const { body } = splitFrontMatter(fs.readFileSync(f, 'utf8'));
  const tokens = md.parse(body, {});
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === 'heading_open' && t.tag === 'h3') {
      const inline = tokens[i + 1];
      const idAttr = t.attrGet('id');
      const text = inline.content.replace(/\s*\{[^}]*\}\s*$/, '');
      const id = idAttr || slugify(text);
      // first paragraph after heading
      let j = i + 3;
      while (j < tokens.length && tokens[j].type !== 'paragraph_open' && tokens[j].type !== 'heading_open') j++;
      if (tokens[j] && tokens[j].type === 'paragraph_open') {
        const def = tokens[j + 1].content
          .replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1')
          .replace(/\[\[[^\]]+\]\]/g, '')
          .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
          .replace(/[*_`]/g, '');
        // Register the full slug plus short aliases: "Projection (model view)" is also
        // "projection" and "model-view"; "Idempotency / operation key" is also
        // "idempotency" and "operation-key"; "Verifier, grader, oracle" each word.
        const entry = { term: text, def, id };
        glossary[id] = entry;
        const base = text.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
        const paren = [...text.matchAll(/\(([^)]*)\)/g)].map((m) => m[1]);
        const parts = base.split(/\s*(?:\/|,)\s*/);
        for (const a of [base, ...paren, ...parts].map(slugify)) if (a && !glossary[a]) glossary[a] = entry;
      }
    }
  }
}

// ---------------------------------------------------------------- markdown setup
function splitFrontMatter(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { fm: {}, body: src };
  return { fm: yaml.load(m[1]) || {}, body: src.slice(m[0].length) };
}

function makeMd(ctx) {
  const md = new MarkdownIt({
    html: true,
    linkify: false,
    typographer: true,
    highlight(str, lang) {
      if (lang && hljs.getLanguage(lang)) {
        try {
          return `<pre class="code"><code class="hljs language-${lang}">${hljs.highlight(str, { language: lang, ignoreIllegals: true }).value}</code></pre>`;
        } catch {}
      }
      return `<pre class="code"><code>${esc(str)}</code></pre>`;
    },
  });
  md.use(mdFootnote);

  // [[...]] inline references -> placeholder resolved after all chapters are known
  md.inline.ruler.before('link', 'xref', (state, silent) => {
    const src = state.src;
    const pos = state.pos;
    if (src.charCodeAt(pos) !== 0x5b || src.charCodeAt(pos + 1) !== 0x5b) return false;
    const end = src.indexOf(']]', pos + 2);
    if (end < 0) return false;
    const inner = src.slice(pos + 2, end);
    if (!/^(ev|fig|tab|ch|cht|g|repo|sec):/.test(inner)) return false;
    if (!silent) {
      const tok = state.push('xref', '', 0);
      tok.content = inner;
    }
    state.pos = end + 2;
    return true;
  });
  md.renderer.rules.xref = (tokens, idx) => `\u0000XREF${tokens[idx].content}\u0000`;

  // Heading ids + in-page TOC
  md.core.ruler.push('heading_ids', (state) => {
    const used = new Set();
    const toks = state.tokens;
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (t.type !== 'heading_open') continue;
      const inline = toks[i + 1];
      const plain = inline.children.filter((c) => c.type === 'text' || c.type === 'code_inline').map((c) => c.content).join('');
      let id = t.attrGet('id') || slugify(plain);
      let k = 2;
      const base = id;
      while (used.has(id)) id = `${base}-${k++}`;
      used.add(id);
      t.attrSet('id', id);
      if (t.tag === 'h2' || t.tag === 'h3') ctx.toc.push({ level: t.tag === 'h2' ? 2 : 3, id, text: plain });
      if (t.tag === 'h2' || t.tag === 'h3') ctx.anchors.add(id);
    }
  });

  // Tables scroll on small screens
  md.renderer.rules.table_open = () => '<div class="table-wrap"><table>\n';
  md.renderer.rules.table_close = () => '</table></div>\n';

  // Containers
  const callouts = {
    note: 'Note',
    'source-note': 'Note on the source',
    takeaways: 'Key takeaways',
    example: 'Example',
    definition: 'Definition',
    warning: 'Watch out',
    aside: '',
  };
  for (const [name, defTitle] of Object.entries(callouts)) {
    md.use(mdContainer, name, {
      render(tokens, idx) {
        const t = tokens[idx];
        if (t.nesting === 1) {
          const info = parseInfo(t.info);
          const title = info.rest || defTitle;
          const id = info.id ? ` id="${anchorFor(info.id)}"` : '';
          return `<aside class="callout callout-${name}"${id}>${title ? `<div class="callout-title">${md.renderInline(title)}</div>` : ''}\n`;
        }
        return '</aside>\n';
      },
    });
  }
  md.use(mdContainer, 'exercise', {
    render(tokens, idx) {
      return tokens[idx].nesting === 1 ? '<div class="exercise">\n' : '</div>\n';
    },
  });
  md.use(mdContainer, 'figure', {
    render(tokens, idx) {
      const t = tokens[idx];
      if (t.nesting === 1) {
        const info = parseInfo(t.info);
        const fig = ctx.registerFigure(info);
        const cls = ['fig'];
        if (info.attrs.wide) cls.push('wide');
        if (info.attrs.full) cls.push('full');
        ctx.figStack.push(fig);
        return `<figure class="${cls.join(' ')}" id="${fig.anchor}"><div class="fig-body">\u0000FIGBODY${fig.key}\u0000</div><figcaption><span class="fig-label">${fig.label}.</span> `;
      }
      const fig = ctx.figStack.pop();
      return `</figcaption>\u0000FIGDATA${fig.key}\u0000</figure>\n`;
    },
  });
  md.use(mdContainer, 'table', {
    render(tokens, idx) {
      const t = tokens[idx];
      if (t.nesting === 1) {
        const info = parseInfo(t.info);
        const tab = ctx.registerTable(info);
        return `<figure class="tbl" id="${tab.anchor}" data-label="${tab.label}">\n`;
      }
      return '</figure>\n';
    },
  });
  return md;
}

// ---------------------------------------------------------------- figure modules
async function loadFigure(src, chapterId) {
  const svgPath = path.join(FIGURES, `${src}.svg`);
  const mjsPath = path.join(FIGURES, `${src}.mjs`);
  if (fs.existsSync(mjsPath)) {
    const mod = await import(pathToFileURL(mjsPath).href + `?t=${Date.now()}`);
    const out = await mod.default({ repo: REPO, root: ROOT });
    return typeof out === 'string' ? { svg: out } : out;
  }
  if (fs.existsSync(svgPath)) return { svg: fs.readFileSync(svgPath, 'utf8') };
  warn(chapterId, `figure source not found: ${src}`);
  return { svg: `<div class="fig-missing">Figure <code>${esc(src)}</code> not found</div>` };
}
function prefixIds(svg, prefix) {
  // make ids unique per figure so markers/gradients from different figures do not collide
  const ids = new Set();
  svg.replace(/\sid="([^"]+)"/g, (_, id) => ids.add(id));
  for (const id of ids) {
    const re = new RegExp(`(id="|url\\(#|href="#)${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(["\\)])`, 'g');
    svg = svg.replace(re, `$1${prefix}-${id}$2`);
  }
  return svg;
}

// ---------------------------------------------------------------- render chapters
const globalRefs = {}; // fig:/tab: id -> {chapterId, label, anchor}
const rendered = {};

async function renderChapter(ch) {
  const file = path.join(CONTENT, `${ch.id}.md`);
  const exists = fs.existsSync(file);
  const src = exists ? fs.readFileSync(file, 'utf8') : `---\nsummary: ""\n---\n\n::: note Draft in progress\nThis chapter has not been written yet.\n:::\n`;
  const { fm, body } = splitFrontMatter(src);
  const ctx = {
    toc: [],
    anchors: new Set(),
    figs: [],
    tabs: [],
    figStack: [],
    registerFigure(info) {
      const k = ctx.figs.length + 1;
      const label = ch.shortLabel ? `Figure ${ch.shortLabel}.${k}` : `Figure ${k}`;
      const id = info.id || `fig:${ch.id}-${k}`;
      const fig = { key: `${ch.id}:${k}`, id, label, anchor: anchorFor(id), src: info.attrs.src, info };
      ctx.figs.push(fig);
      if (globalRefs[id]) warn(ch.id, `duplicate figure id ${id}`);
      globalRefs[id] = { chapterId: ch.id, label, anchor: fig.anchor };
      return fig;
    },
    registerTable(info) {
      const k = ctx.tabs.length + 1;
      const label = ch.shortLabel ? `Table ${ch.shortLabel}.${k}` : `Table ${k}`;
      const id = info.id || `tab:${ch.id}-${k}`;
      const tab = { id, label, anchor: anchorFor(id) };
      ctx.tabs.push(tab);
      if (globalRefs[id]) warn(ch.id, `duplicate table id ${id}`);
      globalRefs[id] = { chapterId: ch.id, label, anchor: tab.anchor };
      return tab;
    },
  };
  const md = makeMd(ctx);
  let html = md.render(body);

  // figure bodies
  for (const fig of ctx.figs) {
    let out = { svg: '' };
    if (fig.src) out = await loadFigure(fig.src, ch.id);
    let svg = out.svg || '';
    if (svg) svg = prefixIds(svg, fig.anchor);
    html = html.replace(`\u0000FIGBODY${fig.key}\u0000`, () => svg);
    const data = out.table ? `<details class="fig-data"><summary>Show the data</summary>${out.table}${out.source ? `<p class="fig-source">${out.source}</p>` : ''}</details>` : out.source ? `<p class="fig-source">${out.source}</p>` : '';
    html = html.replace(`\u0000FIGDATA${fig.key}\u0000`, () => data);
  }
  // figure captions: put the "Figure 1.2." label inside the first caption paragraph
  html = html.replace(/(<figcaption><span class="fig-label">[^<]*<\/span>) <p>/g, (_, lab) => `<figcaption><p>${lab.replace('<figcaption>', '')} `);
  // table captions: first <p> inside figure.tbl becomes the caption
  html = html.replace(/(<figure class="tbl" id="[^"]+" data-label="([^"]+)">)\s*<p>([\s\S]*?)<\/p>/g, (_, open, label, cap) => `${open}<figcaption><span class="fig-label">${label}.</span> ${cap}</figcaption>`);
  // exercises: split question / answer on the first <hr>
  html = html.replace(/<div class="exercise">\n([\s\S]*?)<\/div>\n/g, (_, inner) => {
    const parts = inner.split(/<hr>\n?/);
    const q = parts.shift();
    const a = parts.join('<hr>\n');
    return `<div class="exercise"><div class="exercise-q">${q}</div>${a.trim() ? `<details class="exercise-a"><summary>Show answer</summary><div>${a}</div></details>` : ''}</div>\n`;
  });
  // footnotes heading
  html = html.replace('<hr class="footnotes-sep">', '').replace('<section class="footnotes">', '<section class="footnotes"><h2 id="notes">Notes</h2>');

  const words = body.replace(/```[\s\S]*?```/g, '').split(/\s+/).filter(Boolean).length;
  rendered[ch.id] = { ch, fm, html, toc: ctx.toc, anchors: ctx.anchors, words, exists };
}

function resolveXrefs(chId, html) {
  return html.replace(/\u0000XREF([^\u0000]*)\u0000/g, (_, inner) => {
    const [ref, text] = inner.split('|');
    const kind = ref.slice(0, ref.indexOf(':'));
    const target = ref.slice(ref.indexOf(':') + 1);
    if (kind === 'ev') {
      const e = EVIDENCE[target];
      if (!e) { warn(chId, `unknown evidence label ${target}`); return `<span class="ev">${esc(target)}</span>`; }
      return `<a class="ev ev-${target}" href="preface.html#evidence-labels" data-tip="${esc(e[1])}">${esc(text || e[0])}</a>`;
    }
    if (kind === 'fig' || kind === 'tab') {
      const r = globalRefs[ref];
      if (!r) { warn(chId, `unknown reference ${ref}`); return `<span class="xref-missing">${esc(text || ref)}</span>`; }
      const href = r.chapterId === chId ? `#${r.anchor}` : `${byId[r.chapterId].file}#${r.anchor}`;
      return `<a class="xref" href="${href}">${esc(text || r.label)}</a>`;
    }
    if (kind === 'ch' || kind === 'cht' || kind === 'sec') {
      const [cid, anchor] = target.split('#');
      const c = byId[cid];
      if (!c) { warn(chId, `unknown chapter ${cid}`); return `<span class="xref-missing">${esc(text || cid)}</span>`; }
      if (anchor && rendered[cid] && rendered[cid].exists && !rendered[cid].anchors.has(anchor)) warn(chId, `unknown anchor ${cid}#${anchor}`);
      const href = `${c.file}${anchor ? `#${anchor}` : ''}`;
      let label = text;
      if (!label) {
        if (kind === 'cht') label = c.label ? `${c.label}, <em>${esc(c.title)}</em>` : `<em>${esc(c.title)}</em>`;
        else label = c.label || c.title;
      }
      return `<a class="xref" href="${href}">${label}</a>`;
    }
    if (kind === 'g') {
      const g = glossary[target];
      if (!g) warn(chId, `unknown glossary term ${target}`);
      const tip = g ? ` data-tip="${esc(`${g.term}: ${g.def}`)}"` : '';
      // Default link text: the term without its parenthetical, sentence case lowered
      // ("Projection (model view)" -> "projection"); an alias shows as written.
      const lowerFirst = (w) => (/^[A-Z][a-z]/.test(w) ? w[0].toLowerCase() + w.slice(1) : w);
      const deflt = g && target === g.id ? lowerFirst(g.term.replace(/\s*\([^)]*\)/g, '').trim()) : target.replace(/-/g, ' ');
      return `<a class="gloss" href="glossary.html#${g ? g.id : target}"${tip}>${text ? esc(text) : esc(deflt)}</a>`;
    }
    if (kind === 'repo') {
      const rel = target.split('#')[0];
      if (!fs.existsSync(path.join(REPO, rel))) warn(chId, `repo path not found: ${rel}`);
      return `<a class="repo" href="${STUDY_URL}${target}">${text ? esc(text) : `<code>${esc(target)}</code>`}</a>`;
    }
    return esc(inner);
  });
}

// ---------------------------------------------------------------- page template
function themeScript() {
  return `<script>(function(){try{var t=localStorage.getItem('book-theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t);}catch(e){}})();</script>`;
}
function head(title, desc) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc || book.description)}">
<script src="assets/fonts.js"></script>
<link rel="stylesheet" href="assets/book.css">
${themeScript()}
</head>`;
}
function topbar(current) {
  return `<header class="topbar">
  <a class="topbar-title" href="index.html">${esc(book.title)}</a>
  ${current ? `<span class="topbar-sep">/</span><span class="topbar-current">${current.label ? `${esc(current.label)} · ` : ''}${esc(current.title)}</span>` : ''}
  <span class="topbar-spacer"></span>
  <a class="topbar-link" href="index.html#contents">Contents</a>
  <button class="theme-toggle" type="button" aria-label="Switch colour theme" title="Switch colour theme"><span class="theme-icon"></span></button>
</header>
<div class="progress" aria-hidden="true"><div class="progress-bar"></div></div>`;
}

function chapterPage(r, prev, next) {
  const { ch, fm, toc, words } = r;
  const html = resolveXrefs(ch.id, r.html);
  const minutes = Math.max(1, Math.round(words / 230));
  const partLine = ch.part.kind === 'front' ? '' : ch.part.kind === 'appendix' ? 'Appendix' : `Part ${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'][ch.partNo - 1]} · ${esc(ch.part.title)}`;
  const tocHtml = toc.length
    ? `<nav class="toc" aria-label="On this page"><div class="toc-title">On this page</div><ol>${toc
        .map((t) => `<li class="toc-l${t.level}"><a href="#${t.id}">${esc(t.text)}</a></li>`)
        .join('')}</ol></nav>`
    : '';
  const summary = fm.summary ? `<p class="chapter-summary">${new MarkdownIt({ typographer: true }).renderInline(fm.summary)}</p>` : '';
  const navLink = (c, dir) =>
    c
      ? `<a class="pn pn-${dir}" href="${c.file}"><span class="pn-dir">${dir === 'prev' ? 'Previous' : 'Next'}</span><span class="pn-title">${c.label ? `${esc(c.label)}. ` : ''}${esc(c.title)}</span></a>`
      : '<span></span>';
  return `${head(`${ch.label ? `${ch.label}. ` : ''}${ch.title} · ${book.title}`, fm.summary)}
<body class="chapter-page">
${topbar(ch)}
<div class="layout">
<aside class="sidebar">${tocHtml}</aside>
<main class="chapter">
<header class="chapter-header">
  ${partLine ? `<div class="chapter-part">${partLine}</div>` : ''}
  ${ch.label ? `<div class="chapter-number">${esc(ch.label)}</div>` : ''}
  <h1>${esc(ch.title)}</h1>
  ${summary}
  <div class="chapter-meta">${minutes} min read</div>
</header>
<article class="prose">
${html}
</article>
<nav class="prevnext">${navLink(prev, 'prev')}${navLink(next, 'next')}</nav>
</main>
</div>
<div class="tooltip" role="tooltip" hidden></div>
<script src="assets/book.js" defer></script>
</body>
</html>
`;
}

function indexPage() {
  let totalWords = 0;
  for (const r of Object.values(rendered)) totalWords += r.words || 0;
  const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const parts = book.parts
    .map((p) => {
      const head = p.kind === 'front' ? '' : p.kind === 'appendix' ? `<h3 class="toc-part"><span class="toc-part-no">Appendices</span></h3>` : `<h3 class="toc-part"><span class="toc-part-no">Part ${roman[book.parts.filter((x) => !x.kind).indexOf(p)]}</span> ${esc(p.title)}</h3>`;
      const items = p.chapters
        .map((c0) => {
          const c = byId[c0.id];
          const r = rendered[c.id];
          const draft = r && !r.exists ? ' <span class="draft-tag">in progress</span>' : '';
          return `<li><a href="${c.file}"><span class="toc-num">${c.shortLabel || ''}</span><span class="toc-text"><span class="toc-ch-title">${esc(c.title)}${draft}</span><span class="toc-blurb">${esc(c.blurb || '')}</span></span></a></li>`;
        })
        .join('');
      return `<section class="toc-group">${head}<ol class="toc-list">${items}</ol></section>`;
    })
    .join('\n');
  return `${head(`${book.title} · ${book.subtitle}`)}
<body class="index-page">
${topbar(null)}
<main class="cover">
  <div class="cover-kicker">${esc(book.edition)}</div>
  <h1 class="cover-title">${esc(book.title)}</h1>
  <p class="cover-subtitle">${esc(book.subtitle)}</p>
  <p class="cover-abstract">${esc(book.description)}</p>
  <div class="cover-actions"><a class="button" href="${chapters[0].file}">Start reading</a><a class="button button-quiet" href="${byId['what-is-a-harness']?.file || chapters[1].file}">Go to Chapter 1</a></div>
  <section id="contents" class="contents">
    <h2>Contents</h2>
    ${parts}
  </section>
</main>
<div class="tooltip" role="tooltip" hidden></div>
<script src="assets/book.js" defer></script>
</body>
</html>
`;
}

// ---------------------------------------------------------------- main
function copyAssets() {
  fs.mkdirSync(path.join(SITE, 'assets'), { recursive: true });
  for (const f of fs.readdirSync(path.join(ROOT, 'assets'))) {
    const p = path.join(ROOT, 'assets', f);
    if (fs.statSync(p).isFile()) fs.copyFileSync(p, path.join(SITE, 'assets', f));
  }
  // Fonts: browsers refuse @font-face files over file:// URLs, so the book registers its
  // fonts from script (FontFace + ArrayBuffer). This works from disk and over HTTP alike.
  const faces = [
    ['DM Sans', 'normal', '100 1000', '@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2'],
    ['DM Sans', 'italic', '100 1000', '@fontsource-variable/dm-sans/files/dm-sans-latin-wght-italic.woff2'],
    ['DM Mono', 'normal', '400', '@fontsource/dm-mono/files/dm-mono-latin-400-normal.woff2'],
    ['DM Mono', 'normal', '500', '@fontsource/dm-mono/files/dm-mono-latin-500-normal.woff2'],
  ];
  const entries = [];
  for (const [family, style, weight, rel] of faces) {
    const p = path.join(ROOT, 'node_modules', rel);
    if (!fs.existsSync(p)) { warn('assets', `font missing: ${rel} (run npm install in book/)`); continue; }
    entries.push(`[${JSON.stringify(family)},${JSON.stringify(style)},${JSON.stringify(weight)},"${fs.readFileSync(p).toString('base64')}"]`);
  }
  const js = `/* Generated by build/build.mjs. Registers DM Sans and DM Mono (SIL Open Font License). */
(function(){var F=[${entries.join(',\n')}];
function buf(s){var b=atob(s),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer;}
if(!window.FontFace||!document.fonts)return;
for(var i=0;i<F.length;i++){try{var f=new FontFace(F[i][0],buf(F[i][3]),{style:F[i][1],weight:F[i][2]});document.fonts.add(f);}catch(e){}}})();
`;
  fs.writeFileSync(path.join(SITE, 'assets', 'fonts.js'), js);
  fs.rmSync(path.join(SITE, 'assets', 'fonts'), { recursive: true, force: true });
}

async function main() {
  fs.mkdirSync(SITE, { recursive: true });
  copyAssets();
  loadGlossary(makeMd({ toc: [], anchors: new Set(), figs: [], tabs: [], figStack: [], registerFigure: () => ({}), registerTable: () => ({}) }));
  // Pass 1: render every chapter (figures numbered, anchors collected). With --only, the
  // other chapters are still parsed so cross-references resolve, but only one page is written.
  for (const ch of chapters) await renderChapter(ch);
  const list = chapters;
  for (let i = 0; i < list.length; i++) {
    const ch = list[i];
    if (ONLY && ch.id !== ONLY) continue;
    const page = chapterPage(rendered[ch.id], list[i - 1], list[i + 1]);
    fs.writeFileSync(path.join(SITE, ch.file), page);
  }
  fs.writeFileSync(path.join(SITE, 'index.html'), indexPage());
  const done = chapters.filter((c) => rendered[c.id].exists).length;
  const words = Object.values(rendered).reduce((a, r) => a + (r.exists ? r.words : 0), 0);
  console.log(`Built ${ONLY ? `1 of ${chapters.length}` : chapters.length} pages · ${done}/${chapters.length} written · ~${words.toLocaleString()} words`);
  if (warnings.length) {
    const shown = ONLY ? warnings.filter((w) => w.startsWith(`[${ONLY}]`) || w.startsWith('[assets]')) : warnings;
    if (shown.length) console.log(`Warnings:\n  ${shown.join('\n  ')}`);
  }
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
