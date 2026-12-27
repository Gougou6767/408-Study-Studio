'use strict';
function openExercises(ch = -1) {
  exFilter = ch;
  exType = -1;
  exId = -1;
  gotoView(5);
}
function take(i, origin = 5, list = null) {
  exId = i;
  exOrigin = origin;
  if (list) exList = list;
  gotoView(5);
  save();
}
function exerciseRows(rows, origin) {
  return rows
    .map((t) => {
      let r = results[t.id],
        state =
          r && !r.retry
            ? r.ok
              ? '已答对'
              : '待订正'
            : exDraft[t.id]
              ? '有草稿'
              : r?.retry
                ? '重练中'
                : '未作答';
      return `<button class="taskRow" onclick="take(${t.id},${origin},[${rows.map((q) => q.id)}])"><span class="ticket">${pad(t.id + 1)}</span><span class="taskName">${t.title}<small>${names[t.ch]} · ${types[t.type]}</small></span><span class="${state === '待订正' ? 'bad' : state === '已答对' ? 'good' : 'soft'}">${state}</span></button>`;
    })
    .join('');
}
function exercises() {
  if (exId >= 0) return question(questions[exId]);
  const rows = questions.filter(
      (t) => (exFilter < 0 || exFilter === t.ch) && (exType < 0 || exType === t.type),
    ),
    completed = rows.filter((t) => results[t.id]).length;
  return (
    heading('专项练习', '408 风格 · 原创 28 题') +
    `<section class="box pad"><div class="pair wrap"><div><h2>${exFilter < 0 ? '全章训练' : names[exFilter]}</h2><p class="soft">已做 ${completed} / ${rows.length} 题 · 选择、计算与填空自动核对，大题自评</p></div><button class="primary" onclick="take(${(rows.find((t) => !results[t.id] || results[t.id].retry) || rows[0]).id},5,[${rows.map((t) => t.id)}])">${completed === rows.length ? '从头查看' : completed ? '继续练习' : '开始练习'} </button></div><div class="bar track"><i style="width:${percent(completed / rows.length)}"></i></div>
 <div class="filters"><select aria-label="专项章节" onchange="exFilter=+this.value;render();save()">${options(['全部章节', ...names], exFilter)}</select><select aria-label="题型" onchange="exType=+this.value;render();save()">${options(['全部题型', ...types], exType)}</select></div>${exerciseRows(rows, 5)}</section>`
  );
}
function userAnswer(v) {
  exDraft[exId] = v;
  save();
  $('saveStatus').textContent = localOK ? '草稿已保存' : '请备份进度';
}
function choose(a) {
  userAnswer(a);
  render();
}
let showing = false;
function normalize(s) {
  return s
    .normalize('NFKC')
    .replace(/\s+/g, '')
    .replace(/→/g, '->')
    .replace(/≤/g, '<=')
    .replace(/−/g, '-')
    .replace(/;$/, '');
}
function checkEx(manual) {
  let t = questions[exId],
    s = (exDraft[exId] || '').trim(),
    r = results[exId];
  if (r && !r.retry) return;
  if (!s) return toast('请先写下你的答案或思路');
  if (t.code && manual === undefined) {
    showing = true;
    render();
    return;
  }
  const a = normalize(s),
    ok = t.code
      ? manual === true
      : t.type === 1
        ? /^\+?\d+(\.0+)?$/.test(a) && Number(a) === Number(t.key)
        : a === normalize(t.key);
  results[exId] = {
    tries: (r?.tries || 0) + 1,
    miss: (r?.miss || 0) + +!ok,
    ok,
    at: Date.now(),
    answer: s,
    retry: false,
  };
  delete exDraft[exId];
  showing = false;
  save();
  render();
}
function redo() {
  results[exId].retry = true;
  delete exDraft[exId];
  showing = false;
  save();
  gotoView(5);
}
function question(t) {
  const i = t.id,
    j = exList.indexOf(i),
    r = results[i],
    finished = r && !r.retry,
    v = finished ? r.answer : exDraft[i] || '',
    open = finished || showing;
  return (
    heading(
      types[t.type],
      names[t.ch],
      `<button class="btn" onclick="exId=-1;gotoView(${exOrigin});save()"> ${exOrigin === 6 ? '错题本' : '题目列表'}</button>`,
    ) +
    `
 <section class="box pad problem"><div class="pair"><span class="badge">专项 ${pad(i + 1)}</span><small>本组 ${j + 1} / ${exList.length}</small></div><h2>${t.title}</h2>
 <p class="stem">${esc(t.q.split('\n')[0])}</p>${t.q.includes('\n') ? `<pre>${esc(t.q.split('\n').slice(1).join('\n'))}</pre>` : ''}
 ${
   t.opts
     ? t.opts
         .map((val, k) => {
           const a = 'ABCD'[k];
           return `<button class="opt ${a === v ? 'chosen' : ''} ${finished ? (a === t.key ? 'right' : a === v ? 'incorrect' : '') : ''}" ${finished ? 'disabled' : ''} aria-pressed="${a === v}" onclick="choose('${a}')"><b>${a}</b>${esc(val)}</button>`;
         })
         .join('')
     : `<textarea id="work" rows="${t.code ? 8 : 2}" maxlength="12000" oninput="userAnswer(this.value)" aria-label="作答" ${open ? 'readonly' : ''} placeholder="${t.code ? '写下思路、伪代码和复杂度，核对后自评' : t.type === 1 ? '仅输入最终数值' : '按题意填写空白处，使用题中变量名'}">${esc(v)}</textarea>`
 }
 ${open ? `<div class="explain"><h3 class="${finished && !r.ok ? 'bad' : 'good'}">${finished ? (r.ok ? '回答正确' : '已收入错题本') : '对照参考解，自评作答'}</h3><b>${t.code ? '思路' : '参考答案'}　${esc(t.key)}</b><p>${esc(t.why)}</p>${t.code ? `<pre>${esc(t.code)}</pre><small>自评要点 · 思路正确，边界完整，能说明时间和空间代价。参考实现采用 C / C++ 风格伪代码。</small>` : ''}</div>` : ''}
 <div class="pair wrap controls"><small id="saveStatus">${finished ? '累计 ' + r.tries + ' 次 · 答错 ' + r.miss + ' 次' : showing ? '按要点评分' : v ? '已有本题草稿' : t.type === 2 ? '按标准写法核对，不执行代码' : '作答自动保存'}</small>
 <div class="row wrap">${finished ? `<button class="btn" onclick="redo()">重做</button>${j < exList.length - 1 ? `<button class="primary" onclick="take(${exList[j + 1]},${exOrigin})">下一题 </button>` : `<button class="primary" onclick="exId=-1;gotoView(${exOrigin});save()">完成本组</button>`}` : showing ? '<button class="btn" onclick="checkEx(false)">还需练习</button><button class="primary" onclick="checkEx(true)">已掌握</button>' : '<button class="primary" onclick="checkEx()">核对答案</button>'}</div></div></section>`
  );
}
let historyMode = false,
  wrongCh = -1;
function mistakes() {
  const wc = Object.keys(wrong)
      .map(Number)
      .sort((a, b) => wrong[b].at - wrong[a].at),
    we = questions.filter((t) => results[t.id]?.miss).sort((a, b) => results[b.id].at - results[a.id].at);
  const rows = wc.filter((i) => (wrongCh < 0 || cards[i].ch === wrongCh) && weak(i) !== historyMode);
  const ex = we.filter((t) => (wrongCh < 0 || t.ch === wrongCh) && results[t.id].ok === historyMode);
  const stats = names.map((name, ch) => {
    let seen = reviewed().filter((c) => c.ch === ch),
      tasks = questions.filter((t) => t.ch === ch && results[t.id]);
    const bad = seen.filter((c) => weak(c.id)).length + tasks.filter((t) => !results[t.id].ok).length;
    return { name, ch, bad, total: seen.length + tasks.length };
  });
  const pick = stats.filter((s) => s.bad).sort((a, b) => b.bad - a.bad || a.total - b.total)[0];
  return (
    heading('错题本', '按最近一次评分统计') +
    `<div class="box pad"><div class="pair wrap"><h2>薄弱点分析</h2><small>待订正数 / 已练数 · 卡片与专项合计</small></div>
 <p class="advice">${pick ? `建议先练「${pick.name}」，还有 ${pick.bad} 项待订正。` : '暂时没有待订正项。默写选「忘了」「模糊」或专项答错会自动收入这里。'}</p>
 <div class="analysis">${stats.map((s) => `<button class="pair ${wrongCh === s.ch ? 'on' : ''}" onclick="wrongCh=${s.ch};historyMode=false;render()"><span>${s.name}</span><div class="bar"><i style="width:${percent(s.bad / Math.max(s.total, 1))}"></i></div><small>${s.total ? s.bad + ' / ' + s.total : '未练'}</small></button>`).join('')}</div></div>
 <div class="filters"><select aria-label="错题章节" onchange="wrongCh=+this.value;render()">${options(['全部章节', ...names], wrongCh)}</select>${['待订正', '已订正'].map((title, i) => `<button class="btn ${historyMode === !!i ? 'on' : ''}" onclick="historyMode=${!!i};render()">${title}</button>`).join('')}</div>
 ${priorityRows(rows, ex)}
 ${
   rows.length
     ? `<section class="box pad"><div class="pair"><h3>默写 · ${rows.length} 张</h3><button class="btn on" onclick="study(${wrongCh},'weak',-1,[${rows}])">重练这些卡片</button></div>
 ${rows.map((i) => `<details class="mistake"><summary>${esc(cards[i].q)} <small>薄弱 ${wrong[i].n} 次</small></summary><p class="stem">上次错答　${esc(wrong[i].answer || '未记录文字')}</p><p>参考答案　${esc(cards[i].a)}</p></details>`).join('')}</section>`
     : ''
 }
 ${ex.length ? `<section class="box pad"><h3>专项 · ${ex.length} 题</h3><p class="small">点击查看上次作答，选择「重做」即可重新练习。</p>${exerciseRows(ex, 6)}</section>` : ''}
 ${!rows.length && !ex.length ? `<div class="box empty">当前范围暂无${historyMode ? '已订正' : '待订正'}记录</div>` : ''}`
  );
}

function priorityRows(rows, ex) {
  const items = [
    ...rows.map((i) => ({
      n: wrong[i].n,
      at: wrong[i].at,
      title: cards[i].q,
      label: '默写',
      action: `study(${cards[i].ch},'weak',${i},[${i}])`,
    })),
    ...ex.map((t) => ({
      n: results[t.id].miss,
      at: results[t.id].at,
      title: t.title,
      label: types[t.type],
      action: `take(${t.id},6,[${t.id}]);if(!results[${t.id}].retry)redo()`,
    })),
  ];
  if (historyMode || items.length === 0) return '';
  return `<section class="box pad"><h3>优先重练</h3><p class="small">按答错次数排列，次数相同时优先最近出错的题。</p>${items
    .sort((a, b) => b.n - a.n || b.at - a.at)
    .slice(0, 3)
    .map(
      (v) =>
        `<button class="taskRow priority" onclick="${v.action}"><span class="taskName">${esc(v.title)}<small>${v.label} · 累计出错 ${v.n} 次</small></span></button>`,
    )
    .join('')}</section>`;
}
