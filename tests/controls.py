"""Replay the multitouch and overlapping drop areas found in the v0.8.4 review."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/'
out=Path('artifacts/controls')
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for w,h in [(400,844),(844,390),(320,568),(568,320),(720,540),(1400,900)]:
        page=browser.new_page(viewport=dict(width=w,height=h),has_touch=True,is_mobile=w<1000,reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
        page.goto(url)
        page.evaluate('document.fonts.ready')
        page.tap('#playCafe')
        c=page.context.new_cdp_session(page)
        def at(selector,x=.5,y=.5):
            a=page.locator(selector).first.bounding_box()
            return dict(x=a['x']+x*a['width'],y=a['y']+y*a['height'])
        def touch(kind,*pts):
            c.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[dict(id=i+1,**pt) for i,pt in enumerate(pts)]))
        def shot(name):
            page.screenshot(path=out/f'{w}-{name}.png')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert not errors,errors
        def setup(taps):
            # Only set up the starting recipe. Every action under test uses touch input.
            page.evaluate('n=>{openCafe();for(let i=0;i<n;i++)kitchen.tap();handleEvents()}',taps)
        def move(a,b):
            touch('Start',a);touch('Move',b);touch('End')
        page.evaluate('kitchen.game.score=22440;renderCafe()')
        for score in [22440,156789]:
            page.evaluate('s=>{kitchen.game.score=s;renderCafe()}',score)
            assert page.evaluate("""()=>{
              const range=document.createRange();
              range.selectNodeContents(cash);
              return range.getBoundingClientRect().right<audio.getBoundingClientRect().left-2
            }"""),(w,score)
        shot('score')
        if w in [720,1400]:
            page.locator('.bowl').first.focus()
            page.keyboard.press('Space')
            assert not page.evaluate('kitchen.game.pot.loaded')
            page.close()
            continue
        setup(13)
        page.tap('#prep');page.tap('#prep')
        page.tap('#board')
        assert page.evaluate('kitchen.game.board.progress===.25 && kitchen.game.board.portions.length===1 && kitchen.game.fire.hot')
        shot('roll')
        setup(13)
        page.tap('#prep')
        for _ in range(4):page.tap('#prep')
        assert '속 추가' in page.inner_text('#prep')
        shot('add')
        page.tap('#prep')
        assert page.evaluate('kitchen.game.board.portions.length===2 && kitchen.game.needsSpread')
        shot('spread')
        setup(5)
        page.tap('#prep')
        for station in ['#bench','#melt']:
            move(at(station),at('#spread'))
            assert page.evaluate('!kitchen.game.board.shell && !kitchen.game.board.portions.length')
            assert not page.is_visible('#board.receiving')
        assert page.evaluate('kitchen.game.fire.hot && kitchen.game.pot.ready')
        setup(18)
        page.tap('#prep');move(at('#bench'),at('#mat'))
        assert page.is_visible('#spread.wanted')
        page.tap('.bowl[data-slot="1"]')
        page.wait_for_timeout(120)
        assert '손님' in page.inner_text('#guide') and not page.is_visible('#spread.wanted')
        shot('serve')
        page.tap('#pot')
        guest=at('.guest[data-slot="1"]')
        a=at('#melt',.65);z=at('#melt',.5,.22)
        touch('Start',a);touch('Move',z);touch('Start',z,guest);touch('End')
        assert page.evaluate('kitchen.game.sales===1 && kitchen.game.pot.progress>0 && kitchen.game.needsSpread')
        shot('sold')
        # Release the delivery finger, then keep stirring with the same first finger.
        setup(18)
        page.tap('#pot')
        plate=at('.pan[data-slot="0"]')
        bowl=at('.bowl[data-slot="1"]')
        touch('Start',a,plate)
        touch('Move',a,bowl)
        touch('Move',a,guest)
        c.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[dict(id=2,**guest)]))
        assert page.evaluate('kitchen.game.sales===1 && gestures.has(pot)')
        touch('Move',z);touch('End')
        assert page.evaluate('kitchen.game.pot.progress>0 && gestures.size===0 && !dragging')
        print(w,'OK: simultaneous tap + swipe, independent release, board, jar, guide, HUD',flush=True)
        page.close()
    browser.close()
