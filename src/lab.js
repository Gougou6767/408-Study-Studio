'use strict';
const demos = ['二叉树遍历', '图的遍历', '排序', '查找'],
  algos = [
    ['先序', '中序', '后序', '层序', '非递归中序'],
    ['广度优先 BFS', '深度优先 DFS'],
    ['冒泡排序', '直接插入', '简单选择'],
    ['折半查找', '顺序查找', 'KMP 串匹配'],
  ];
let kind = 0,
  algo = 0,
  frames = [],
  pos = 0,
  playTimer = null,
  speed = 1050,
  sourceA = [46, 25, 73, 18, 56, 39, 62, 31],
  targetA = 56,
  root = 0;
const edges = [
  [0, 1],
  [0, 2],
  [1, 3],
  [1, 4],
  [2, 5],
  [2, 6],
];
const coord = [
  [
    [310, 37],
    [171, 118],
    [449, 118],
    [80, 203],
    [242, 203],
    [378, 203],
    [540, 203],
  ],
  [
    [64, 120],
    [201, 43],
    [201, 196],
    [342, 120],
    [467, 42],
    [467, 196],
    [564, 120],
  ],
];
const graph = [
  [0, 1],
  [0, 2],
  [1, 3],
  [1, 4],
  [2, 3],
  [2, 5],
  [3, 4],
  [3, 5],
  [4, 6],
  [5, 6],
];
const letter = (i) => 'ABCDEFG'[i];
function makeFrames() {
  frames = [];
  pos = 0;
  stopPlay();
  if (isKmp()) {
    frames = kmpFrames();
    return;
  }
  let a = sourceA.slice(),
    visited = [],
    used = [],
    out = [],
    stack = [];
  function frame(note, active = [], settled = [], info = '') {
    frames.push({ note, active: [...active], settled: [...settled], info, arr: [...a], path: used.slice() });
  }
  if (kind < 2) {
    const walkEdges = kind ? graph : edges,
      adj = (u) =>
        walkEdges.flatMap(([i, j]) => (u === i ? [j] : kind && u === j ? [i] : [])).sort((x, y) => x - y);
    const links = (u, v) => used.push([u, v]);
    const emit = (u, note, queue = false) => {
      out.push(u);
      frame(
        note,
        [u],
        out,
        `${queue ? '队列' : '调用栈'}　${stack.map(letter).join('  ') || '空'}　 · 　输出　${out.map(letter).join(' → ')}`,
      );
    };
    const first = kind ? root : 0;
    frame(
      `从 ${letter(first)} 出发，${kind ? '相邻顶点按字母顺序访问。' : ['按根、左、右访问。', '按左、根、右访问。', '按左、右、根访问。', '按层从左到右访问。', '用显式栈模拟左、根、右的顺序。'][algo]}`,
      [first],
    );
    if (!kind && algo === 4) {
      let u = first;
      const trace = note => frame(note, u == null ? [] : [u], out,
        '栈底 → 栈顶　' + (stack.map(letter).join('  ') || '空') + '　·　输出　' + (out.map(letter).join(' → ') || '空'));
      while (u != null || stack.length) {
        while (u != null) {
          stack.push(u);
          const left = adj(u)[0];
          trace(letter(u) + ' 入栈。' + (left == null ? '左孩子为空，准备弹栈。' : '沿左边进入 ' + letter(left) + '。'));
          if (left != null) links(u, left);
          u = left;
        }
        u = stack.pop();
        out.push(u);
        const right = adj(u)[1];
        trace('弹出并访问 ' + letter(u) + '。' + (right == null ? '没有右孩子。' : '转向右子树 ' + letter(right) + '。'));
        if (right != null) links(u, right);
        u = right;
      }
    } else if ((kind === 1 && algo === 0) || (kind === 0 && algo === 3)) {
      stack.push(first);
      visited.push(first);
      while (stack.length) {
        let u = stack.shift(),
          more = adj(u).filter((v) => !visited.includes(v));
        for (let v of more) {
          stack.push(v);
          visited.push(v);
          links(u, v);
        }
        emit(
          u,
          `${letter(u)} 出队，${more.length ? '将 ' + more.map(letter).join('、') + ' 依次入队。' : '没有新的结点入队。'}`,
          true,
        );
      }
    } else {
      function dfs(u) {
        visited.push(u);
        stack.push(u);
        const visit = () => emit(u, `访问 ${letter(u)}，写入输出序列。`);
        if (kind || algo === 0) visit();
        if (kind) {
          for (const v of adj(u))
            if (!visited.includes(v)) {
              links(u, v);
              dfs(v);
            }
        } else {
          const [l, r] = adj(u);
          if (l != null) {
            links(u, l);
            dfs(l);
          }
          if (algo === 1) visit();
          if (r != null) {
            links(u, r);
            dfs(r);
          }
          if (algo === 2) visit();
        }
        stack.pop();
      }
      dfs(first);
    }
    frame('遍历完成，每个结点恰好输出一次。', [], out, '输出　' + out.map(letter).join(' → '));
    return;
  }
  const n = a.length,
    indices = a.map((_, i) => i),
    seq = () => a.join('  ·  ');
  function swap(i, j) {
    [a[i], a[j]] = [a[j], a[i]];
  }
  if (kind === 2) {
    frame('目标是按从小到大排序。橙色为当前操作，绿色为已排好部分。', [], [], seq());
    if (algo === 0)
      for (let end = n - 1; end > 0; end--) {
        let changed = false;
        for (let i = 0; i < end; i++) {
          const need = a[i] > a[i + 1],
            fixed = indices.slice(end + 1);
          frame(
            `第 ${n - end} 趟，比较 ${a[i]} 与 ${a[i + 1]}，${need ? '逆序，下一步交换。' : '顺序正确，保留。'}`,
            [i, i + 1],
            fixed,
            seq(),
          );
          if (need) {
            swap(i, i + 1);
            changed = true;
            frame('相邻交换，较大的元素向右移动。', [i, i + 1], fixed, seq());
          }
        }
        if (!changed) break;
      }
    if (algo === 1)
      for (let i = 1; i < n; i++) {
        let j = i,
          key = a[i];
        frame(`取 ${key}，向左寻找插入位置。`, [i], indices.slice(0, i), seq());
        while (j > 0 && a[j - 1] > key) {
          swap(j, j - 1);
          j--;
          frame(`${a[j + 1]} 大于 ${key}，向右移动一位。`, [j, j + 1], [], seq());
        }
        frame(`${key} 插入下标 ${j}，前 ${i + 1} 项已有序。`, [], indices.slice(0, i + 1), seq());
      }
    if (algo === 2)
      for (let i = 0; i < n - 1; i++) {
        let k = i;
        for (let j = i + 1; j < n; j++) {
          if (a[j] < a[k]) k = j;
          frame(`扫描到下标 ${j}，当前最小值为 ${a[k]}。`, [k, j], indices.slice(0, i), seq());
        }
        swap(i, k);
        frame(`将最小值 ${a[i]} 放在下标 ${i}。`, [i], indices.slice(0, i + 1), seq());
      }
    frame('排序完成，所有元素已按升序排列。', [], indices, seq());
    return;
  }
  a.sort((x, y) => x - y);
  let l = 0,
    r = n - 1,
    count = 0;
  frame(`查找 ${targetA}。下标从 0 开始，${algo ? '从左到右扫描。' : '使用闭区间，中点向下取整。'}`);
  while (l <= r) {
    let mid = algo ? l : Math.floor((l + r) / 2);
    count++;
    const hit = a[mid] === targetA,
      goRight = algo || a[mid] < targetA;
    frame(
      `比较 a[${mid}] = ${a[mid]} 与 ${targetA}，${hit ? '查找成功。' : algo ? '继续右移。' : goRight ? '排除中点及其左侧。' : '排除中点及其右侧。'}`,
      [mid],
      indices.filter((i) => i < l || i > r),
      `区间 [${l}, ${r}]　 · 　${algo ? 'i' : 'mid'} = ${mid}　 · 　已比较 ${count} 次`,
    );
    if (hit) return;
    if (goRight) l = mid + 1;
    else r = mid - 1;
  }
  frame(`区间为空，未找到 ${targetA}。`, [], indices, `共比较 ${count} 次`);
}
function lab() {
  if (!frames.length) makeFrames();
  return (
    heading('算法演示', '逐步推演') +
    `<section class="box pad">
 <div class="seg">${demos.map((s, i) => `<button class="${i === kind ? 'on' : ''}" onclick="kind=${i};algo=0;makeFrames();render()">${s}</button>`).join('')}</div>
 <div class="pair wrap algSel"><select aria-label="算法" onchange="algo=+this.value;makeFrames();render()">${algos[kind].map((s, i) => `<option value="${i}" ${i === algo ? 'selected' : ''}>${s}</option>`).join('')}</select>
 <small>${['时间 O(n) · 7 个结点', '邻接表 O(V+E) · 点击顶点换起点', '最坏 O(n²) · 辅助空间 O(1)', isKmp() ? 'O(n + m) · 下标从 1 起' : algo ? '最坏 O(n)' : '有序数组 · O(log n)'][kind]}</small></div>
 ${isKmp() ? kmpOptions() : kind >= 2 ? `<form class="row wrap dataRow" onsubmit="setArray();return false"><input id="values" aria-label="数组" value="${sourceA.join(', ')}">${kind === 3 ? `<label>找 <input type="number" aria-label="目标值" id="target" value="${targetA}" min="0" max="99" required></label>` : ''}<button class="btn">应用</button></form>` : ''}
 <div class="board" id="board"></div>
 <div class="pair barStep"><input type="range" id="seek" aria-label="演示步骤" min="0" max="${frames.length - 1}" value="${pos}" oninput="jump(+this.value)"><small id="stepNo"></small></div>
 <div class="row wrap transport"><button class="btn" onclick="jump(0)">重置</button><button class="btn" id="prev" onclick="jump(pos-1)">上一步</button><button class="primary" id="play" onclick="togglePlay()">播放</button><button class="btn" id="next" onclick="jump(pos+1)">下一步</button><select aria-label="播放速度" onchange="speed=+this.value;if(playTimer){stopPlay();togglePlay()}">${[2100, 1050, 525].map((v, i) => `<option value="${v}" ${speed === v ? 'selected' : ''}>${[0.5, 1, 2][i]}×</option>`).join('')}</select></div>
 <div class="hint">${I('bulb')}<div><b>考场提醒</b>${isKmp() ? '先看 next 数组，再观察失配时 j 的变化。失配时只有退到哨兵 0 后，i 才前进。' + kmpLinks(false) : ['先序看根在最前，中序看根在左右子树之间，后序看根在最后。层序用队列。', 'BFS 首次发现时就标记，避免重复入队。DFS 遇到已访问的邻点直接跳过。', '冒泡和直接插入在相等时不交换，可以保持稳定。简单选择的远距离交换可能改变相等元素的次序。', '这里先将数组升序排列。折半查找时，已比较且不相等的中点必须从区间中移除。'][kind]}</div></div></section>`
  );
}
function setArray() {
  const values = $('values')
    .value.trim()
    .split(/[,，\s]+/);
  if (values.length < 2 || values.length > 10 || !values.every((x) => /^\d{1,2}$/.test(x)))
    return toast('请输入 2–10 个 0 至 99 的整数，以空格或逗号分隔');
  sourceA = values.map(Number);
  if (kind === 3) targetA = +$('target').value;
  makeFrames();
  render();
}
function drawLab() {
  const f = frames[pos],
    g = kind === 1;
  const ink = '#effffb',
    mint = '#75e7c6',
    gold = '#ffcc7a';
  let svg = '';
  if (isKmp()) {
    $('board').innerHTML = drawKmp(f);
  } else if (kind < 2) {
    const pt = coord[kind];
    svg = (g ? graph : edges)
      .map(
        ([u, v]) =>
          `<path d="M${pt[u]}L${pt[v]}" stroke="${f.path.some(([x, y]) => (u === x && v === y) || (v === x && u === y)) ? mint : '#476a70'}" stroke-width="3"/>`,
      )
      .join('');
    svg += pt
      .map(([x, y], i) => {
        let active = f.active.includes(i),
          done = f.settled.includes(i),
          col = active ? gold : done ? mint : '#193c45';
        return `<g transform="translate(${x} ${y})" ${g ? `class="node" role="button" tabindex="0" aria-label="从 ${letter(i)} 出发" onclick="setRoot(${i})" onkeydown="if(event.key==='Enter')setRoot(${i})"` : ''}>
 ${active ? '<circle r="33" fill="#ffcc7a28"/>' : ''}<circle r="25" stroke="${active ? gold : done ? mint : '#8daeb5'}" stroke-width="2" fill="${col}"/><text y="8" fill="${active || done ? '#0b3031' : ink}">${letter(i)}</text></g>`;
      })
      .join('');
  } else {
    const step = 590 / f.arr.length,
      w = Math.min(64, step - 9);
    svg = f.arr
      .map((v, i) => {
        let x = 15 + step * (i + 0.5),
          h = kind === 2 ? 34 + (149 * v) / Math.max(1, ...f.arr) : 72,
          active = f.active.includes(i),
          dim = f.settled.includes(i),
          col = active ? gold : dim ? mint : '#c1dce2';
        return `<g transform="translate(${x} 0)" opacity="${kind === 3 && dim ? 0.25 : 1}"><rect x="${-w / 2}" y="${kind === 2 ? 197 - h : 74}" width="${w}" height="${h}" rx="8" fill="${col}"/><text y="${kind === 2 ? 188 : 119}" fill="#0d3037">${v}</text><text y="${kind === 2 ? 226 : 176}" font-size="18" fill="${ink}">${i}</text></g>`;
      })
      .join('');
  }
  if (!isKmp()) $('board').innerHTML =
    `<svg viewBox="0 0 620 243" font-size="23" font-weight="600" text-anchor="middle">${svg}</svg><div class="trace">${f.info || algos[kind][algo]}</div><div class="explainStep" aria-live="polite">${f.note}</div>`;
  $('seek').value = pos;
  $('stepNo').textContent = pos + 1 + ' / ' + frames.length;
  $('prev').disabled = pos === 0;
  $('next').disabled = pos === frames.length - 1;
  $('play').textContent = playTimer ? '暂停' : pos === frames.length - 1 ? '重播' : '播放';
}
function setRoot(i) {
  root = i;
  makeFrames();
  render();
}
function stopPlay() {
  clearInterval(playTimer);
  playTimer = null;
}
function jump(k) {
  stopPlay();
  pos = clamp(k, 0, frames.length - 1);
  drawLab();
}
function togglePlay() {
  if (playTimer) stopPlay();
  else {
    if (pos === frames.length - 1) pos = 0;
    playTimer = setInterval(() => {
      pos++;
      if (pos >= frames.length - 1 || frames[pos].retry != null) stopPlay();
      drawLab();
    }, speed);
  }
  drawLab();
}

function linkLab(i) {
  let k = {
    55: [0, 0],
    56: [0, 1],
    57: [0, 4],
    105: [3, 2],
    106: [3, 2],
    75: [1, 0],
    76: [1, 0],
    86: [3, 0],
    87: [3, 0],
    88: [3, 0],
    111: [2, 1],
    114: [2, 0],
    115: [2, 2],
  }[i];
  return k
    ? `<button class="traceLink" onclick="kind=${k[0]};algo=${k[1]};makeFrames();gotoView(4)">${I('lab')}查看${algos[k[0]][k[1]]}演示 </button>`
    : '';
}

const isKmp = () => kind === 3 && algo === 2;
const examples = [
  ['abababaca', 'ababaca', '失配后复用前缀'],
  ['ababdababc', 'ababc', '连续回退'],
];
let kmpExample = 0;
function kmpOptions() {
  return `<div class="pair wrap kmp-options">
    <select aria-label="匹配示例" onchange="kmpExample=+this.value;makeFrames();render()">
      ${examples.map(([text, pattern, label], i) =>
        `<option value="${i}" ${i===kmpExample?'selected':''}>${label} · ${pattern}</option>`).join('')}
    </select>
    <button class="btn" onclick="jump(${examples[kmpExample][1].length})">跳到串匹配</button>
  </div>`;
}
function kmpLinks(fromQuestion) {
  return fromQuestion
    ? `<button class="traceLink" onclick="kind=3;algo=2;kmpExample=${exId===30?1:0};makeFrames();gotoView(4)">${I('lab')}查看对应演示</button>`
    : `<button class="traceLink" onclick="take(kmpPractice.find(id=>!results[id]?.ok)??28,5,kmpPractice)">${I('edit')}KMP 专练 · 3 题</button>`;
}
function kmpFrames() {
  const [text, pattern] = examples[kmpExample];
  const steps = [], next = [0, 0];
  function push(note, i, j, retry = null) {
    steps.push({ note, i, j, retry, next: next.slice(1) });
  }
  push('第 1 位失配时没有可以复用的前缀，约定 next[1] = 0。', 0, 1);
  for (let j = 2; j <= pattern.length; j++) {
    let k = next[j - 1];
    while (k > 0 && pattern[k - 1] !== pattern[j - 2]) k = next[k];
    next[j] = k + 1;
    const prefix = pattern.slice(0, j - 1);
    const reason = k ? '最长相等真前后缀是 ' + prefix.slice(0, k) : '没有非空的相等真前后缀';
    push('只看 ' + prefix + '，' + reason + '。next[' + j + '] = ' + k + ' + 1 = ' + (k + 1) + '。', 0, j);
  }
  let i = 1, j = 1;
  while (i <= text.length && j <= pattern.length) {
    if (j === 0) {
      push('退到了哨兵 0。主串指针前移一位，再从模式首位开始。', i, j);
      i++;
      j++;
    } else if (text[i - 1] === pattern[j - 1]) {
      push('两个字符都是 ' + pattern[j - 1] + '。匹配成功，i 和 j 各前进一位。', i, j);
      i++;
      j++;
    } else {
      push('字符 ' + text[i - 1] + ' 与 ' + pattern[j - 1] + ' 不同。保持 i 不变，下一步 j 应退到哪里？', i, j, next[j]);
      j = next[j];
    }
  }
  push(j > pattern.length ? '匹配完成。起始位置为 ' + (i - pattern.length) + '（从 1 起）。' : '主串扫描结束，未找到完整匹配。', i, j);
  return steps;
}
function guessKmp(value) {
  jump(pos);
  const f = frames[pos];
  $('kmpMessage').textContent = value === f.retry
    ? '正确！主串指针不动，j 回到 ' + value + '。'
    : '再看 next[' + f.j + ']，这里应回到 ' + f.retry + '，不是 ' + value + '。';
}
function drawKmp(f) {
  const [text, pattern] = examples[kmpExample];
  const { i, j, retry } = f;
  const offset = i ? i - j : 0;
  const row = (label, str, start, active, filled = 0) => {
    const cells = Array.from({length:text.length}, (_,k) => {
      const idx = k - start;
      return `<span class="${idx === active-1 && active ? 'hot' : idx >= 0 && idx < filled ? 'kept' : ''}">${idx < 0 ? '' : str[idx] ?? ''}</span>`;
    });
    return '<div><b>'+label+'</b>'+cells.join('')+'</div>';
  };
  const matched = Math.max(0,j-1);
  const buttons = retry === null ? '' : '<div id="kmpMessage">' +
    [...new Set([0, 1, j-1, retry])].sort((a,b)=>a-b).map(x =>
      '<button onclick="guessKmp('+x+')">j = '+x+'</button>').join('')+'</div>';
  return `<div class="kmp" style="--cols:${text.length}">
    <section>${row('位置',Array.from(text,(_,n)=>n+1),0,i)}
      ${row('主串',text,0,i)}
      ${row('模式',pattern,offset,j,matched)}</section>
    <section>${row('下标',Array.from(pattern,(_,n)=>n+1),0,j)}
      ${row('字符',pattern,0,j,i ? 0 : matched)}
      ${row('next',retry === null ? f.next : f.next.map((v,k) => k === j-1 ? '?' : v),0,j)}</section>
    <div class="trace">${i ? '串匹配　i = '+i+'　j = '+j : '构造 next　j = '+j}</div>
    <div class="explainStep" aria-live="polite">${f.note}${buttons}</div></div>`;
}
