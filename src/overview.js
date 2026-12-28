'use strict';
// Count new cards once, on the local calendar day of their first rating.
function localDay(d = new Date()) {
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
}
function dateOK(s) {
  return typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && localDay(new Date(s + 'T12:00:00')) === s;
}
let plan = { target: '', day: localDay(), first: [] };
function loadPlan(data) {
  plan = {
    target: dateOK(data?.target) ? data.target : '',
    day: localDay(),
    first: data?.day === localDay() ? uniq(data.first).filter((i) => rec[i]) : [],
  };
}
function trackFirst(i) {
  if (plan.day !== localDay()) loadPlan(plan);
  if (!plan.first.includes(i)) plan.first.push(i);
}
function planStats() {
  if (plan.day !== localDay()) loadPlan(plan);
  const count = reviewed().length,
    done = plan.first.length,
    remaining = N - count;
  const days = plan.target ? 1 + Math.round((Date.parse(plan.target) - Date.parse(localDay())) / day) : 0;
  const goal = days > 0 ? Math.ceil((remaining + done) / days) : Math.min(9, remaining + done);
  return { count, done, remaining, days, goal };
}
function editPlan() {
  modal(
    '设置一轮复习目标',
    `<form onsubmit="commitPlan();return false">
 <p>选择希望学完 ${N} 张考点卡的日期。系统按剩余天数分配每天的新卡，另外安排到期复习。</p>
 <input aria-label="目标日期" id="targetDate" type="date" min="${localDay()}" max="2099-12-31" value="${plan.target}" required>
 <p class="small">未设置日期时，默认每天新学 9 张。完成首次默写自评后计入进度。</p>
 <div class="pair"><button type="button" class="btn" onclick="commitPlan(true)">使用默认计划</button><button class="primary">保存目标</button></div></form>`,
  );
}
function commitPlan(clear = false) {
  const date = $('targetDate').value;
  if (!clear && (!dateOK(date) || date < localDay())) return;
  plan.target = clear ? '' : date;
  $('modal').close();
  save();
  render();
}
function batchStarted() {
  return phase !== 'end' && batch.length > 0 &&
    (done.length > 0 || answered.length > 0 || phase === 'quiz' || activeId !== -1);
}
function continueStudio() {
  if (batchStarted()) return gotoView(0);
  if (tally(due)) return study(-1);
  if (batch.length && phase !== 'end') return gotoView(0);
  if (reviewed().length < N) return study(-1);
  earlyReview();
}
function openLab(k) {
  kind = k;
  algo = 0;
  makeFrames();
  gotoView(4);
}
function moduleArt(k) {
  const line = (x, y, a, b) => `<path d="M${x} ${y}L${a} ${b}"/>`;
  const node = (x, y, active) =>
    `<circle cx="${x}" cy="${y}" r="4" fill="${active ? 'currentColor' : 'var(--panel)'}"/>`;
  const nodes =
    k === 0
      ? [
          [30, 9],
          [13, 24],
          [47, 24],
          [6, 41],
          [22, 41],
          [47, 41],
        ]
      : [
          [8, 25],
          [25, 7],
          [49, 13],
          [50, 37],
          [23, 43],
          [29, 24],
        ];
  const links =
    k === 0
      ? [
          [0, 1],
          [0, 2],
          [1, 3],
          [1, 4],
          [2, 5],
        ]
      : [
          [0, 1],
          [1, 2],
          [2, 3],
          [3, 4],
          [4, 0],
          [4, 5],
          [0, 5],
          [2, 5],
        ];
  return `<svg viewBox="0 0 60 50" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
 ${
   k < 2
     ? links.map(([u, v]) => line(...nodes[u], ...nodes[v])).join('') +
       nodes.map(([x, y], i) => node(x, y, i === 0 || i === 5)).join('')
     : k === 2
       ? [16, 33, 23, 39, 29]
           .map(
             (h, j) =>
               `<rect x="${3 + j * 11}" y="${45 - h}" width="7" height="${h}" rx="2" fill="currentColor" opacity="${0.42 + j * 0.14}" stroke="none"/>`,
           )
           .join('')
       : '<rect x="6" y="11" width="31" height="24" rx="4"/><path d="M16 11v24m10-24v24M6 23h29"/><circle cx="39" cy="28" r="11" fill="var(--panel)" stroke-width="3"/><path d="m47 36 9 9" stroke-width="4" stroke-linecap="round"/>'
 }
 </svg>`;
}
function overview() {
  const { count, done, remaining, days, goal } = planStats();
  const expire = tally(due),
    miss = tally(weak) + Object.values(results).filter((r) => !r.ok).length;
  const label = plan.target
    ? days > 0
      ? days === 1
        ? '目标日就是今天'
        : '含今天还剩 ' + days + ' 天'
      : '目标日已过，调整日期'
    : '设置目标日期';
  const progress = goal ? Math.min(1, done / goal) : 1;
  const action = batchStarted()
    ? '继续本组'
    : expire
      ? '复习到期卡'
      : !remaining
        ? '提前复习'
        : count
          ? '继续学习'
          : '开始学习';
  return `<div class="home-grid">
 <section class="hero">
 <div class="hero-text">
 <div class="eyebrow"><span>408</span> 计算机学科专业基础</div>
 <h1>数据结构研习室</h1>
 <p>${names.length} 章 · ${N} 张考点卡 · ${questions.length} 道专项练习</p>
 <div class="go row wrap"><button class="primary" onclick="continueStudio()">${I('book')} ${action}</button><button class="extra" onclick="openExercises()">专项练习</button></div>
 </div>${bookArt()}</section>
 <section class="box plan"><div class="pair"><h2>今日计划</h2><button class="mutebtn" onclick="editPlan()">${I('calendar')}${label}</button></div>
 <div class="goalrow"><div class="dial" style="--pct:${percent(progress)}"><b>${percent(progress)}</b></div>
 <div><small>今日新学</small><div class="goalcount">${Math.min(done, goal)} <span>/ ${goal} 张${done > goal ? " · 加练 " + (done-goal) : ""}</span></div></div>
 <button class="newSet" onclick="${remaining ? (mode === 'new' && batchStarted() ? "gotoView(0)" : "study(-1,'new')") : 'library()'}">${!remaining ? '已学完' : mode === 'new' && batchStarted() ? '继续本组' : done >= goal ? '再学一组' : '学新卡'}</button>
 </div>
 <div class="home-stats">
 <button onclick="library(5)"><b>${expire}</b><small>已到期</small></button>
 <button onclick="historyMode=false;wrongCh=-1;gotoView(6)"><b>${miss}</b><small>待订正</small></button>
 <button onclick="library(-1,true)"><b>${marks.length}</b><small>收藏</small></button>
 </div></section>
 <section class="box syllabus"><div class="pair"><h2>章节进度 <small>${count} / ${N}</small></h2><button class="mutebtn" onclick="library()">全部考点</button></div>
 ${names
   .map((name, i) => {
     const seen = reviewed().filter((c) => c.ch === i).length,
       n = deck[i].length;
     return `<div class="lesson"><button class="lessonName" onclick="study(${i})"><span>${pad(i + 1)}</span>${name}</button>
 <div class="bar"><i style="width:${percent(seen / n)}"></i></div><small>${seen} / ${n}</small>
 <button class="mutebtn" aria-label="练习${name}" onclick="openExercises(${i})">${I('edit')}练习</button></div>`;
   })
   .join('')}</section>
 <section class="box labChoices"><div class="pair"><h2>算法演示</h2><small>${algos.flat().length} 种演示</small></div>
 ${demos.map((s, k) => `<button onclick="openLab(${k})" class="preview p${k}"><span>${moduleArt(k)}</span><b>${['二叉树遍历', '图的遍历', '排序算法', '查找算法'][k]}<small>${['四种遍历、显式栈', '广度优先与深度优先', '冒泡、直接插入、简单选择', '折半、顺序、KMP'][k]}</small></b>${I('lab')}</button>`).join('')}
 </section></div>
 <section class="more-labs" aria-label="其他三科的交互实验">
 <a class="box" href="labs/cache-trace.html"><small>计算机组成原理</small><b>Cache 映射推演 ${I('arrow')}</b></a>
 <a class="box" href="labs/page-frames.html"><small>操作系统</small><b>页面置换对照实验 ${I('arrow')}</b></a>
 <a class="box" href="labs/subnet-sketch.html"><small>计算机网络</small><b>IPv4 子网划分 ${I('arrow')}</b></a>
 </section>
 <footer>学习记录保存在当前浏览器，切换设备前请 <button onclick="backup()">导出存档</button>。<div class="entries">
 <a href="https://gougou6767.github.io/408-Study-Studio/" target="_blank" rel="noopener noreferrer">在线体验</a>
 <a href="https://github.com/Gougou6767/408-Study-Studio/releases/latest/download/408-Study-Studio.zip">离线下载</a>
 <a href="https://github.com/Gougou6767/408-Study-Studio#skill-安装" target="_blank" rel="noopener noreferrer">Skill 安装</a>
 </div></footer>`;
}

function bookArt() {
  const pts = [
    [200, 55],
    [128, 102],
    [275, 102],
    [88, 151],
    [166, 151],
    [239, 151],
    [317, 151],
  ];
  return `<svg class="course-art" aria-hidden="true" viewBox="0 0 400 318">
 <defs>
 <pattern id="lattice" width="50" height="26" patternUnits="userSpaceOnUse"><path d="M0 0l50 26m0-26L0 26" stroke="#a1f1d4" opacity=".16" stroke-width=".75"/></pattern>
 <linearGradient id="page"><stop stop-color="#f3fff6"/><stop offset="1" stop-color="#9ae5d0"/></linearGradient>
 <linearGradient id="rightPage"><stop stop-color="#58c9ae"/><stop offset=".28" stop-color="#b4f4e2"/><stop offset="1" stop-color="#e3fff5"/></linearGradient>
 <linearGradient id="sphere" x1="0" x2=".6" y1="0" y2="1"><stop stop-color="#fffad6"/><stop offset=".45" stop-color="#ffc671"/><stop offset="1" stop-color="#ec913b"/></linearGradient>
 <linearGradient id="jade" x1=".2" x2=".8" y1="0" y2="1"><stop stop-color="#dbfffa"/><stop offset=".5" stop-color="#69f4c6"/><stop offset="1" stop-color="#18ac90"/></linearGradient>
 <path id="openpage" d="M35 206L184 134q11-3 16 12q10-16 22-11l144 70-148 76q-12-4-18 6q-10-13-24-7Z"/>
 </defs>
 <path fill="url(#lattice)" d="M0 155L213 55 400 133V229L218 318H132L0 248Z"/>
 <use href="#openpage" fill="#003d3a" transform="translate(0 17)"/>
 <use href="#openpage" fill="#27b592" stroke="#50dab2" stroke-width="4" transform="translate(0 8)"/>
 <use href="#openpage" fill="#7fd6c0" transform="translate(0 1)"/>
 ${[0, -4, -8, -12].map((y) => `<use href="#openpage" fill="#d9fff1" stroke="#44b89a" transform="translate(0 ${y})"/>`).join('')}
 <path d="M35 190l133-65q24-9 32 7v138q-4-15-27-12Z" fill="url(#page)"/>
 <path d="M365 190l-134-65q-24-9-31 7v138q4-15 27-12Z" fill="url(#rightPage)"/>
 <path d="M112 228l54-27 14 7-54 27v25l-8-10-8 3Z" fill="#f9b969"/>
 <g stroke="#258f7e" stroke-width="2" opacity=".44">${[0, 1, 2, 3].map((i) => `<path d="M${92 + i * 21} ${193 + i * 10.5}l60-29M${234 + i * 14} ${227 - i * 7}l43-21"/>`).join('')}</g>
 <path d="M88 191v-40m78 77v-77m73 73v-73m78 40v-40" stroke="#4ceab2" stroke-width="2" stroke-dasharray="4 5"/>
 <path d="M200 55L128 102L88 151M128 102l38 49M200 55l75 47 42 49m-42-49-36 49" stroke="#acffe8" stroke-width="3" fill="none"/>
 ${pts.map(([x, y], i) => `<g transform="translate(${x},${y})"><circle r="${i ? 17 : 25}" fill="#a2ffdb" opacity=".13"/><circle r="${i ? 11 : 17}" stroke="#dbfff0" stroke-width="1.3" fill="url(#${i ? 'jade' : 'sphere'})"/></g>`).join('')}
 <g fill="none" stroke="#acfadd" opacity=".75" stroke-width="1.8"><path d="M78 73h14m-7-7v14m227-30h10m-5-5v10M350 253h16m-8-8v16"/><circle cx="39" cy="133" r="3"/><circle cx="361" cy="90" r="3"/></g>
 </svg>`;
}
