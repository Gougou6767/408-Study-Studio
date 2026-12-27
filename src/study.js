'use strict';
function R(t, s) {
  return Math.pow(1 + (Math.max(0, t) * 19) / 81 / Math.max(0.001, s), -0.5);
}
function elapsed(r) {
  return clamp((Date.now() - r.last) / day, 0, 3650);
}
function timeText(ms) {
  return ms < 3600000
    ? Math.max(1, Math.round(ms / 60000)) + ' 分钟'
    : ms < day
      ? (ms / 3600000).toFixed(1) + ' 小时'
      : (ms / day).toFixed(1) + ' 天';
}
function isCardSeen(id) {
  return !!rec[id] || done.includes(id);
}
function pool() {
  return cards
    .filter((c) => (chapter < 0 || c.ch === chapter) && (mode !== 'mark' || marks.includes(c.id)))
    .map((c) => c.id);
}
const grades = ['忘了', '模糊', '记得', '秒答'];
function saveStudy() {
  gotoView(0);
  save();
}
function learned() {
  if (phase !== 'read' || !valid(current())) return;
  done.push(current());
  activeId = -1;
  if (done.length === batch.length) {
    phase = 'quiz';
    for (let i = batch.length - 1; i > 0; i--) {
      let j = Math.floor(Math.random() * (i + 1));
      [batch[i], batch[j]] = [batch[j], batch[i]];
    }
    if (batch.length > 1 && batch.every((i, j) => done[j] === i)) batch.push(batch.shift());
  }
  saveStudy();
}
function showAnswer() {
  if (phase !== 'quiz' || reveal) return;
  let s = $('response').value;
  reveal = true;
  render();
  $('response').value = s;
  if (innerWidth < 700) $('response').scrollIntoView({ block: 'start' });
}
function earlyReview() {
  activeId = -1;
  skipped = [];
  scope = null;
  chapter = -1;
  mode = 'all';
  practiced = [];
  batch = reviewed()
    .sort((a, b) => rec[a.id].due - rec[b.id].due)
    .slice(0, 3)
    .map((c) => c.id);
  done = [];
  answered = [];
  phase = 'quiz';
  reveal = false;
  saveStudy();
}
const esc = mmEscHtml;
let scope = null,
  skipped = [],
  drafts = {},
  results = {},
  exDraft = {},
  wrong = {},
  picks = [],
  exId = -1,
  exFilter = -1,
  exType = -1,
  exList = [],
  exOrigin = 5;
const weak = (i) => !!rec[i] && rec[i].g < 3,
  due = (i) => !!rec[i] && rec[i].due <= Date.now();
const tally = (f) => cards.filter((c) => f(c.id)).length;
function state(i) {
  return !rec[i] ? 2 : weak(i) || due(i) ? 0 : rec[i].s >= 7 ? 3 : 1;
}
function status(i) {
  return state(i) === 0
    ? [weak(i) ? '薄弱' : '', due(i) ? '已到期' : ''].filter(Boolean).join(' · ')
    : states[state(i)];
}
function mmGetEffectiveTargetR() {
  const a = mmAdapt.recent,
    rate = (a.reduce((x, y) => x + y, 0) + 3.4) / (a.length + 4);
  return clamp(0.9 + (0.85 - rate) * 0.12, 0.88, 0.94);
}
function span(s) {
  return (s * (mmGetEffectiveTargetR() ** -2 - 1) * 81) / 19;
}
function estimate(id, g) {
  const r = rec[id],
    d = r?.d ?? 5,
    s = r?.s ?? 0.4,
    reps = r?.reps || 0,
    ret = r ? R(elapsed(r), s) : 0.5;
  const fuzz = 1 + 0.03 * Math.sin((reps + 1) * 83 + d * 17);
  const gain = mmAdapt.gain,
    growth = (((0.12 + 2.4 * (1 - ret)) * (11 - d)) / 6) * gain;
  const strengths = r
    ? [Math.min(s * 0.3, 0.06), Math.min(s * 0.76, 0.45), s * (1 + growth), s * (1.55 + growth * 1.5)]
    : [0.01, 0.04, 0.7, 2];
  const next = clamp(strengths[g - 1], 0.003, 3650);
  const raw = span(next) * fuzz;
  const interval = [
    clamp(raw * 1440, 3, 10) / 1440,
    clamp(raw * 1440, 20, 120) / 1440,
    clamp(raw, 0.15, 1700),
    clamp(raw, 0.45, 3000),
  ][g - 1];
  return {
    s: next,
    d: clamp(0.95 * d + 0.25 + [1, 0.5, -0.2, -0.7][g - 1], 1, 10),
    ms: Math.round(interval * day),
    ret,
  };
}
function grade(g) {
  const id = current();
  if (phase !== 'quiz' || !reveal || !valid(id) || ![1, 2, 3, 4].includes(g)) return;
  const r = rec[id],
    { ms, s, d, ret } = estimate(id, g),
    actual = +(g >= 3),
    now = Date.now();
  if (r) {
    mmAdapt.gain = clamp(mmAdapt.gain * Math.exp(0.08 * (actual - ret)), 0.75, 1.35);
    mmAdapt.points = [...mmAdapt.points, { id, tDays: elapsed(r), rPred: ret, actual }].slice(-360);
  }
  mmAdapt.recent = [...mmAdapt.recent, actual].slice(-12);
  if (!r) trackFirst(id);
  const dueTest = r && r.due <= now ? 1 : 0;
  rec[id] = {
    last: now, due: now + ms, s, d, g, reps: (r?.reps || 0) + 1,
    first: r ? r.first : actual,
    dueTests: (r?.dueTests || 0) + dueTest,
    dueHits: (r?.dueHits || 0) + dueTest * actual,
  };
  if (!actual) wrong[id] = { n: (wrong[id]?.n || 0) + 1, at: now, answer: drafts[id] || '' };
  delete drafts[id];
  answered.push(id);
  if (answered.length === batch.length) phase = 'end';
  activeId = -1;
  reveal = false;
  saveStudy();
}
function pending() {
  let ids = (scope ?? pool()).filter((i) => !practiced.includes(i));
  if (scope !== null) return ids;
  let expired = ids.filter(due).sort((a, b) => rec[a].due - rec[b].due);
  return mode === 'mark'
    ? ids
    : mode === 'weak'
      ? ids.filter((i) => state(i) === 0)
      : mode === 'new'
        ? ids.filter((i) => !rec[i])
        : [...expired, ...ids.filter((i) => !rec[i])];
}
function start(prefer = -1, skip = false) {
  activeId = -1;
  let choices = pending();
  if (!skip) skipped = [];
  else {
    skipped = uniq([...skipped, ...batch]);
    let unseen = choices.filter(i => !rec[i] && !skipped.includes(i));
    if (!unseen.length) {
      skipped = [...batch];
      unseen = choices.filter(i => !rec[i] && !skipped.includes(i));
    }
    if (unseen.length) choices = unseen;
  }
  if (choices.includes(prefer)) choices = [prefer, ...choices.filter((i) => i !== prefer)];
  const { done: today, goal } = planStats();
  const size = mode === 'new' && today < goal ? Math.min(3, goal - today) : 3;
  batch = choices.filter((i) => !!rec[i] === !!rec[choices[0]]).slice(0, size);
  phase = batch.length && rec[batch[0]] ? 'quiz' : 'read';
  done = [];
  answered = [];
  reveal = false;
  view = 0;
}
function study(ch, m = 'all', prefer = -1, ids = null) {
  chapter = ch;
  mode = m;
  scope = ids === null ? null : uniq(ids);
  practiced = [];
  start(prefer);
  saveStudy();
}
function limited() {
  return scope !== null || ['mark', 'weak'].includes(mode);
}
function nextBatch(skip = false) {
  if (phase === 'end' && limited()) practiced = uniq([...practiced, ...batch]);
  start(-1, skip);
  saveStudy();
}
function retry() {
  if (limited()) practiced = uniq([...practiced, ...batch.filter((i) => !weak(i))]);
  skipped = [];
  batch = batch.filter(weak);
  done = [];
  answered = [];
  phase = 'quiz';
  activeId = -1;
  reveal = false;
  saveStudy();
}
let activeId = -1;
function current() {
  const remaining = batch.filter((i) => !(phase === 'read' ? done : answered).includes(i));
  return remaining.includes(activeId) ? activeId : remaining[0];
}
function step(id) {
  if (
    !batch.includes(id) ||
    phase === 'end' ||
    id === current() ||
    (phase === 'read' && done.includes(id)) ||
    answered.includes(id) ||
    (phase === 'quiz' && !isCardSeen(id))
  )
    return;
  activeId = id;
  reveal = false;
  save();
  render();
}

function learn() {
  const id = current(),
    c = cardById[id],
    read = phase === 'read',
    count = (read ? done : answered).length;
  const title =
    mode === 'new' ? '今日新学' : mode === 'weak'
      ? '薄弱考点'
      : scope !== null
        ? '筛选练习'
        : mode === 'mark'
          ? '我的收藏'
          : chapter < 0
            ? '全部章节'
            : names[chapter];
  let top = heading(
    title,
    scope !== null ? '已选 ' + scope.length + ' 张' : '408 · 数据结构',
    batch.length && phase !== 'end'
      ? `<div class="row small"><span class="steps">${batch.map((i, j) => `<i class="${j <= count ? 'yes' : ''}"></i>`).join('')}</span>本组 ${count + 1} / ${batch.length}</div>`
      : '',
  );
  if (!batch.length || phase === 'end') {
    const again = batch.filter(weak),
      more = pending().filter((i) => !batch.includes(i)),
      quotaDone = mode === 'new' && planStats().done >= planStats().goal,
      hasNext = tally(due) || reviewed().length < N;
    return (
      top +
      `<section class="box empty"><div class="finish">${I('check')}</div>
   <h2>${batch.length ? (scope && !more.length ? '本次筛选练习完成' : '本组默写完成') : '当前范围暂无待学卡片'}</h2>
   <p>${batch.length ? '本组记得或秒答 ' + (batch.length - again.length) + ' / ' + batch.length + ' 张。' : ''}全库还有 ${tally(due)} 张到期，${N - reviewed().length} 张未背。</p>
   ${batch.map((i) => `<div class="pair summaryRow"><b>${esc(cardById[i].q)}</b><small>${grades[rec[i].g - 1]} · ${whenText(i)}</small></div>`).join('')}
   <div class="row wrap centered">${again.length ? '<button class="btn" onclick="retry()">重练本组薄弱卡</button>' : ''}
   ${more.length ? `<button class="primary" onclick="nextBatch()">${quotaDone ? '已达标，再学一组' : '继续下一组'}</button>` : scope ? (mode === 'weak' ? '' : '<button class="primary" onclick="gotoView(1)">返回考点库</button>') : hasNext ? '<button class="primary" onclick="study(-1)">继续全库学习</button>' : '<button class="primary" onclick="earlyReview()">提前复习</button>'}
   <button class="btn" onclick="gotoView(6)">查看错题本</button></div></section>`
    );
  }

  let label = read ? '新学连背' : done.length ? '新学乱序默写' : '老卡复习默写',
    atEnd = count + 1 === batch.length;
  return (
    top +
    `<section class="box card ${id === 0 && (read || reveal) ? 'illustrated' : ''}">
 <div class="pair"><div class="row"><span class="badge">${I(read ? 'book' : 'edit')}${label}</span><span class="small">第 ${pad(c.ch + 1)} 章　·　考点 ${num(id)}</span></div>${markButton(id)}</div>
 <div class="face"><h2 class="q">${esc(c.q)}</h2>
 ${read ? '' : `<textarea id="response" rows="3" maxlength="5000" placeholder="写下关键词或公式，也可以口述后核对…" aria-label="我的默写" oninput="writeDraft(${id},this.value)" ${reveal ? 'readonly' : ''}>${esc(drafts[id] || '')}</textarea><small id="draftState">${drafts[id] ? '已恢复本题草稿' : '输入自动保存，评分后清空本题草稿'}</small>`}
 ${
   read || reveal
     ? `${!read ? '<p class="tag" style="margin:16px 0 4px">参考答案 · 对照关键词自评</p>' : ''}${id === 0 ? `<div class="first"><div>${['逻辑结构', '存储结构', '数据的运算'].map((s, j) => `<p><em>${j + 1}</em><b>${s}</b><span>${['数据元素之间的逻辑关系', '数据及其关系在计算机中的表示', '对数据进行的操作及其实现'][j]}</span></p>`).join('')}</div>${art()}</div>` : `<div class="answer">${esc(c.a)}</div>`}
 <div class="hint">${I('bulb')}<div><b>记忆提示</b>${esc(c.h)}${linkLab(id)}</div></div>`
     : ''
 }</div>
 ${read ? `<div class="action"><span class="small desk-only"><kbd>Space</kbd> 确认已背</span><span class="small mobile">背完自动默写</span><button class="primary" onclick="learned()">已背会，${atEnd ? '开始默写' : '下一张'} </button></div>` : !reveal ? `<div class="action"><span class="small desk-only">按 <kbd>Ctrl + Enter</kbd> 核对</span><button class="primary" onclick="showAnswer()">核对答案 </button></div>` : `<div class="grades">${grades.map((s, j) => `<button class="btn" style="color:${[colors[0], colors[1], colors[3], 'var(--blue)'][j]}" onclick="grade(${j + 1})"><span>${j + 1} · ${s}</span><small>${timeText(estimate(id, j + 1).ms)}后</small></button>`).join('')}</div>`}
 </section><div class="group"><div class="pair"><h3>本组考点</h3>${read && pending().some((i) => !rec[i] && !batch.includes(i)) ? `<button class="mutebtn" onclick="nextBatch(true)">${I('shuffle')}换一组</button>` : '<small>先背再默 · 自评后计入进度</small>'}</div>
 <div class="tiles">${batch
   .map((i, j) => {
     let used = (read ? done : answered).includes(i);
     return `<button class="box tile ${i === id ? 'active' : ''}" onclick="step(${i})" ${used ? 'disabled' : ''}><small>${pad(j + 1)} <b>${used ? '已完成' : i === id ? '进行中' : drafts[i] ? '有草稿' : read ? '待学习' : '待默写'}</b></small><span>${esc(cardById[i].q)}</span></button>`;
   })
   .join('')}</div></div>`
  );
}
function writeDraft(i, v) {
  if (v) drafts[i] = v;
  else delete drafts[i];
  save();
  $('draftState').textContent = localOK ? '正在保存草稿…' : '请用进度与存档备份';
}

function art() {
  const plate = (y, col, body) => `<g transform="translate(0 ${y})">
 <path d="M30 55v9q0 5 7 8l95 47q8 4 16 0l95-47q7-3 7-8v-9" fill="${col}" stroke="#148e78"/>
 <path d="M140 114v7" stroke="#178572"/>
 <path d="M35 49Q25 55 35 61L132 109Q140 113 148 109L245 61Q255 55 245 49L148 2Q140 -2 132 2Z" fill="url(#layer)" stroke="#178572" stroke-width="1.25"/>
 ${body}</g>`;
  const nodes = [
    [84, 53],
    [140, 26],
    [140, 79],
    [196, 53],
    [140, 52],
  ];
  return `<svg class="art" viewBox="0 0 280 236" aria-label="从上到下依次为数据关系、存储单元与操作示意">
 <defs><pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r=".9" fill="#64ac99" opacity=".32"/></pattern>
 <linearGradient id="layer" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#eafff6"/><stop offset=".5" stop-color="#c0f4e0"/><stop offset="1" stop-color="#69d0b1"/></linearGradient>
 <linearGradient id="orb" x1=".2" y1="0" x2=".6" y2="1"><stop stop-color="#39bea0"/><stop offset="1" stop-color="#006e58"/></linearGradient></defs>
 <rect width="280" height="236" fill="url(#dots)"/>
 ${plate(104, '#3aa88b', '<path d="M61 51l79 39 77-38m-20 0h20l-6 11" stroke="#078065" fill="none" stroke-width="3"/>')}
 ${plate(59, '#5ec6a5', Array.from({ length: 4 }, (_, i) => `<path d="M${63 + i * 22} ${51 + i * 11}l17 8 54-27-17-8z" fill="#18a884" stroke="#117d65"/>`).join(''))}
 ${plate(14, '#68caaa', `<path d="M84 53l56-27 56 27-56 26zM84 53h112M140 26v53" fill="none" stroke="#07876c" stroke-width="2.5"/>${nodes.map(([x, y], i) => `<g transform="translate(${x} ${y})"><ellipse cy="3" rx="13" ry="7" fill="#066858"/><ellipse rx="13" ry="7" fill="${i === 4 ? '#ffbb62' : 'url(#orb)'}" stroke="#f2fffa" stroke-width="1.8"/></g>`).join('')}`)}
 <path d="M47 84H15v-38M231 137h32v39M39 166h-15v24M222 36h27V16" stroke="#35a389" stroke-dasharray="4 4" fill="none"/>
 ${[
   [15, 46],
   [263, 176],
   [24, 190],
   [249, 16],
 ]
   .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#52b49d"/>`)
   .join('')}
 </svg>`;
}
