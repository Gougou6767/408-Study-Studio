'use strict';
const $ = (id) => document.getElementById(id),
  states = ['待回顾', '巩固中', '未背', '已掌握'],
  colors = ['var(--red)', 'var(--yellow)', '#abb9c4', 'var(--bright)'],
  navs = ['学习台', '考点库', '速查表', '记忆曲线', '算法演示', '专项练习', '错题本', '总览'],
  icons = {
    home: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    calendar: 'M4 5h16v16H4zM8 3v4M16 3v4M4 10h16M8 14h2M14 14h2',
    clock: 'M12 7v5l4 2M2 12a10 10 0 1 1 20 0 10 10 0 0 1-20 0',

    lab: 'M4 5h16v14H4zM10 9v6l5-3z',
    wrong: 'M5 4h15v16H5zM3 8h4M3 16h4M11 10l5 5m-5 0 5-5',
    list: 'M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h3',
    prev: 'M20 12H4m6 6-6-6 6-6',
    book: 'M12 6C8 3 4 4 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-3 0-7-1-10 2v14',
    stack: 'm2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
    table: 'M3 4h18v16H3zM3 9h18M3 14h18M10 9v11',
    curve: 'M2 3v18h20M5 15l5-6 4 3 7-8',
    moon: 'M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z',
    sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M12 7a5 5 0 1 0 .01 0',
    save: 'M3 4h15l3 3v14H3zM7 4v6h10V4M7 21v-7h10v7',
    mark: 'M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-5z',
    bulb: 'M9 17h6c0-4 4-4 4-9a7 7 0 0 0-14 0c0 5 4 5 4 9M10 21h4M12 16v-5L9 9m3 2 3-2',
    arrow: 'M4 12h16m-6-6 6 6-6 6',
    check: 'M4 12l5 5L20 6',
    menu: 'M3 6h18M3 12h18M3 18h18',
    close: 'M5 5l14 14M5 19 19 5',
    shuffle: 'M3 6h3c5 0 7 12 12 12h3l-3-3m3 3-3 3M3 18h3c2 0 3-2 4-3m4-6c2-3 3-3 7-3l-3-3m3 3-3 3',
    edit: 'M4 20l1-5L17 3l4 4L9 19zM14 6l4 4',
    help: 'M12 2a10 10 0 1 0 .01 0M9 9a3 3 0 1 1 4 3c-1 .4-1 1-1 2M12 17v.1',
  };
function I(k) {
  return `<svg aria-hidden="true" class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>`;
}
const cards = deck.flatMap((sec, ch) => sec.map(([id, q, a, h]) => ({ id, ch, q, a, h }))),
  cardById = Object.fromEntries(cards.map(c => [c.id, c])),
  questionById = Object.fromEntries(questions.map(t => [t.id, t])),
  validQuestion = id => Number.isInteger(id) && !!questionById[id],
  N = cards.length,
  day = 86400000,
  KEY = 'ds408-v1',
  pad = (n) => String(n).padStart(2, '0'),
  num = (id) => String(id + 1).padStart(3, '0'),
  clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  safe = (x, a, b, d = a) => (typeof x === 'number' && Number.isFinite(x) ? clamp(x, a, b) : d),
  valid = (id) => Number.isInteger(id) && !!cardById[id],
  uniq = (a) => (Array.isArray(a) ? [...new Set(a.filter(valid))] : []);
function mmEscHtml(v) {
  return String(v).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
}
let practiced = [],
  answered = [],
  rec = {},
  marks = [],
  chapter = 0,
  mode = 'all',
  batch = [],
  phase = 'read',
  done = [],
  reveal = false,
  view = 7,
  dark = matchMedia('(prefers-color-scheme: dark)').matches,
  db,
  localOK = true,
  stamp = 0,
  ready = false,
  filter = -1,
  cat = -1,
  onlyMarks = false,
  query = '',
  timer,
  focusId = -1,
  axis = 7,
  boost = 1,
  wave = true,
  shift = 0;
var mmAdapt = { gain: 1, recent: [], points: [] };
function toast(s) {
  $('toast').textContent = s;
  $('toast').hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => ($('toast').hidden = true), 2800);
}
function drawer(on) {
  $('side').classList.toggle('open', on);
  $('back').hidden = !on;
}
function gotoView(v) {
  showing = false;
  view = v;
  drawer(false);
  render();
  saveRoute();
  window.scrollTo(0, 0);
}
function toggleTheme() {
  dark = !dark;
  save();
  theme();
}
function theme() {
  document.body.classList.toggle('dark', dark);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  $('tools').innerHTML =
    `<button class="icon" title="使用说明" onclick="help()">${I('help')}</button><button class="icon" title="切换明暗" onclick="toggleTheme()">${I(dark ? 'sun' : 'moon')}</button><button class="btn" title="进度与存档" onclick="backup()">${I('save')}进度与存档</button>`;
}
function toggleMark(id, el) {
  marks = marks.includes(id) ? marks.filter((x) => x !== id) : [...marks, id];
  save();
  sidebar();
  if (onlyMarks && view === 1) renderEntries();
  else el.outerHTML = markButton(id);
}
function markButton(id) {
  let yes = marks.includes(id);
  return `<button class="icon saver ${yes ? 'saved' : ''}" title="${yes ? '取消收藏' : '收藏考点'}" aria-pressed="${yes}" onclick="toggleMark(${id},this)">${I('mark')}</button>`;
}
function library(s = -1, m = false) {
  filter = s;
  onlyMarks = m;
  cat = -1;
  query = '';
  gotoView(1);
}
function heading(title, sub = '', right = '') {
  return `<div class="pair heading"><div class="row"><button class="icon mobile" title="章节目录" onclick="drawer(true)">${I('menu')}</button><h1>${title}</h1>${sub ? `<span class="sub">${sub}</span>` : ''}</div>${right}</div>`;
}
function sheets() {
  return (
    heading('速查表', '临考对照 · 5 张表') +
    tables
      .map(
        ([title, note, ...rows]) =>
          `<section class="box pad"><h2>${title}</h2><p class="small">${note}</p><div class="tablewrap"><table>${rows
            .map((row, i) => {
              let cell = i ? 'td' : 'th';
              return (
                '<tr>' +
                row
                  .split('|')
                  .map((x) => '<' + cell + '>' + x + '</' + cell + '>')
                  .join('') +
                '</tr>'
              );
            })
            .join('')}</table></div></section>`,
      )
      .join('')
  );
}
function reviewed() {
  return cards.filter((c) => rec[c.id]);
}
const percent = (n) => Math.round(100 * n) + '%',
  avg = (a) => a.reduce((n, x) => n + x, 0) / Math.max(1, a.length);
function modal(title, html) {
  $('modal').innerHTML =
    `<div class="pair"><h2>${title}</h2><button class="icon" onclick="$('modal').close()" title="关闭">${I('close')}</button></div>${html}`;
  $('modal').showModal();
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') drawer(false);
  if (
    view !== 0 ||
    $('modal').open ||
    $('side').classList.contains('open') ||
    e.repeat ||
    e.isComposing ||
    !batch.length
  )
    return;
  if (e.ctrlKey && e.key === 'Enter' && phase === 'quiz' && $('response')) {
    e.preventDefault();
    showAnswer();
    return;
  }
  if (e.target.matches('textarea:not([readonly]),input,select')) return;
  if (e.code === 'Space' && phase === 'read' && !e.target.matches('button')) {
    e.preventDefault();
    learned();
  }
  if (reveal && /^[1-4]$/.test(e.key)) grade(+e.key);
});

function render() {
  stopPlay();
  theme();
  sidebar();
  document.body.classList.toggle('overview', view === 7);
  $('nav').innerHTML = [7, 0, 1, 4, 5, 6, 3, 2]
    .map(
      (i) =>
        `<button onclick="gotoView(${i})" class="${i === view ? 'active' : ''}" ${i === view ? 'aria-current="page"' : ''}>${I(['book', 'stack', 'table', 'curve', 'lab', 'list', 'wrong', 'home'][i])}${navs[i]}</button>`,
    )
    .join('');
  $('main').innerHTML = [learn, bank, sheets, curve, lab, exercises, mistakes, overview][view]();
  const nav = $('nav'), active = nav.querySelector('.active');
  if (active && nav.scrollWidth > nav.clientWidth)
    nav.scrollLeft = active.offsetLeft - nav.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
  if (view === 1) renderEntries();
  if (view === 3) plot();
  if (view === 4) drawLab();
}
function sidebar() {
  let n = reviewed().length;
  $('side').innerHTML =
    `<div class="row overall"><div class="ring" style="--n:${(100 * n) / N}%"><strong>${Math.round((100 * n) / N)}%</strong></div><div><small>考点进度</small><div><strong class="num">${n}</strong><span class="soft"> / ${N}</span></div></div></div>
 <div class="states">${states.map((s, i) => `<button onclick="library(${i})"><span><i class="dot" style="background:${colors[i]}"></i>${s}</span><b>${tally((j) => state(j) === i)}</b></button>`).join('')}</div>
 <div class="duo"><button onclick="library(4)">薄弱 ${tally(weak)}</button><i></i><button onclick="library(5)">到期 ${tally(due)}</button></div>
 <hr><div class="pair sideTitle"><b>章节目录</b><button class="mutebtn" onclick="study(-1)">全部学 </button></div>
 ${names.map((s, i) => `<button class="chap ${chapter === i && view === 0 ? 'active' : ''}" onclick="study(${i})"><i>${pad(i + 1)}</i>${s}<small>${reviewed().filter((c) => c.ch === i).length} / ${deck[i].length}</small></button>`).join('')}
 <hr><button class="chap" onclick="library(-1,true)">${I('mark')}我的收藏<small>${marks.length}</small></button>`;
}
function bank() {
  return (
    heading('考点库', '共 ' + N + ' 张') +
    `<div class="filters"><input id="search" type="search" placeholder="搜索考点、公式、关键词…" value="${esc(query)}" oninput="query=this.value;renderEntries()"><select aria-label="章节" onchange="cat=+this.value;renderEntries()">${options(['全部章节', ...names], cat)}</select><select aria-label="状态" onchange="filter=+this.value;renderEntries()">${options(['全部状态', ...states, '薄弱', '已到期', '有草稿'], filter)}</select><button class="btn ${onlyMarks ? 'on' : ''}" onclick="onlyMarks=!onlyMarks;render()">${I('mark')}收藏</button></div><div id="entries"></div>`
  );
}
function options(arr, value) {
  return arr
    .map((s, i) => `<option value="${i - 1}" ${value === i - 1 ? 'selected' : ''}>${s}</option>`)
    .join('');
}
function renderEntries() {
  let rows = cards.filter(
    (c) =>
      (cat < 0 || c.ch === cat) &&
      (filter < 0 ||
        (filter === 4
          ? weak(c.id)
          : filter === 5
            ? due(c.id)
            : filter === 6
              ? !!drafts[c.id]
              : state(c.id) === filter)) &&
      (!onlyMarks || marks.includes(c.id)) &&
      [c.q, c.a, c.h, names[c.ch], num(c.id)].join(' ').toLowerCase().includes(query.toLowerCase().trim()),
  );
  picks = rows.map((c) => c.id);
  $('entries').innerHTML =
    `<div class="pair wrap bankhead"><small>${rows.length} 张 · 点击问题展开</small><div class="row"><button class="mutebtn" onclick="library()">重置</button>${rows.length ? `<button class="btn on" onclick="study(cat,'all',-1,picks)">练这 ${rows.length} 张 </button>` : ''}</div></div>` +
    rows
      .map(
        (c) =>
          `<article class="box entry"><div class="pair"><small>${num(c.id)} · ${names[c.ch]}　<i class="dot" style="background:${colors[state(c.id)]}"></i>${status(c.id)}${drafts[c.id] ? ' · 有草稿' : ''}${rec[c.id] ? ' · ' + whenText(c.id) : ''}</small>${markButton(c.id)}</div><details><summary>${esc(c.q)}</summary><p>${esc(c.a)}</p><p class="soft">${esc(c.h)}</p><button class="btn" onclick="study(cat,'all',${c.id},picks)">从这张开始 </button></details></article>`,
      )
      .join('') +
    (rows.length ? '' : '<div class="empty box">没有匹配的考点，试试其他筛选条件。</div>');
}
function whenText(i) {
  return (
    new Date(rec[i].due).toLocaleString('zh-CN', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }) + ' 复习'
  );
}
setInterval(() => {
  if (!ready || $('modal').open || document.hidden) return;
  sidebar();
  if (view === 7) $('main').innerHTML = overview();
  if (view === 1 && [0, 1, 3, 5].includes(filter) && !document.querySelector('details[open]'))
    renderEntries();
}, 60000);
