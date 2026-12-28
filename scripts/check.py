"""Offline and browser regression checks. Set CHROME_BIN to use installed Chrome."""
import os
import subprocess
import sys
import tempfile
from pathlib import Path
from zipfile import ZipFile

from playwright.sync_api import sync_playwright

from package import ROOT, ZIP, HTML, SKILL, SKILL_FILES, SKILL_ZIP, LABS, build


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


def lab_checks(browser, offline):
    context = browser.new_context(offline=True)
    page = start(context, offline.as_uri())
    tasks = [
        ('#detail', '0x0040', '#local', '#stats', '75.0%'),
        ('#analysis', '9 → 10', '#recent', '#frames', '淘汰页 0'),
        ('#stats', '192.0.2.191', '#pair', '#detail', '点对点'),
    ]
    assert page.locator('.more-labs a').count() == len(tasks)
    for index, (first, expected, button, second, result) in enumerate(tasks):
        page.locator('.more-labs a').nth(index).click()
        assert expected in page.inner_text(first)
        page.click(button)
        assert result in page.inner_text(second)
        for width in (320, 390, 768, 1280):
            page.set_viewport_size({'width': width, 'height': 850})
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (index, width)
        page.fill('#input', 'bad input')
        page.click('form .primary')
        assert page.inner_text('[role=alert]')
        page.click('#review')
        page.wait_for_selector('#training')
        keys = [(1, 3, 2), (2, 0, 1), (1, 3, 0)][index]
        for n, key in enumerate(keys):
            page.locator('#answers button').nth(key).click()
            assert '答对了' in page.inner_text('#explanation')
            page.click('#replay')
            page.wait_for_selector('#simulation')
            assert not page.inner_text('[role=alert]')
            page.click('#review')
            page.wait_for_selector('#training')
            if n < len(keys) - 1:
                page.click('#forwardQuestion')
        assert '答对 3 题' in page.inner_text('#score')
        page.click('#again')
        page.locator('#answers button').first.click()
        assert '再看这一步' in page.inner_text('#explanation')
        page.goto(offline.as_uri())
        settled(page)
    context.close()
    print('PASS: all three offline labs, input validation and 4 screen sizes')


def skill_example(browser, folder):
    with ZipFile(SKILL_ZIP) as archive:
        wanted = {f'{SKILL.name}/{name}' for name in (*SKILL_FILES, 'LICENSE')}
        assert set(archive.namelist()) == wanted
        archive.extractall(folder)
    skill = folder / SKILL.name
    for name in SKILL_FILES:
        assert (skill / name).read_bytes() == (SKILL / name).read_bytes()
    output = folder / 'example.html'
    command = [sys.executable, skill / 'scripts/build.py', skill / 'examples/search.json', output]
    subprocess.run(command, check=True)
    original = output.read_bytes()
    assert subprocess.run(command, capture_output=True).returncode != 0
    assert output.read_bytes() == original
    context = browser.new_context(offline=True)
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(output.as_uri())
    page.locator('input').first.check()
    page.click('#check')
    assert '待订正 1' in page.inner_text('#stats')
    page.click('#scope')
    page.click('#retry')
    page.locator('input').nth(1).check()
    page.click('#check')
    page.reload()
    assert '已掌握 1 / 2' in page.inner_text('#stats')
    page.click('#next')
    page.fill('textarea', '4、6')
    page.click('#check')
    page.click('#ok')
    assert '已掌握 2 / 2' in page.inner_text('#stats')
    context.close()
    print('PASS: packaged Skill, overwrite protection, retry, reload and self-grading')


errors = []
with tempfile.TemporaryDirectory() as folder, sync_playwright() as playwright:
    offline = Path(folder) / HTML
    with ZipFile(ZIP) as archive:
        assert archive.namelist() == [HTML, 'LICENSE', *LABS.values()]
        assert archive.read('LICENSE') == (ROOT / 'LICENSE').read_bytes()
        for name in LABS.values():
            assert archive.read(name) == (ROOT / name).read_bytes()
        archive.extractall(folder)
    assert offline.read_text(encoding='utf-8') == build(), 'Rebuild the offline package'
    source = (ROOT/'index.html').as_uri()
    browser = playwright.chromium.launch(executable_path=os.environ.get("CHROME_BIN"))
    for test,url in [(basics,source),(archives,offline.as_uri()),(entire_course,offline.as_uri())]:
        context = browser.new_context(offline=True)
        test(start(context,url))
        context.close()
    tabs(browser.new_context(offline=True),source)
    lab_checks(browser, offline)
    skill_example(browser, Path(folder))
    browser.close()
assert not errors, errors[:5]
print('PASS: no browser errors')
