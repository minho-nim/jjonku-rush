"""Check the score receipt, challenge link and sharing fallbacks without sending a message."""
import struct
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/'
out = Path('artifacts/score')
out.mkdir(parents=True, exist_ok=True)
canonical = 'https://minho-nim.github.io/jjonku-rush/#score='
errors = []

def finish(page, score):
    page.evaluate("""score=>{
        Object.assign(kitchen.game,{started:true, score, sales:29, peak:24, perfectBatches:10});
        kitchen.advance(60000);
        handleEvents();
    }""", score)
    page.wait_for_selector('#shareScore:visible')
    assert page.evaluate("""()=>['again','shareScore','toMenu'].every(id=>{
        const r=document.getElementById(id).getBoundingClientRect();
        return r.x>=0 && r.y>=0 && r.right<=innerWidth && r.bottom<=innerHeight;
    })""")

def open_share(page):
    page.tap('#shareScore')
    page.wait_for_selector('#scoreCard:visible')
    page.evaluate("document.querySelector('#scoreCard').decode()")
    assert page.evaluate("""()=> {
        const panel=document.getElementById('sharePanel');
        return panel.open && panel.scrollHeight<=panel.clientHeight+1 &&
               panel.scrollWidth<=panel.clientWidth+1;
    }""")

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    def new_page(w,h):
        page=browser.new_page(viewport=dict(width=w,height=h),is_mobile=w<900,has_touch=True,reduced_motion='reduce')
        page.set_default_timeout(12000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        return page

    p=new_page(400,844)
    p.add_init_script("Object.defineProperty(navigator,'share',{value:undefined})")
    p.context.grant_permissions(['clipboard-read','clipboard-write'])
    p.goto(url)
    p.evaluate("localStorage.setItem('dujjon.singleBest','30000')")
    assert p.inner_text('#brand')=='by minoffia'
    p.tap('#playCafe')
    finish(p,17910)
    open_share(p)
    assert p.get_attribute('#scoreCard','alt').startswith('쫀쿠러쉬 by minoffia · 17,910점')
    assert p.is_hidden('#sendScore')
    p.tap('#copyScore')
    p.wait_for_selector('#shareStatus:has-text("복사했어요")')
    message=p.evaluate('navigator.clipboard.readText()')
    assert all(s in message for s in ['17,910점','29개','24콤보'])
    assert '30000' not in message and message.endswith(canonical+'17910')
    with p.expect_download() as download:
        p.tap('#saveScore')
    assert download.value.suggested_filename=='jjonku-rush-17910.png'
    download.value.save_as(out/'sample.png')
    data=(out/'sample.png').read_bytes()
    assert data[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',data[16:24])==(1080,1350)
    p.keyboard.press('Escape')
    p.wait_for_selector('#sharePanel',state='hidden')
    p.tap('#again')
    finish(p,0)
    open_share(p)
    assert '· 0점 ·' in p.get_attribute('#scoreCard','alt')
    p.tap('#copyScore')
    p.wait_for_selector('#shareStatus:has-text("복사했어요")')
    assert p.evaluate('navigator.clipboard.readText()').endswith(canonical+'0')
    p.tap('#closeShare')
    p.tap('#toMenu')
    assert p.inner_text('#startText')=='러쉬 시작'
    assert p.evaluate("read('singleBest')")=='30000'
    p.close()
    print('Clipboard, PNG and replay passed',flush=True)

    for w,h,score,label in [(320,568,18000,'친구 기록 돌파!'),(568,320,17910,'동점이에요!'),(1400,900,100,'다시 도전해요!')]:
        p=new_page(w,h)
        p.add_init_script("""Object.defineProperty(navigator,'share',{value:async data=>{
            window.sent=data;
            if(window.failure)throw new DOMException('test',window.failure);
        }});
        Object.defineProperty(navigator,'clipboard',{value:undefined})""")
        p.goto(url+'#'+message.split('#')[-1])
        assert p.inner_text('#startText')=='17,910점 도전'
        assert p.evaluate("read('singleBest')") is None
        p.tap('#playCafe')
        finish(p,score)
        assert p.inner_text('#result h2')==label
        assert p.evaluate("read('singleBest')")==str(score)
        open_share(p)
        default=p.inner_text('#shareStatus')
        p.evaluate("window.failure='AbortError'")
        p.tap('#sendScore')
        assert p.inner_text('#shareStatus')==default
        p.evaluate("window.failure='NotAllowedError'")
        p.tap('#sendScore')
        assert '복사해 주세요' in p.inner_text('#shareStatus')
        p.evaluate("window.failure=''")
        p.tap('#sendScore')
        payload=p.evaluate('window.sent')
        assert payload['title']=='쫀쿠러쉬 by minoffia'
        assert payload['url']==canonical+str(score) and f'{score:,}점' in payload['text']
        p.tap('#copyScore')
        assert p.input_value('#manualScore')==payload['text']+'\n'+payload['url']
        assert p.evaluate("()=>{const e=document.getElementById('manualScore');return e.selectionStart===0 && e.selectionEnd===e.value.length}")
        p.tap('#closeShare')
        p.tap('#toMenu')
        for value,expected in [('9999999','9,999,999점 도전'),('0','0점 도전'),('-1','러쉬 시작'),('99999999','러쉬 시작'),('1x','러쉬 시작')]:
            p.evaluate("v=>location.hash='score='+v",value)
            p.wait_for_function("s=>document.querySelector('#startText').textContent===s",arg=expected)
        p.close()
        print(w,'Challenge, mock share, cancellation and manual copy passed',flush=True)
    browser.close()
    assert not errors,errors
