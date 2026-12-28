"""Touch-only melting, roasting, manual transfers and customer feedback at phone sizes."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import math,sys

out=Path('artifacts/skin')
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    for w,h in [(320,568),(400,844),(568,320),(844,390)]:
        p=browser.new_page(viewport=dict(width=w,height=h),is_mobile=True,has_touch=True)
        p.set_default_timeout(4500)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
        p.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/')
        p.evaluate('document.fonts.ready')
        p.tap('#playCafe')
        c=p.context.new_cdp_session(p)
        def coords(selector):
            r=p.locator(selector).bounding_box()
            u=min(r['width']/580,r['height']/320)
            return lambda x,y=0:dict(x=r['x']+r['width']/2+x*u,y=r['y']+r['height']/2+y*u)
        def touch(event,*points):
            c.send('Input.dispatchTouchEvent',dict(type='touch'+event,
                touchPoints=[dict(id=i+1,**pt) for i,pt in enumerate(points)]))
        def shot(name):
            p.screenshot(path=out/f'{w}-{name}.png')
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert not errors,errors
        pan=coords('#bench')
        mat=coords('#mat')
        pot=coords('#melt')
        plate=coords('.pan[data-slot="0"]')
        def circle(at):
            touch('Start',at(104))
            for i in range(1,18):
                a=math.pi*i/8
                touch('Move',at(104*math.cos(a),104*math.sin(a)))
            touch('End')
        def move(source,target):
            touch('Start',source)
            touch('Move',target)
            touch('End')
        assert p.is_enabled('#prep') and p.is_enabled('#pot')
        assert mat(0)['y'] < min(pan(0)['y'],pot(0)['y'])
        shot('pot')
        move(pot(-180),mat(0))
        assert p.is_visible('#mallowSupply')
        move(pot(-180),pot(100))
        assert not p.is_visible('#pot.unloaded')
        pot=coords('#melt')
        move(pan(-180),mat(0))
        assert p.is_visible('#stock') and p.locator('#mat .portion').count()==0
        move(pan(-180),pan(100))
        assert p.get_attribute('#prep','data-roast')=='loaded'
        pan=coords('#bench')
        # Move both fingers in one event, then lift them together.
        touch('Start',pan(-190),pot(104))
        for i in range(1,18):
            a=math.pi*i/8
            touch('Move',pan(-190*math.cos(a)),pot(104*math.cos(a),104*math.sin(a)))
        touch('End')
        assert p.is_visible('#pot.melted')
        assert p.evaluate('kitchen.game.fire.wide && kitchen.game.fire.hot && !kitchen.game.board.shell')
        shot('both')
        # Both items can be dragged onto the board in the same gesture.
        touch('Start',pan(0),pot(0))
        touch('Move',mat(-100),mat(100))
        assert p.locator('.ingredient').count()==2
        touch('End')
        assert not p.is_visible('#board.rolling')
        circle(mat)
        assert p.evaluate('!kitchen.game.board.progress')
        spread=coords('#spread')
        move(spread(0),plate(0))
        assert p.is_enabled('#spread')
        move(spread(0),mat(0))
        assert p.locator('#mat .pistachio').count()==1
        shot('spread')
        assert p.is_visible('#board.rolling') and p.is_enabled('#pot')
        assert p.locator('#mat .portion').count()==1
        assert p.locator('.ingredient').count()==0
        # All three stations respond to separate fingers in the same frame.
        p.tap('#prep');p.tap('#pot')
        touch('Start',mat(104),pan(-195),pot(104))
        for i in range(1,18):
            a=math.pi*i/8
            touch('Move',mat(104*math.cos(a),104*math.sin(a)),
                  pan(-195*math.cos(a)),pot(104*math.cos(a),104*math.sin(a)))
        touch('End')
        assert p.is_visible('#board.plating') and p.is_visible('#pot.melted')
        assert p.evaluate('kitchen.game.fire.hot && kitchen.game.fire.wide')
        move(pan(0),mat(0))
        assert p.get_attribute('#prep','data-roast')=='resting'
        assert p.locator('#mat .portion').count()==1
        shot('next')
        move(mat(0),plate(0))
        assert p.locator('.pan .tag').all_text_contents().count('')==2
        move(pan(0),mat(0));move(pot(0),mat(0))
        p.tap('#spread')
        assert p.is_visible('#board.rolling') and p.locator('#mat .portion').count()==1
        p.tap('#pause');p.tap('#quit');p.tap('#playCafe')
        p.tap('#prep')
        move(pan(-190),mat(0))
        assert p.locator('#mat .portion').count()==1
        circle(mat)
        assert not p.is_visible('#board.plating')
        p.tap('#pot');p.tap('#spread')
        circle(pot)
        assert p.is_visible('#pot.melted')
        move(pot(0),plate(0))
        assert p.is_visible('#pot.melted')
        move(pot(0),mat(0))
        assert p.is_visible('#board.rolling')
        p.tap('#prep')
        touch('Start',pan(-195))
        touch('Move',pan(195))
        touch('Cancel')
        p.wait_for_selector('#prep[data-roast=crisp]')
        move(pan(0),mat(0))
        assert p.locator('#mat .portion').count()==2
        p.tap('#prep')
        move(pan(0),plate(0))
        p.wait_for_selector('#prep[data-roast=burnt]')
        assert p.locator('#mat .portion').count()==2
        shot('burn')
        move(pan(0),mat(0))
        assert p.is_enabled('#prep')
        assert p.locator('#mat .portion').count()==3
        assert p.locator('#mat .pistachio').count()==1
        p.tap('#spread')
        assert p.locator('#mat .pistachio').count()==3
        shot('mixed')
        circle(mat)
        assert p.is_visible('#board.plating')
        move(mat(0),pan(0))
        assert p.is_visible('#board.plating')
        assert p.locator('.pan.vacant').count()==3
        move(mat(0),plate(0))
        assert p.locator('.pan .tag').all_text_contents()==['우수','명품','탄 맛'],p.inner_text('#panRow')
        shot('tray')
        for idx in range(3):
            p.locator('.pan').nth(idx).tap()
            p.locator('.bowl').nth(idx).tap()
        p.locator('.pan').nth(1).tap()
        p.locator('.guest').nth(1).tap()
        assert p.locator('.guest').nth(1).get_attribute('data-mood')=='love'
        assert p.locator('.pan:enabled .tag').all_text_contents()==['코코아','말차']
        p.locator('.guest').first.tap()
        assert p.locator('.guest strong').first.inner_text()=='아직 눅눅해요'
        p.locator('.guest').nth(2).tap()
        assert p.locator('.guest').nth(2).locator('strong').inner_text()=='탄 맛이 나요…'
        shot('served')
        p.wait_for_timeout(1250)
        p.evaluate("""()=>{
          const g=kitchen.game;
          g.heat=4;g.box={flavors:[1,1,3],active:false,time:4000};
          g.score=156789;g.guests[0].flavors=[3,4];g.guests[0].id=123;
          renderCafe();
        }""")
        shot('busy')
        for q in ['#pause','#audio','#box','#boost','.pan','.guest','.bowl','#prep','#pot','#board','#spread']:
            r=p.locator(q).first.bounding_box()
            assert min(r['width'],r['height'])>=43.9,(w,q,r)
            assert p.locator(q).first.evaluate("""el=>{
                const b=el.getBoundingClientRect();
                return el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
            }"""),(w,q)
        p.tap('#box')
        assert p.is_visible('#box.accepted')
        assert not errors,errors
        print(w,'OK: three fingers, next batch, independent transfers, mixed batch, cancel, missed drop, serve, hit areas',flush=True)
        p.close()
    browser.close()
