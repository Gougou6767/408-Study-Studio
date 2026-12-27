"""Offline and browser regression checks. Set CHROME_BIN to use installed Chrome."""
import os
import tempfile
from pathlib import Path
from zipfile import ZipFile

from playwright.sync_api import sync_playwright

from package import ROOT, ZIP, HTML, build


def settled(page):
    page.wait_for_function("ready && pendingWrites === 0", timeout=20000)
    assert not page.evaluate("blocked")


def start(context, url):
    page = context.new_page()
    page.set_default_timeout(5500)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    page.goto(url)
    settled(page)
    return page


def basics(page):
    ev = page.evaluate
    assert ev("N===129 && Object.keys(cardById).length===N && "
              "Object.keys(questionById).length===questions.length")
    assert ev("questions.length===45 && algos.flat().length===13")
    assert ev("""() => {
        study(0);
        const first = [...batch];
        for(let k=0;k<3;k++){nextBatch(true);first.push(...batch)}
        return new Set(first).size === 12;
    }""")
    ev("study(0)")
    page.click(".action .primary")
    page.click(".brand")
    assert '继续本组' in page.inner_text(".go button")
    page.click(".go .primary")
    page.click(".action .primary")
    page.click(".action .primary")
    assert not page.locator(".hint").count()
    page.fill("#response", "我的 <草稿>")
    settled(page)
    page.reload()
    settled(page)
    assert page.input_value("#response") == "我的 <草稿>"
    page.click(".action .primary")
    page.click(".grades button:nth-child(3)")
    ev("gotoView(3)")
    assert '暂无到期复测' in page.inner_text(".metrics")
    ev("plan.target=localDay(new Date(Date.now()+129*day));study(-1,'new')")
    assert ev("planStats().done === 1 && batch.length === 3")
    assert ev("""() => {
        const eq = (i,s) => matchAnswer(questionById[i],s);
        return eq(22,'1 + mid') && eq(6,'(*p).next') && eq(10,'top--') &&
               !eq(10,'top- -') && !eq(1,'6 3') && eq(26,'≤') && eq(41,'1.75') &&
               eq(28,'0 1 1 2 3 4 1') && !eq(28,'0112341')
    }""")
    ev("take(22,5,[22])")
    page.fill("#work", "1 + mid")
    page.click(".controls .primary")
    assert ev("results[22].ok")
    ev("take(10,5,[10])")
    page.fill("#work", "top- -")
    page.click(".controls .primary")
    assert ev("showing && !results[10]")
    page.click(".controls .btn")
    assert ev("results[10].miss===1")
    ev("redo();userAnswer('top--');checkEx()")
    assert ev("results[10].ok && results[10].firstOK===false")
    ev("take(39,5,[39]);choose('B');checkEx();gotoView(6)")
    page.locator("button.traceLink", has_text="最小生成树").click()
    assert ev("exId===40 && !results[39].ok")
    settled(page)
    page.reload()
    settled(page)
    ev("take(39,5,[39]);redo();choose('A');checkEx()")
    settled(page)
    assert ev("results[39].ok && results[39].miss===1")
    # Changing array order must not redirect previous progress.
    assert ev("""()=>{questions.reverse();cards.reverse();take(39,5,[39]);
        let ok=document.querySelector('.problem h2').textContent.includes('最短路');
        questions.reverse();cards.reverse();return ok}""")
    for width in [320, 375, 390, 768, 1024, 1366]:
        page.set_viewport_size({"width": width, "height": 840})
        ev("openLab(3);algo=2;makeFrames();render();jump(12)")
        assert ev("""()=>[0,1,2,3,4,5,6,7].every(v=>{
          gotoView(v);return document.documentElement.scrollWidth<=innerWidth &&
          $('nav').scrollWidth <= $('nav').clientWidth + 1})"""), width
    ev("gotoView(4)")
    assert ev("frames[12].retry===4 && frames[13].j===4 && frames[12].i===frames[13].i")
    page.locator("#kmpMessage button", has_text="j = 4").click()
    assert '正确' in page.inner_text("#kmpMessage")
    assert ev("""()=>{kmpExample=1;makeFrames();return frames.filter(f=>f.retry!==null)
        .map(f=>f.retry).join()==='3,1,0'}""")
    assert ev("""()=>{kind=0;algo=1;makeFrames();let out=frames.at(-1).info;
        algo=4;makeFrames();return frames.at(-1).info===out && frames.length===16}""")
    print("PASS: workflows, grading, variants, 6 viewport sizes, KMP, traversal")


def archives(page):
    ev = page.evaluate
    page.on("dialog", lambda dialog: dialog.accept())
    ev("""()=>{plan.target=localDay(new Date(Date.now()+129*day));study(-1,'new')}""")
    assert ev("batch.length===1")
    ev("learned();showAnswer();grade(3)")
    settled(page)
    assert ev("planStats().done===1")
    code = ev("encode()")
    ev("""()=>{const x={course:'DS408', version:1,rec:{42:{
        last:Date.now()-900000,due:Date.now()-10000,reps:3,s:.7,d:5,g:2}},
        marks:[42],results:{22:{tries:2,miss:1,ok:true,answer:'mid+1'}},
        drafts:{42:'saved'},mmAdapt:{gain:1.2,recent:[0,1],points:[]}};
        backup();restore(JSON.stringify(x))}""")
    settled(page)
    assert ev("rec[42].reps===3 && marks[0]===42 && results[22].tries===2 && "
              "drafts[42]==='saved' && rec[42].first===undefined && mmAdapt.gain===1.2")
    ev("study(-1);showAnswer();grade(4)")
    settled(page)
    assert ev("rec[42].dueTests===1 && rec[42].dueHits===1")
    ev("backup();undoImport()")
    page.wait_for_function("generation===2")
    assert ev("rec[0].first===1 && !rec[42]")
    ev("s=>{backup();restore(s)}", code)
    settled(page)
    assert ev("generation===3 && rec[0].reps===1")
    ev("localStorage.removeItem(ARCHIVE)")
    page.reload()
    settled(page)
    assert ev("rec[0].reps===1 && generation===3")
    print("PASS: quota, v1 JSON, v2 restore code, undo import, due recall, IndexedDB recovery")


def tabs(context, url):
    a, b = start(context,url), start(context,url)
    a.evaluate("study(0,'all',0,[0]);learned();showAnswer();grade(3)")
    settled(a)
    b.evaluate("gotoView(1);toggleTheme();take(1,5,[1]);userAnswer('63')")
    settled(b)
    a.reload()
    settled(a)
    assert a.evaluate("rec[0].reps===1 && exDraft[1]==='63'")
    a.evaluate("study(0,'all',1,[1]);learned()")
    b.evaluate("study(0,'all',2,[2]);learned()")
    a.evaluate("showAnswer();grade(1)")
    b.evaluate("showAnswer();grade(4)")
    settled(a)
    settled(b)
    c=start(context,url)
    assert c.evaluate("reviewed().length===3 && rec[1].g===1 && rec[2].g===4 && plan.first.length===3")
    # Two concurrent drafts on the same card may not silently overwrite one another.
    for p in (a,b):
        p.evaluate("study(0,'all',0,[0])")
        settled(p)
        p.focus("#response")
    a.fill("#response", "A")
    settled(a)
    b.fill("#response", "B")
    b.wait_for_function("blocked")
    c.reload()
    settled(c)
    assert c.evaluate("drafts[0]==='A'")
    print("PASS: tab switching, independent edits, conflicting drafts")


def entire_course(page):
    ev = page.evaluate
    assert ev("""()=>questions.every(t=>{
        take(t.id,5,[t.id]);userAnswer(t.key);checkEx();
        if(t.code&&showing)checkEx(true);
        return results[t.id]?.ok
    })""")
    assert ev("""()=>{study(-1);let groups=0;while(reviewed().length<N&&groups++<60){
        for(let i=0;i<3 && phase==='read';i++)learned();
        for(let i=0;i<3 && phase==='quiz';i++){showAnswer();grade(3)}
        nextBatch()
    }return groups===43 && reviewed().length===N}""")
    settled(page)
    page.reload()
    settled(page)
    assert ev("reviewed().length===N && Object.keys(results).length===questions.length")
    print("PASS: all 43 batches, 45 reference solutions and reload")


errors = []
with tempfile.TemporaryDirectory() as folder, sync_playwright() as playwright:
    offline = Path(folder) / HTML
    with ZipFile(ZIP) as archive:
        assert archive.namelist() == [HTML]
        offline.write_bytes(archive.read(HTML))
    assert offline.read_text(encoding='utf-8') == build(), 'Rebuild the offline package'
    source = (ROOT/'index.html').as_uri()
    browser = playwright.chromium.launch(executable_path=os.environ.get("CHROME_BIN"))
    for test,url in [(basics,source),(archives,offline.as_uri()),(entire_course,offline.as_uri())]:
        context = browser.new_context(offline=True)
        test(start(context,url))
        context.close()
    tabs(browser.new_context(offline=True),source)
    browser.close()
assert not errors, errors[:5]
print('PASS: no browser errors')
