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
    version: 2,
    revision,
    generation,
    skipped,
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
// Navigation belongs to the tab. Persist the last study batch as a cross-session
// fallback but never write the shared archive for navigation alone.
const ARCHIVE = 'ds408-v2', ROUTE = ARCHIVE + ':route', BACKUP = ARCHIVE + ':backup';
const routeFields = ['view','exId','exList','exFilter','exType','exOrigin','cat','query',
  'filter','onlyMarks','focusId','axis','boost','wave','shift'];
const studyFields = ['chapter','mode','practiced','batch','phase','done','answered',
  'scope','activeId','skipped'];
const copy = x => JSON.parse(JSON.stringify(x));
function same(a,b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(k => same(a[k],b[k]));
}
const select = (obj, fields) => Object.fromEntries(fields.map(k => [k, obj[k]]));
let baseline, persisted, revision = 0, generation = 0, pendingWrites = 0, blocked = false;
function readJSON(key, session = false) {
  try { return JSON.parse((session ? sessionStorage : localStorage).getItem(key)); }
  catch { return null; }
}
function saveRoute() {
  try {
    const snapshot = collectFullSnapshot();
    sessionStorage.setItem(ROUTE, JSON.stringify({generation, ...select(snapshot, routeFields)}));
  } catch {}
}
function newer(a,b) {
  if (!a) return b;
  if (!b) return a;
  return (a.revision || 0) !== (b.revision || 0)
    ? ((a.revision || 0) > (b.revision || 0) ? a : b)
    : (a.stamp >= b.stamp ? a : b);
}
function changedKeys(prev, next) {
  return [...new Set([...Object.keys(prev), ...Object.keys(next)])].filter(id => !same(prev[id], next[id]));
}
function mergeChanges(before, after, latest, replace) {
  if ((latest.generation || 0) !== before.generation) return null;
  const out = replace ? copy(after) : copy(latest);
  if (!replace) {
    for (const field of ['rec','wrong','results','drafts','exDraft']) {
      for (const id of changedKeys(before[field], after[field])) {
        // Never overwrite another tab's answer, even if its grade matches ours.
        if (!same(latest[field]?.[id], before[field][id]) &&
            !same(latest[field]?.[id], after[field][id])) return null;
        if (after[field][id] === undefined) delete out[field][id];
        else out[field][id] = after[field][id];
      }
    }
    const marked = new Set(out.marks);
    for (const id of before.marks) if (!after.marks.includes(id)) marked.delete(id);
    for (const id of after.marks) if (!before.marks.includes(id)) marked.add(id);
    out.marks = [...marked];
    if (before.dark !== after.dark) out.dark = after.dark;
    if (before.plan.target !== after.plan.target) out.plan.target = after.plan.target;
    if (after.plan.day === localDay()) {
      out.plan.first = uniq([...(out.plan.day === after.plan.day ? out.plan.first : []), ...after.plan.first]);
      out.plan.day = after.plan.day;
    }
    if (studyFields.some(k => !same(before[k], after[k]))) Object.assign(out, select(after, studyFields));
    // Only a rating changes rec. Add one event to the newest running totals.
    const [id] = changedKeys(before.rec, after.rec);
    if (id !== undefined) {
      const m = out.mmAdapt, hit = +(after.rec[id].g >= 3);
      m.recent = [...m.recent, hit].slice(-12);
      if (before.rec[id]) {
        const point = after.mmAdapt.points.at(-1);
        m.points = [...m.points, point].slice(-360);
        m.gain = clamp(m.gain * Math.exp(0.08 * (hit - point.rPred)), 0.75, 1.35);
      }
    }
  }
  out.revision = (latest.revision || 0) + 1;
  out.generation = before.generation + Number(replace);
  out.stamp = Date.now();
  // Never display another tab's exercise or keyword search on a fresh visit.
  for (const key of routeFields) delete out[key];
  return out;
}
function updateShared(data) {
  if (!data || data.revision <= revision || pendingWrites || blocked) return;
  if (data.generation !== generation) return conflict();
  // Keep the in-progress batch and cursor local. Do not discard typed text.
  const editing = document.activeElement?.matches('textarea,input,select');
  if (editing || $('modal').open) return;
  const old = collectFullSnapshot(), wasOpen = reveal;
  if (view === 5 && exId >= 0 &&
      (!same(results[exId], data.results[exId]) || exDraft[exId] !== data.exDraft[exId])) {
    if (showing || exDraft[exId]) return conflict();
  }
  const sameCard = phase === 'quiz' && !same(old.rec[current()],data.rec[current()]);
  if (sameCard && view === 0 && $('response')) return conflict();
  applyFullSnapshot({...data, ...select(old, [...studyFields, ...routeFields])});
  reveal = wasOpen && phase === 'quiz';
  revision = data.revision;
  persisted = data;
  baseline = copy(collectFullSnapshot());
  if ([0, 4].includes(view)) {
    sidebar();
    theme();
    if (view === 0 && !same(old.batch,batch)) render();
  } else render();
}
function conflict() {
  if (blocked) return;
  blocked = true;
  localOK = false;
  if ($('modal').open) $('modal').close();
  modal('另一个页面更新了进度',
    '<p>为避免覆盖记录，此页已暂停写入。可先导出本页内容，再重新载入最新进度。</p>' +
    '<button class="btn" onclick="download()">导出本页 JSON</button>' +
    '<button class="btn on" onclick="location.reload()">重新载入</button>');
  $('modal').onclose = () => {
    if (blocked) $('modal').showModal();
  };
}
function save(replace = false) {
  if (!ready || blocked) return;
  const before = baseline, after = copy(collectFullSnapshot());
  baseline = after;
  pendingWrites++;
  saveRoute();
  let record, previous;
  function merge(latest) {
    previous = latest || persisted;
    record = mergeChanges(before, after, previous, replace);
  }
  function finish(inDatabase) {
    pendingWrites--;
    if (!record) return conflict();
    let mirrored = false;
    try {
      if (replace) localStorage.setItem(BACKUP, JSON.stringify(previous));
      if ((readJSON(ARCHIVE)?.revision || 0) <= record.revision)
        localStorage.setItem(ARCHIVE, JSON.stringify(record));
      mirrored = true;
    } catch {}
    persisted = record;
    revision = record.revision;
    generation = record.generation;
    stamp = record.stamp;
    localOK = inDatabase || mirrored;
    if (replace) {
      baseline.generation = generation;
      saveRoute();
      toast('已恢复存档，原进度可从存档面板找回');
    }
    if (!localOK) toast('自动保存失败，请导出进度备份');
    if (!pendingWrites && !blocked) {
      // A concurrent tab may have committed between our read and write.
      // Show the merged totals without replacing this tab's draft or local route.
      const live = collectFullSnapshot();
      if (!replace && !same(select(live, ['rec','marks','results','wrong','plan','mmAdapt']),
                            select(record, ['rec','marks','results','wrong','plan','mmAdapt']))) {
        const wasOpen = reveal, oldBatch = [...batch];
        applyFullSnapshot({...record, ...select(live, [...studyFields, ...routeFields])});
        reveal = wasOpen && phase === 'quiz' && same(batch,oldBatch);
        baseline = copy(collectFullSnapshot());
        if (view === 7 || view === 6 || view === 3 || (view === 0 && !same(oldBatch,batch))) render();
        else sidebar();
      }
      for (const id of ['draftState', 'saveStatus']) {
        const label = $(id);
        if (label?.textContent === '正在保存草稿…') label.textContent = localOK ? '草稿已保存' : '请导出备份';
      }
    }
  }
  function fallback() {
    merge(newer(readJSON(ARCHIVE), persisted));
    finish(false);
  }
  if (!db) { queueMicrotask(fallback); return; }
  // The check, merge and write share one IndexedDB transaction across all tabs.
  try {
    const tx = db.transaction('store','readwrite');
    const store = tx.objectStore('store');
    const request = store.get(ARCHIVE);
    request.onsuccess = () => {
      if (blocked) return;
      merge(newer(request.result, persisted));
      if (!record) return;
      if (replace) store.put(previous, BACKUP);
      store.put(record, ARCHIVE);
    };
    tx.oncomplete = () => finish(true);
    tx.onabort = fallback;
  } catch { fallback(); }
}
window.addEventListener('storage', e => {
  if (ready && e.key === ARCHIVE) updateShared(readJSON(ARCHIVE));
});
window.addEventListener('focus', () => {
  if (ready) updateShared(readJSON(ARCHIVE));
});
const bounded = (v, min, max, fallback) => (Number.isInteger(v) && v >= min && v <= max ? v : fallback);
const textVal = (s, n = 5000) => (typeof s === 'string' ? s.slice(0, n) : '');
const records = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
function applyFullSnapshot(x) {
  if (![1, 2].includes(x?.version) || x.course !== 'DS408' || !records(x.rec)) throw Error('格式不符');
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
      first: a.first === 0 || a.first === 1 ? a.first : undefined,
      dueTests: bounded(a.dueTests, 0, 1e6, 0),
      dueHits: bounded(a.dueHits, 0, bounded(a.dueTests, 0, 1e6, 0), 0),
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
  for (const { id: i } of questions) {
    const val = textVal(x.exDraft?.[i], 12000);
    if (val) es[i] = val;
    let r = x.results?.[i];
    if (!records(r) || !r.tries) continue;
    rs[i] = {
      firstOK: typeof r.firstOK === 'boolean' ? r.firstOK : undefined,
      firstManual: r.firstManual === true,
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
  skipped = uniq(x.skipped);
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
  exId = validQuestion(x.exId) ? x.exId : -1;
  exList = Array.isArray(x.exList) ? [...new Set(x.exList.filter(validQuestion))] : [];
  if (!exList.includes(exId)) exId = -1;
  focusId = valid(x.focusId) ? x.focusId : -1;
  axis = x.axis === 1 ? 1 : 7;
  boost = bounded(x.boost, 0, 3, 1);
  wave = x.wave !== false;
  shift = bounded(x.shift, 0, 100, 100);
}
function init() {
  function boot(...archives) {
    if (ready) return;
    const session = readJSON(ROUTE,true);
    let loaded = false;
    const ordered = archives.filter(a => a && typeof a === 'object')
      .sort((a,b) => (b.revision || 0) - (a.revision || 0) || (b.stamp || 0) - (a.stamp || 0));
    for (const x of ordered) {
      try {
        const sameVersion = session?.generation === (x.generation || 0);
        applyFullSnapshot({ ...x, view: x.view ?? 7, ...(sameVersion ? select(session, routeFields) : {}) });
        revision = x.revision || 0;
        generation = x.generation || 0;
        loaded = true;
        break;
      } catch {}
    }
    if (!loaded) {
      start();
      view = 7;
      if (session?.generation === 0) applyFullSnapshot({...collectFullSnapshot(),...select(session,routeFields)});
    }
    ready = true;
    persisted = baseline = copy(collectFullSnapshot());
    render();
  }
  const fallback = () => boot(readJSON(ARCHIVE), readJSON(KEY));
  try {
    const req = indexedDB.open(KEY,1);
    req.onupgradeneeded = () => req.result.createObjectStore('store');
    req.onerror = req.onblocked = fallback;
    req.onsuccess = () => {
      db = req.result;
      db.onversionchange = () => { db.close(); db = null; };
      const tx = db.transaction('store');
      const store = tx.objectStore('store');
      const current = store.get(ARCHIVE), legacy = store.get(KEY);
      tx.oncomplete = () => boot(current.result,readJSON(ARCHIVE),legacy.result,readJSON(KEY));
      tx.onabort = fallback;
    };
  } catch { fallback(); }
}
function undoImport() {
  const restorePrevious = data => {
    if (data) restore(JSON.stringify(data));
    else $('message').textContent = '尚未导入存档，没有可恢复的历史版本。';
  };
  if (!db) return restorePrevious(readJSON(BACKUP));
  const req = db.transaction('store').objectStore('store').get(BACKUP);
  req.onsuccess = () => restorePrevious(newer(req.result, readJSON(BACKUP)));
  req.onerror = () => restorePrevious(readJSON(BACKUP));
}
function restore(s) {
  try {
    if (pendingWrites) return toast('正在保存进度，请稍候再试');
    const data = decode(s);
    if (data?.course !== 'DS408' || ![1, 2].includes(data.version) || !records(data.rec)) throw Error();
    if (!confirm('将用存档替换当前进度、草稿和错题。确定继续？')) return;
    applyFullSnapshot(data);
    $('modal').close();
    gotoView(view);
    save(true);
  } catch {
    $('message').textContent = '无法读取，请选择本系统导出的 JSON 或 BM2- 恢复码。';
  }
}
function backup() {
  modal(
    '进度与存档',
    `<p>已练 ${reviewed().length} 张卡，收藏 ${marks.length} 张，专项已做 ${Object.keys(results).length} 题。<button class="mutebtn" onclick="$('modal').close();gotoView(3)">查看曲线</button></p><p>记录仅在本浏览器保存。换文件、换设备或清缓存前请先导出。旧版 JSON 和 BM2- 恢复码可直接导入，导入会替换当前数据。</p><button class="btn" onclick="download()">导出 JSON</button><button class="btn" onclick="$('file').click()">导入 JSON</button><button class="btn" onclick="undoImport()">恢复导入前进度</button><input hidden type="file" id="file" accept=".json" onchange="if(this.files[0])this.files[0].text().then(restore);this.value=''"><hr><textarea id="code" rows="3" placeholder="在此粘贴 BM2- 恢复码"></textarea><button class="btn" onclick="copyCode()">复制恢复码</button><button class="btn" onclick="restore($('code').value)">从恢复码导入</button><p id="message" role="status"></p>`,
  );
}
function help() {
  modal(
    '使用说明',
    `<p><b>总览</b>　点日历设置第一轮学习的目标日期。计划会按剩余天数分配新卡，已到期卡另行复习。新学卡片在第一次评分后计数。</p><p><b>学习台</b>　每组至多 3 张。新卡先背再乱序默写，老卡直接默写。按空格确认、Ctrl + Enter 核对、数字 1–4 自评。切换章节会重新组卡，未评分草稿可在考点库中找回。</p>
<p><b>待回顾</b>　包括上次选忘了或模糊的薄弱卡，以及已到复习时间的卡，两者可能重叠。常规学习优先复习到期卡。稳定度达到 7 天、最近答对且未到期视为已掌握。</p>
<p><b>考点库</b>　按章节、关键词、状态或收藏筛选，再练当前结果。代码填空允许部分等价写法，未识别时对照答案自评。算法设计题按参考解自评，不执行输入代码。错题本按最近一次表现区分待订正与已订正。</p>
<p><b>存档</b>　自动保存在当前浏览器，换文件前请先导出 JSON。记忆曲线为间隔模型估计，不能预测考试成绩。</p>`,
  );
}
