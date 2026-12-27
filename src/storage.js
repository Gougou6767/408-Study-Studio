'use strict';
function download() {
  let a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(collectFullSnapshot())], { type: 'application/json' }),
  );
  a.download = '408-数据结构-' + Date.now() + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function encode() {
  return (
    'BM2-' +
    btoa(
      Array.from(new TextEncoder().encode(JSON.stringify(collectFullSnapshot())), (b) =>
        String.fromCharCode(b),
      ).join(''),
    )
  );
}
function decode(s) {
  s = s.trim();
  return JSON.parse(
    s.startsWith('BM2-')
      ? new TextDecoder().decode(Uint8Array.from(atob(s.slice(4)), (c) => c.charCodeAt(0)))
      : s,
  );
}
async function copyCode() {
  let s = encode();
  $('code').value = s;
  $('code').select();
  try {
    await navigator.clipboard.writeText(s);
    $('message').textContent = '恢复码已复制';
  } catch {
    $('message').textContent = '恢复码已选中，请手动复制';
  }
}
function collectFullSnapshot() {
  return {
    version: 1,
    course: 'DS408',
    plan,
    stamp,
    activeId,
    rec,
    marks,
    chapter,
    mode,
    practiced,
    batch,
    phase,
    done,
    answered,
    dark,
    mmAdapt,
    scope,
    drafts,
    wrong,
    results,
    exDraft,
    exId,
    exFilter,
    exType,
    exOrigin,
    exList,
    view,
    filter,
    onlyMarks,
    cat,
    query,
    focusId,
    axis,
    boost,
    wave,
    shift,
  };
}
function save() {
  stamp = Date.now();
  const data = collectFullSnapshot();
  rev++;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    localOK = true;
  } catch {
    localOK = false;
  }
  if (db)
    try {
      let tx = db.transaction('store', 'readwrite');
      tx.onabort = () => {
        if (!localOK) toast('自动保存失败，请立即备份');
      };
      tx.objectStore('store').put(data, KEY);
    } catch {
      if (!localOK) toast('请立即导出进度备份');
    }
  else if (!localOK) toast('浏览器存储不可用，请导出进度备份');
}
const bounded = (v, min, max, fallback) => (Number.isInteger(v) && v >= min && v <= max ? v : fallback);
const textVal = (s, n = 5000) => (typeof s === 'string' ? s.slice(0, n) : '');
const records = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
function applyFullSnapshot(x) {
  if (x?.version !== 1 || x.course !== 'DS408' || !records(x.rec)) throw Error('格式不符');
  const now = Date.now(),
    newRec = {},
    ds = {},
    ws = {},
    rs = {},
    es = {};
  for (const { id } of cards) {
    if (textVal(x.drafts?.[id])) ds[id] = textVal(x.drafts[id]);
    const a = x.rec[id];
    if (!records(a) || !(a.reps > 0)) continue;
    newRec[id] = {
      last: safe(a.last, 0, now, now),
      due: a.last > now + 60000 ? now : safe(a.due, 0, now + 3000 * day, now),
      s: safe(a.s, 0.003, 3650, 0.4),
      d: safe(a.d, 1, 10, 5),
      g: Math.round(safe(a.g, 1, 4)),
      reps: Math.round(safe(a.reps, 1, 1e6)),
    };
    let w = x.wrong?.[id];
    if (w || newRec[id].g < 3)
      ws[id] = {
        n: bounded(w?.n, 1, 1e6, 1),
        at: safe(w?.at, 0, now, newRec[id].last),
        answer: textVal(w?.answer),
      };
  }
  if (Object.keys(x.rec).length && !Object.keys(newRec).length) throw Error('学习记录损坏');
  for (let i = 0; i < questions.length; i++) {
    const val = textVal(x.exDraft?.[i], 12000);
    if (val) es[i] = val;
    let r = x.results?.[i];
    if (!records(r) || !r.tries) continue;
    rs[i] = {
      tries: bounded(r.tries, 1, 1e6, 1),
      miss: bounded(r.miss, 0, 1e6, 0),
      ok: r.ok === true,
      answer: textVal(r.answer, 12000),
      at: safe(r.at, 0, now),
      retry: !!r.retry,
    };
  }
  rec = newRec;
  loadPlan(x.plan);
  drafts = ds;
  wrong = ws;
  results = rs;
  exDraft = es;
  const m = x.mmAdapt || {};
  mmAdapt = {
    gain: safe(m.gain, 0.75, 1.35, 1),
    recent: Array.isArray(m.recent) ? m.recent.filter((v) => v === 0 || v === 1).slice(-12) : [],
    points: Array.isArray(m.points)
      ? m.points
          .filter((p) => p && valid(p.id) && rec[p.id])
          .slice(-360)
          .map((p) => ({
            id: p.id,
            tDays: safe(p.tDays, 0, 3650),
            rPred: safe(p.rPred, 0, 1),
            actual: +(p.actual === 1),
          }))
      : [],
  };
  stamp = safe(x.stamp, 0, now);
  marks = uniq(x.marks);
  dark = x.dark === true;
  chapter = bounded(x.chapter, -1, 6, 0);
  mode = ['mark', 'weak', 'all', 'new'].includes(x.mode) ? x.mode : 'all';
  scope = Array.isArray(x.scope) ? uniq(x.scope) : null;
  practiced = limited() ? uniq(x.practiced) : [];
  batch = uniq(x.batch)
    .filter((i) => !scope || scope.includes(i))
    .slice(0, 3);
  phase = ['read', 'quiz', 'end'].includes(x.phase) ? x.phase : 'read';
  answered = uniq(x.answered).filter((i) => batch.includes(i) && rec[i]);
  done = uniq(x.done).filter((i) => batch.includes(i));
  reveal = false;
  if (
    !batch.length ||
    (phase === 'quiz' && (answered.length === batch.length || batch.some((i) => !isCardSeen(i)))) ||
    (phase === 'read' && (done.length === batch.length || batch.some((i) => rec[i]))) ||
    (phase === 'end' && !batch.every((i) => rec[i]))
  )
    start();
  activeId = batch.includes(x.activeId) ? x.activeId : -1;
  view = bounded(x.view, 0, 7, 0);
  filter = bounded(x.filter, -1, 6, -1);
  onlyMarks = x.onlyMarks === true;
  cat = bounded(x.cat, -1, 6, -1);
  query = textVal(x.query, 250);
  exFilter = bounded(x.exFilter, -1, 6, -1);
  exType = bounded(x.exType, -1, 3, -1);
  exOrigin = x.exOrigin === 6 ? 6 : 5;
  exId = bounded(x.exId, -1, questions.length - 1, -1);
  exList = uniq(x.exList).filter((i) => i < questions.length);
  if (!exList.includes(exId)) exId = -1;
  focusId = valid(x.focusId) ? x.focusId : -1;
  axis = x.axis === 1 ? 1 : 7;
  boost = bounded(x.boost, 0, 3, 1);
  wave = x.wave !== false;
  shift = bounded(x.shift, 0, 100, 100);
}
function init() {
  try {
    let s = JSON.parse(localStorage.getItem(KEY));
    if (s) applyFullSnapshot(s);
    else {
      start();
      view = 7;
    }
  } catch {
    start();
    view = 7;
  }
  ready = true;
  render();
  try {
    const req = indexedDB.open(KEY, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('store');
    req.onsuccess = () => {
      db = req.result;
      const q = db.transaction('store').objectStore('store').get(KEY);
      q.onsuccess = () => {
        if (!rev && q.result?.stamp > stamp)
          try {
            applyFullSnapshot(q.result);
            render();
          } catch {}
        else if (rev || (stamp > 0 && !q.result)) save();
      };
    };
  } catch {}
}
function restore(s) {
  try {
    const data = decode(s);
    if (data?.course !== 'DS408' || data.version !== 1 || !records(data.rec)) throw Error();
    if (!confirm('将用存档替换当前进度、草稿和错题。确定继续？')) return;
    applyFullSnapshot(data);
    save();
    $('modal').close();
    gotoView(view);
    toast('已恢复存档');
  } catch {
    $('message').textContent = '无法读取，请选择本系统导出的 JSON 或 BM2- 恢复码。';
  }
}
function backup() {
  modal(
    '进度与存档',
    `<p>已练 ${reviewed().length} 张卡，收藏 ${marks.length} 张，专项已做 ${Object.keys(results).length} 题。<button class="mutebtn" onclick="$('modal').close();gotoView(3)">查看曲线</button></p><p>记录仅在本浏览器保存。换文件、换设备或清缓存前请先导出。旧版 JSON 和 BM2- 恢复码可直接导入，导入会替换当前数据。</p><button class="btn" onclick="download()">导出 JSON</button><button class="btn" onclick="$('file').click()">导入 JSON</button><input hidden type="file" id="file" accept=".json" onchange="if(this.files[0])this.files[0].text().then(restore);this.value=''"><hr><textarea id="code" rows="3" placeholder="在此粘贴 BM2- 恢复码"></textarea><button class="btn" onclick="copyCode()">复制恢复码</button><button class="btn" onclick="restore($('code').value)">从恢复码导入</button><p id="message" role="status"></p>`,
  );
}
function help() {
  modal(
    '使用说明',
    `<p><b>总览</b>　点日历设置第一轮学习的目标日期。计划会按剩余天数分配新卡，已到期卡另行复习。新学卡片在第一次评分后计数。</p><p><b>学习台</b>　每组至多 3 张。新卡先背再乱序默写，老卡直接默写。按空格确认、Ctrl + Enter 核对、数字 1–4 自评。切换章节会重新组卡，未评分草稿可在考点库中找回。</p>
<p><b>待回顾</b>　包括上次选忘了或模糊的薄弱卡，以及已到复习时间的卡，两者可能重叠。常规学习优先复习到期卡。稳定度达到 7 天、最近答对且未到期视为已掌握。</p>
<p><b>考点库</b>　按章节、关键词、状态或收藏筛选，再练当前结果。专项练习中的算法题按参考解自评，不执行输入代码。错题本按最近一次表现区分待订正与已订正。</p>
<p><b>存档</b>　自动保存在当前浏览器，换文件前请先导出 JSON。记忆曲线为间隔模型估计，不能预测考试成绩。</p>`,
  );
}
