'use strict';
shift = 100;
function curve() {
  let seen = reviewed(),
    n = seen.length;
  if (!rec[focusId]) focusId = seen[0]?.id ?? -1;
  const doneReviews = seen.reduce((n, c) => n + (rec[c.id].dueTests || 0), 0);
  const hits = seen.reduce((n, c) => n + (rec[c.id].dueHits || 0), 0);
  const first = seen.map(c => rec[c.id].first).filter(x => x === 0 || x === 1);
  const answers = Object.values(results).filter(x => typeof x.firstOK === 'boolean');
  const rate = list => list.length ? percent(avg(list.map(r => Number(r.firstOK)))) : '—';
  const auto = answers.filter(x => !x.firstManual), manual = answers.filter(x => x.firstManual);
  return (
    heading('记忆曲线', '数据结构 · 模型估计') +
    `<div class="box pad"><div class="metrics">
 <div><small>已练卡片</small><strong>${n} / ${N}</strong></div>
 <div><small>首次自评记得率</small><strong>${first.length ? percent(avg(first)) : '—'}</strong><small>${first.length} 张有记录</small></div>
 <div><small>到期复测记得率</small><strong>${doneReviews ? percent(hits / doneReviews) : '—'}</strong><small>${doneReviews ? hits + ' / ' + doneReviews + ' 次' : '暂无到期复测'}</small></div></div>
 <p class="small">专项首答 · 自动核对 ${rate(auto)}（${auto.length} 题）　自评正确 ${rate(manual)}（${manual.length} 题）</p>
 <p class="small">首次评分与到期复测分开统计。提前重练不计入到期复测，旧存档缺少的记录不作推测。</p>
 <hr><div class="pair" style="margin-bottom:12px"><h3>保持率预测</h3><span class="badge">目标 ${percent(mmGetEffectiveTargetR())}</span></div>
 <div class="filters"><select aria-label="选择考点" style="max-width:100%;flex:1" onchange="focusId=+this.value;plot();saveRoute()">${n ? seen.map((c) => `<option value="${c.id}" ${focusId === c.id ? 'selected' : ''}>${num(c.id)} · ${esc(c.q)}</option>`).join('') : '<option>示例曲线 · 完成默写后显示个人数据</option>'}</select><select aria-label="时间范围" onchange="axis=+this.value;shift=100;plot();saveRoute()"><option value="7">7 天冲刺</option><option value="1" ${axis === 1 ? 'selected' : ''}>24 小时</option></select></div>
 <div class="small row wrap"><b style="color:var(--green)">━ ${n ? '个人估计' : '示例'}</b><span>┄ 艾宾浩斯参考</span><span style="color:var(--yellow)">━ 强化预览</span><span>┈ 目标保持率</span></div>
 <div class="scroll" id="plot"></div>
 <div class="row wrap small"><label><input type="checkbox" ${wave ? 'checked' : ''} onchange="wave=this.checked;plot();saveRoute()"> 显示强化曲线</label><label>模拟复习 <input type="range" onchange="saveRoute()" aria-label="模拟复习次数" min="0" max="3" value="${boost}" oninput="boost=+this.value;plot()"> <span id="boost"></span> 次</label></div>
 <div class="row" style="margin-top:14px"><b style="font-size:14px">遗忘快进</b><input aria-label="遗忘快进" style="flex:1" type="range" onchange="saveRoute()" min="0" max="100" value="${shift}" oninput="shift=+this.value;plot()"></div><p id="forecast" class="soft"></p>
 <p class="small" style="margin-top:12px">模拟在所选时间段内等间隔复习本卡，每次假定稳定度乘 1.8，预览不会修改进度。横轴为对数刻度。参考线用简化的遗忘函数示意。圆点为已练卡片的预计复习时间，可点击切换。底部和顶部的红绿点为本卡历次复习的忘记与记得记录，按间隔定位。</p></div>
 <section class="box pad"><h3>未来 24 小时 · 预计跌破目标的卡片</h3><div class="bars">${Array.from(
   { length: 6 },
   (_, i) =>
     `<div><b>${
       seen.filter((c) => {
         let r = rec[c.id],
           t = 24 * ((r.s * (mmGetEffectiveTargetR() ** -2 - 1) * 81) / 19 - elapsed(r));
         return t > 4 * i && t <= 4 * i + 4;
       }).length
     }</b><small>${i * 4}–${i * 4 + 4}h</small></div>`,
 ).join('')}</div><p class="small">假设期间不复习，已低于目标的卡片不重复计入。</p></section>
 <section class="box pad"><h3>各章预计保持率</h3>${names
   .map((s, i) => {
     let a = seen.filter((c) => c.ch === i),
       val = percent(avg(a.map((c) => R(elapsed(rec[c.id]), rec[c.id].s))));
     return `<div class="pair" style="margin:11px 0;font-size:14px"><span style="width:110px">${s}</span><div style="flex:1" class="bar"><i style="width:${val}"></i></div><small>${a.length} 张 · ${a.length ? val : '—'}</small></div>`;
   })
   .join(
     '',
   )}<p class="small">各章数值是已练卡片的模型估计。仅作复习参考，不能预测考试成绩。</p></section>`
  );
}
function plot() {
  let r = rec[focusId] || { s: 0.7, last: Date.now() },
    t = elapsed(r),
    X = (x) => 56 + (576 * Math.log1p(24 * x)) / Math.log1p(24 * axis),
    Y = (y) => 224 - 194 * y,
    dt = (axis * shift) / 100,
    seen = reviewed(),
    target = mmGetEffectiveTargetR();
  let path = (f) =>
    Array.from({ length: 501 }, (_, i) => {
      let x = axis * (i / 500) ** 3;
      return (i ? 'L' : 'M') + X(x).toFixed(2) + ' ' + Y(f(x)).toFixed(2);
    }).join(' ');
  let used = [],
    dots = seen
      .filter((c) => rec[c.id].due < Date.now() + axis * day)
      .sort((a, b) => rec[a.id].due - rec[b.id].due)
      .map((c) => {
        let rr = rec[c.id],
          when = Math.max(0, (rr.due - Date.now()) / day),
          xx = X(when),
          yy = Y(R(when + elapsed(rr), rr.s)),
          a = xx,
          b = yy;
        for (
          let k = 0;
          k < 5000 && used.some(([x, y]) => Math.hypot(a - x, b - y) < (innerWidth <= 700 ? 17 : 13));
          k++
        ) {
          a = clamp(xx + 7 * Math.sqrt(k) * Math.cos(k * 2.4), 44, 644);
          b = clamp(yy + 7 * Math.sqrt(k) * Math.sin(k * 2.4), 30, 224);
        }
        used.push([a, b]);
        return `<circle cx="${a}" cy="${b}" r="${innerWidth <= 700 ? 8 : 5.6}" fill="var(--green)" opacity="${focusId === c.id ? 1 : 0.42}" onclick="focusId=${c.id};render()"><title>${esc(c.q)}</title></circle>`;
      })
      .join('');
  let lines =
    [0, 0.25, 0.5, 0.75, 1]
      .map(
        (y) =>
          `<path d="M56 ${Y(y)}h576" stroke="var(--line)"/><text x="51" text-anchor="end" y="${Y(y) + 4}">${percent(y)}</text>`,
      )
      .join('') +
    (axis === 7 ? [0, 1, 4, 12, 24, 72, 168] : [0, 1, 3, 6, 12, 24])
      .map(
        (h) =>
          `<text x="${X(h / 24)}" y="246" text-anchor="middle">${h ? (h >= 24 ? h / 24 + '天' : h + 'h') : '现在'}</text>`,
      )
      .join('');
  let f = (x) => R(t + x, r.s),
    sim = (x) => {
      let k = Math.min(boost, Math.floor((x * (boost + 1)) / axis));
      return k ? R(x - (k * axis) / (boost + 1), r.s * 1.8 ** k) : f(x);
    };
  $('plot').innerHTML =
    `<svg class="chart" viewBox="0 0 672 262" fill="var(--soft)" font-size="${innerWidth <= 700 ? 19 : 13}">${lines}<g fill="none"><path stroke="var(--mute)" stroke-dasharray="3 5" d="M56 ${Y(target)}h576"/><path stroke="var(--mute)" stroke-width="2" stroke-dasharray="7 4" d="${path((x) => 0.56 / (Math.log10(1 + x * 1440) ** 1.25 + 0.56))}"/><path stroke="var(--green)" stroke-width="3" d="${path(f)}"/>${wave && boost ? `<path stroke="var(--yellow)" stroke-width="2" d="${path(sim)}"/>` : ''}<path stroke="var(--red)" d="M${X(dt)} 20V230"/></g>${dots}${mmAdapt.points
      .filter((p) => p.id === focusId && p.tDays <= axis)
      .map(
        (p) =>
          `<circle cx="${X(p.tDays)}" cy="${Y(p.actual)}" r="4" fill="${p.actual ? colors[3] : colors[0]}"/>`,
      )
      .join('')}</svg>`;

  const base = f(dt),
    enhanced = sim(dt),
    low = seen.filter((c) => R(elapsed(rec[c.id]) + dt, rec[c.id].s) < target).length;
  const simulated = low + (rec[focusId] ? Number(enhanced < target) - Number(base < target) : 0);
  $('boost').textContent = boost;
  $('forecast').innerHTML =
    `<b>${(24 * dt).toFixed(1)} 小时后 · ${seen.length ? '本卡' : '示例'}</b><div class="forecastPair"><span>不复习 <strong>${percent(base)}</strong></span><span>模拟 ${boost} 次 <strong>${percent(enhanced)}</strong></span></div>${seen.length ? `低于目标的已练卡片：不复习 ${low} 张，仅强化本卡 ${simulated} 张。` : '完成卡片自评后可查看个人预测。'}`;
}
