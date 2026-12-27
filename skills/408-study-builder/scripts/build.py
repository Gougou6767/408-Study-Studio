"""Render a validated 408 topic set to one offline HTML page. Python 3.9+."""
import argparse
import hashlib
import json
from pathlib import Path


def checked(value, field):
    if not isinstance(value, str) or not value.strip():
        raise ValueError(f"{field} 必须是非空文本")
    return value.strip()


def validate(data):
    if not isinstance(data, dict):
        raise ValueError("JSON 顶层必须是对象")
    title = checked(data.get("title"), "title")
    items = data.get("items")
    if not isinstance(items, list) or not 1 <= len(items) <= 200:
        raise ValueError("请提供 1–200 道题")
    result = []
    for number, item in enumerate(items, 1):
        if not isinstance(item, dict):
            raise ValueError(f"第 {number} 题需要使用对象")
        q = {k: checked(item.get(k), f"第 {number} 题的 {k}")
             for k in ("topic", "question", "answer", "why")}
        if "options" in item:
            options = item["options"]
            if not isinstance(options, list) or len(options) != 4:
                raise ValueError(f"第 {number} 题应有四个选项")
            q["options"] = [checked(s, "选项") for s in options]
            if len(set(q["options"])) != 4 or q["answer"] not in list("ABCD"):
                raise ValueError(f"第 {number} 题需要四个不同选项，答案填 A、B、C 或 D")
        result.append(q)
    return {"title": title, "items": result}


PAGE = r"""<!doctype html>
<html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>408 专题自测</title>
<style>
:root{font:16px/1.7 system-ui,sans-serif;--bg:#f3f7f6;--panel:#fff;--ink:#153e38;--green:#00745f;--line:#dbe8e5}
@media(prefers-color-scheme:dark){:root{color-scheme:dark;--bg:#101a20;--panel:#182c31;--ink:#e0f3ef;--green:#77e1b8;--line:#345057}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink)}
main{width:min(740px,92%);margin:38px auto}section{padding:clamp(16px,4vw,32px);border:1px solid var(--line);border-radius:18px;background:var(--panel)}
h1{font-size:1.7rem;margin:6px 0 20px}h2{font-size:1.23rem;margin:13px 0}h1,h2,p,label{white-space:pre-wrap;overflow-wrap:anywhere}
b,small{color:var(--green)}button,textarea{font:inherit;color:inherit;border:1px solid var(--line);background:var(--panel);border-radius:10px;padding:9px 15px}
button{cursor:pointer;min-height:48px}button:disabled{opacity:.45;cursor:default}
button.go{color:white;background:#00745f;border-color:#00745f}textarea{width:100%}label{display:block;padding:10px;border:1px solid var(--line);margin:8px 0;border-radius:10px;cursor:pointer}
label:has(:checked){border-color:var(--green)}input{accent-color:var(--green);margin-right:10px}
.flex,nav{display:flex;gap:9px;align-items:center;justify-content:space-between;flex-wrap:wrap}nav{margin:18px 0}
#check{margin-top:16px}article{background:var(--bg);padding:14px;border-radius:10px;margin-top:14px}p{margin:8px 0}progress{width:100%;height:9px;accent-color:#16886b}small{font-size:.88rem}
</style>
<main>
<b>408 研习室　/　专题自测</b>
<h1 id="title"></h1>
<div class="flex"><span id="stats"></span><button id="scope"></button></div>
<progress id="progress"></progress>
<section><div class="flex"><b id="topic"></b><span id="number"></span></div>
<h2 id="prompt"></h2><div id="input"></div>
<button id="check" class="go">核对答案</button>
<article id="answer" hidden><b id="result"></b><p id="key"></p><p id="why"></p>
<div class="flex" id="rating"><button id="miss">还需练习</button><button class="go" id="ok">已掌握</button></div>
<button id="retry">重做本题</button></article>
<nav><button id="previous">上一题</button><button id="next">下一题</button></nav>
<small id="notice" role="status">进度保存在本浏览器。非选择题请对照解析自评。</small></section>
</main>
<script>
'use strict';
const KEY='408-topic-__KEY__';
const {title,items}=__DATA__;
const $=id=>document.getElementById(id);
document.title=title+' · 408 研习室';$('title').textContent=title;
let data={};
try{data=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
const rows=items.map((q,i)=>{
 const saved=data.rows?.[i];
 return {v:typeof saved?.v==='string'?saved.v:'',ok:typeof saved?.ok==='boolean'?saved.ok:null,redo:saved?.redo===true}
});
const all=items.map((_,i)=>i);
let ids=all,pos=all.includes(data.i)?data.i:0,show=false;
function save(){
 try{localStorage.setItem(KEY,JSON.stringify({i:ids[pos],rows}))}
 catch{$('notice').textContent='当前浏览器无法保存进度，请勿刷新。'}
}
function paint(){
 const i=ids[pos],q=items[i],s=rows[i],graded=s.ok!==null;
 const good=rows.filter(x=>x.ok===true).length,wrong=rows.filter(x=>x.redo).length;
 $('stats').textContent='已掌握 '+good+' / '+items.length+'　待订正 '+wrong;
 $('scope').textContent=ids===all?'只练错题':'返回全部';
 $('scope').disabled=ids===all&&!wrong;
 $('progress').max=items.length;$('progress').value=good;
 $('topic').textContent=q.topic;$('number').textContent=(pos+1)+' / '+ids.length;
 $('prompt').textContent=q.question;
 const area=$('input');area.replaceChildren();
 if(q.options){
  q.options.forEach((opt,k)=>{
   const label=document.createElement('label'),el=document.createElement('input'),key='ABCD'[k];
   el.type='radio';el.name='choice';el.checked=s.v===key;el.disabled=graded;
   el.onchange=()=>{s.v=key;save();$('check').disabled=false};
   label.append(el,key+'　'+opt);area.append(label)
  })
 }else{
  const el=document.createElement('textarea');el.rows=4;el.placeholder='写下计算过程、答案或伪代码';el.value=s.v;el.readOnly=show||graded;
  el.oninput=()=>{s.v=el.value;save();$('check').disabled=!s.v.trim()};
  area.append(el)
 }
 $('check').disabled=!s.v.trim();$('check').hidden=graded||show;$('answer').hidden=!(graded||show);
 $('result').textContent=graded?(s.ok?'已掌握':'已加入错题'):'对照解析，自评作答';
 $('key').textContent=show||graded?'参考答案　'+q.answer:'';
 $('why').textContent=show||graded?q.why:'';
 $('rating').hidden=graded;$('rating').style.display=graded?'none':'flex';$('retry').hidden=!graded;
 $('previous').disabled=pos===0;$('next').disabled=pos===ids.length-1;
 save()
}
function jump(k){pos=k;show=false;paint();window.scrollTo(0,0)}
function grade(ok){const s=rows[ids[pos]];s.ok=ok;s.redo=!ok;paint()}
$('check').onclick=()=>{const i=ids[pos];if(items[i].options)grade(rows[i].v===items[i].answer);else{show=true;paint()}};
$('miss').onclick=()=>grade(false);$('ok').onclick=()=>grade(true);
$('retry').onclick=()=>{const s=rows[ids[pos]];s.ok=null;s.v='';jump(pos)};
$('previous').onclick=()=>jump(pos-1);$('next').onclick=()=>jump(pos+1);
$('scope').onclick=()=>{ids=ids===all?all.filter(i=>rows[i].redo):all;jump(0)};
paint()
</script></html>"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    try:
        if args.output.suffix.lower() != ".html":
            raise ValueError("输出文件请使用 .html 扩展名")
        data = validate(json.loads(args.input.read_text(encoding="utf-8-sig")))
        payload = json.dumps(data, ensure_ascii=False).replace("<", r"\u003c")
        digest = hashlib.sha256(payload.encode()).hexdigest()[:20]
        result = PAGE.replace("__KEY__", digest).replace("__DATA__", payload)
        with args.output.open("x", encoding="utf-8") as stream:
            stream.write(result)
        print(f"已生成 {len(data['items'])} 题：{args.output}")
    except (OSError, ValueError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
