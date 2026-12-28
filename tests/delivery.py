"""Deliver from all five bowls to all seats with real mouse and touch events."""
from playwright.sync_api import sync_playwright
from itertools import combinations
import math,sys

url=next((arg for arg in sys.argv if arg.startswith('http')),'http://127.0.0.1:3000/')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for w,h in [(400,844),(1400,900)]:
        touch=w==400
        page=browser.new_page(viewport={'width':w,'height':h},is_mobile=touch,has_touch=touch,reduced_motion='reduce')
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
        page.goto(url)
        page.evaluate('document.fonts.ready')
        hit=page.tap if touch else page.click
        hit('#playCafe')
        session=page.context.new_cdp_session(page)
        def move(pts):
            if touch:
                for i,pt in enumerate(pts):
                    session.send('Input.dispatchTouchEvent',{'type':'touchMove' if i else 'touchStart','touchPoints':[pt]})
                session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            else:
                page.mouse.move(**pts[0]);page.mouse.down()
                for pt in pts[1:]:page.mouse.move(**pt,steps=3)
                page.mouse.up()
        def pos(selector):
            return page.locator(selector).evaluate_all('els=>els.map(el=>{let r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}})')
        def prepare(i,flavors):
            # Vary only the recipe and freeze the clock between simulated customers.
            page.evaluate("""([i,flavors])=>{
              openCafe();
              for(let n=0;n<11;n++)kitchen.tap();
              kitchen.game.started=false;
              Object.assign(kitchen.game.guests[i],{id:10,flavors});
              handleEvents();
            }""",[i,flavors])
        prepare(0,[0])
        cookie,=pos('.pan:enabled')
        guests=pos('.guest')
        bowls=pos('.bowl')
        failures=[]
        for i,guest in enumerate(guests):
            for f,bowl in enumerate(bowls):
                for mode in ['swipe','fromBowl','regrab']:
                    prepare(i,[f])
                    if mode=='swipe':move([cookie,bowl,guest])
                    elif mode=='fromBowl':move([bowl,guest])
                    else:
                        move([cookie,bowl])
                        move([cookie,guest])
                    if page.is_visible('.pan:enabled'):failures.append((i,f,mode,page.inner_text('#guide')))
        for a,b in combinations(range(5),2):
            prepare(1,[a,b])
            move([cookie,bowls[b],bowls[a],guests[1]])
            if page.is_visible('.pan:enabled'):failures.append((a,b,'half',page.inner_text('#guide')))
            prepare(1,[a,b])
            move([cookie,bowls[a]])
            move([cookie,bowls[b]])
            assert page.inner_text('.pan:enabled .tag')=='반반'
            move([cookie,guests[1]])
            if page.is_visible('.pan:enabled'):failures.append((a,b,'split drops',page.inner_text('#guide')))
        print(w, '65 deliveries, failures:',failures,flush=True)
        # Three continuous return strokes, two pulls and one shared circle.
        page.evaluate("openCafe()")
        def path(selector,coords):
            box=page.locator(selector).bounding_box()
            unit=min(box['width']/580,box['height']/320)
            center,=pos(selector)
            move([dict(x=center['x']+x*unit,y=center['y']+y*unit) for x,y in coords])
        path('#bench',[(-205,0)]+[(205,0),(-205,0)]*3)
        assert page.is_disabled('#prep') and page.locator('#mat .portion').count()==3
        path('#mat',[(0,0),(-190,0),(190,0)])
        assert page.is_visible('#board.sealing')
        target=page.locator('#board').bounding_box()
        point=dict(x=target['x']+target['width']/2,y=target['y']+target['height']/2)
        if touch:
            session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[point]})
        else:
            page.mouse.move(**point);page.mouse.down()
        page.wait_for_timeout(410)
        if touch:session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:page.mouse.up()
        assert page.get_attribute('#board','data-stage')=='2'
        assert page.locator('#rollBall .portion').count()==3
        path('#mat',[(100*math.cos(i*math.pi/8),100*math.sin(i*math.pi/8)) for i in range(18)])
        assert page.locator('.pan:enabled .tag').all_text_contents()==['명품']*3
        for i in range(3):
            hit(f'.pan[data-slot="{i}"]')
            hit(f'.bowl[data-slot="{i}"]')
        assert page.locator('.pan .tag').all_text_contents()==['코코아','딸기','말차']
        for i in [2,1,0]:
            if touch:hit(f'.pan[data-slot="{i}"]')
            else:page.keyboard.press('xzc'[i])
            hit(f'.guest[data-slot="{i}"]')
            assert page.locator('.pan:enabled').count()==i
            assert page.get_attribute(f'.guest[data-slot="{i}"]','data-mood')=='love'
            if i==2:path('#bench',[(-205,0),(205,0),(-205,0)])
        assert page.locator('#mat .portion').count()==1
        assert page.inner_text('#cash')=='840점'
        print(w,'three shared rolls, reverse service + fresh portion OK',flush=True)
        assert not errors,errors
        assert not failures
        page.close()
    browser.close()
