"""Check the single entry point, instructions, HUD, keyboard and restart at common sizes."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,json,base64
version="v"+json.loads(Path("version.json").read_text())["version"]

out=Path('artifacts/layout')
out.mkdir(parents=True,exist_ok=True)
url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for w,h in [(320,568),(400,844),(768,1024),(1400,900),(844,390),(568,320)]:
        errors=[]
        page=browser.new_page(viewport={'width':w,'height':h},is_mobile=w<500,has_touch=True,reduced_motion='reduce')
        page.set_default_timeout(3000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(url)
        page.evaluate('document.fonts.ready')
        if w==320:
            icon=page.locator('link[rel="icon"]').get_attribute('href')
            assert icon=='data:image/png;base64,'+base64.b64encode(Path('src/icon.png').read_bytes()).decode()
            touch=page.locator('link[rel="apple-touch-icon"]').evaluate('el=>el.href')
            assert page.request.get(touch).body()==Path('src/apple-touch-icon.png').read_bytes()
        def check(scene,*selectors):
            page.screenshot(path=out/f'{w}-{scene}.png')
            assert not errors,errors
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            for s in selectors:
                b=page.locator(s).bounding_box()
                assert b and b['x']>=0 and b['y']>=0 and b['x']+b['width']<=w+.5 and b['y']+b['height']<=h+.5,(w,s,b)
        check('home','#playCafe','#help','h1','#brand','#menuVersion')
        assert page.inner_text('#menuVersion')==version
        assert page.inner_text('#brand')=='by minoffia'
        assert page.title()=='쫀쿠러쉬 by minoffia · 두쫀쿠 만들기'
        assert page.locator('meta[property="og:title"]').get_attribute('content')=='쫀쿠러쉬 by minoffia'
        assert page.locator('meta[property="og:image"]').get_attribute('content').endswith('share.png?v='+version[1:])
        page.tap('#help')
        assert page.locator('#version').is_visible() and page.inner_text('#version')=='by minoffia · '+version
        check('help','#resume')
        assert page.locator('#panel').evaluate('el=>el.scrollHeight<=el.clientHeight+1'),w
        page.tap('#resume')
        page.tap('#audio')
        page.reload()
        assert page.get_attribute('#audio','aria-pressed')=='false'
        page.keyboard.press('Space')
        check('first','#guide','#stations','#cash')
        sequence=['#pot']*5+['#board']+['#prep']*5+['#board','#spread']+['#board']*4+['.pan[data-slot="0"]']
        for i,selector in enumerate(sequence):
            if w<500:page.tap(selector)
            else:page.keyboard.press('Space')
            if i==4:check('melted','#pot.melted')
            if i==5:check('dough','#mat')
            if i==11:check('filling','#mat .portion')
            if i==12:check('spread','#mat .pistachio')
            if i==16:check('roll','#board.plating')
        assert page.locator('.pan:enabled').count()==1
        check('serve','.pan:enabled .tag','#cash')
        for key in 'sw':page.keyboard.press(key)
        assert 150<=int(page.inner_text('#cash')[:-1])<=270
        page.keyboard.press('Escape')
        check('pause','#quit')
        page.keyboard.press('Escape')
        page.wait_for_selector('#panel',state='hidden')
        # Skip to closing time for layout tests. rush.py runs the full game.
        page.evaluate('kitchen.advance(60000);handleEvents()')
        check('end','#receipt','#again','#toMenu')
        page.tap('#toMenu')
        assert page.is_visible('#playCafe')
        print(w,'OK')
        page.close()
    browser.close()
