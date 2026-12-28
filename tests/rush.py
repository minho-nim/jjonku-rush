"""Play a rush round through real input in Chromium. Use --full for all 60 seconds."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

out=Path('artifacts/rush')
out.mkdir(parents=True,exist_ok=True)
url=next((arg for arg in sys.argv if arg.startswith('http')),'http://127.0.0.1:3000/')
mobile='--mobile' in sys.argv
width,height=(400,844) if mobile else (1400,900)
errors=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':width,'height':height},is_mobile=mobile,has_touch=mobile)
    page.set_default_timeout(5000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.goto(url)
    page.evaluate('document.fonts.ready')
    session=page.context.new_cdp_session(page)
    hit=page.tap if mobile else page.click
    def shot(scene):
        page.screenshot(path=out/f'{width}-{scene}.png')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors,errors
    def selector(cls,i):
        return f'.{cls}[data-slot="{i}"]'
    def center(cls,i):
        b=page.locator(selector(cls,i)).bounding_box()
        return (b['x']+b['width']/2,b['y']+b['height']/2)
    def box_center():
        b=page.locator('#box').bounding_box()
        return b['x']+b['width']/2,b['y']+b['height']/2
    def swipe(pan,flavors,guest):
        pts=[center('pan',pan)]+[center('bowl',i) for i in flavors]+[center('guest',guest) if guest is not None else box_center()]
        if mobile:
            def send(kind,points):
                session.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':[dict(x=x,y=y) for x,y in points]})
            send('Start',[pts[0]])
            for pt in pts[1:]:send('Move',[pt])
            send('End',[])
        else:
            page.mouse.move(*pts[0])
            page.mouse.down()
            for pt in pts[1:]:page.mouse.move(*pt,steps=5)
            page.mouse.up()
    def order(i):
        label=page.get_attribute(selector('guest',i),'aria-label').split('손님 ')[1]
        return [['코코아','딸기','말차'].index(name) for name in label.split(' + ')]
    def cash():
        return int(page.inner_text('#cash')[:-1])
    def deliver(pan,i):
        before=cash()
        swipe(pan,order(i)[::-1],i)
        if page.is_visible('#result'):return
        assert cash()>before,(pan,i,order(i),page.inner_text('#guide'),page.inner_text('#seconds'),page.inner_text('#panRow'),page.get_attribute(selector('guest',i),'class'))
    assert page.locator('#menuButtons button').all_text_contents()==['러쉬 시작','게임 방법']
    hit('#playCafe')
    shot('first')
    assert page.is_visible('#pathHint')
    deliver(1,1)
    assert cash()==150
    for i in range(3):hit(selector('pan',i))
    assert page.locator('[data-heat="cooking"]').count()==3
    hit('#pause')
    time=page.inner_text('#seconds')
    page.wait_for_timeout(1150)
    assert time==page.inner_text('#seconds')
    hit('#resume')
    page.wait_for_selector('.pan[data-heat="gold"]')
    for cls in ('pan','bowl','guest'):hit(selector(cls,0))
    deliver(2,2)
    assert page.inner_text('#combo')=='3콤보'
    deliver(1,1)
    assert page.inner_text('#combo')=='피버 쓰기'
    if mobile:hit('#boost')
    else:page.keyboard.press('f')
    assert page.inner_text('#combo')=='피버 ×2'
    page.wait_for_selector('.ticket.special')
    special=int(page.locator('.guest:has(.ticket.special)').get_attribute('data-slot'))
    shot('fever')
    before=cash()
    deliver(2,special)
    assert cash()-before>=400
    guest=(special+1)%3
    page.wait_for_selector(selector('guest',guest)+':not(.served)')
    f=order(guest)[0]
    swipe(0,[(f+1)%3],guest)
    assert '다시' in page.inner_text('#guide')
    page.wait_for_timeout(550)
    before=cash()
    page.keyboard.press('asd'[f])
    page.keyboard.press('qwe'[guest])
    assert cash()>before
    if '--stars' in sys.argv:
        for n in range(3):
            if page.locator('.got').count()==3:break
            page.wait_for_selector('.guest.target')
            idx=int(page.locator('.guest.target').get_attribute('data-slot'))
            old=page.locator('.got').count()
            deliver(n,idx)
            assert page.locator('.got').count()==old+1
        assert page.locator('.got').count()==3
        assert page.is_visible('.jackpot')
        shot('jackpot')
    if '--box' in sys.argv:
        # The first 3 customers are gone. Jump past fever, bake 3 cookies for the box.
        page.evaluate('kitchen.advance(16700-(60000-kitchen.game.left));handleEvents()')
        for i in range(3):hit(selector('pan',i))
        page.wait_for_selector('#box:visible')
        hit('#box')
        assert page.is_visible('#box.accepted')
        hit('#pause')
        t=page.inner_text('#boxTime')
        page.wait_for_timeout(1100)
        assert page.inner_text('#boxTime')==t
        hit('#resume')
        page.wait_for_selector('.pan:is([data-heat="gold"],[data-heat="ready"])')
        before=cash()
        flavors=[['코코아','딸기','말차'].index(name) for name in page.get_attribute('#boxItems','aria-label').split()]
        swipe(0,[flavors[0]],None)
        assert page.locator('#boxItems b').count()==1
        shot('box')
        hit(selector('pan',1));hit(selector('bowl',flavors[1]));hit('#box')
        assert page.locator('#boxItems b').count()==2
        for key in ('c','asd'[flavors[2]],'r'):page.keyboard.press(key)
        assert cash()==before+900 and not page.is_visible('#box'),(page.inner_text('#guide'),cash())
        print('Box OK',width,flavors,flush=True)
    if '--full' in sys.argv:
        # Rotate stations, including cross-counter paths and two-flavour orders.
        i=0
        while page.is_visible('#counter') and page.inner_text('#seconds')!='1초':
            if page.is_enabled('#boost'):hit('#boost')
            pan=(i+1)%3
            # If a pan is about to burn, let it cool and start the next batch.
            if page.get_attribute(selector('pan',pan),'data-heat')=='hot':
                page.wait_for_selector(selector('pan',pan)+'[data-heat="burnt"], #result:visible')
                if page.is_visible('#result'):break
            if page.get_attribute(selector('pan',pan),'data-heat') in ('idle','burnt'):
                hit(selector('pan',pan))
                page.wait_for_selector(selector('pan',pan)+'[data-heat="gold"], #result:visible')
            if page.is_visible('#result'):break
            page.wait_for_selector(selector('guest',i)+':not(.served):not(.leaving), #result:visible')
            if page.is_visible('#result'):break
            deliver(pan,i)
            i=(i+1)%3
            page.wait_for_timeout(540)
        page.wait_for_selector('#result:visible')
        assert '놓친 손님 3명' not in page.inner_text('#receipt')
    else:
        page.wait_for_selector('#result:visible',timeout=30000)
        assert '놓친 손님 3명' in page.inner_text('#receipt')
    shot('end')
    print(width,page.inner_text('#result'),flush=True)
    assert '반반 1개' in page.inner_text('#receipt') or '--full' in sys.argv or '--stars' in sys.argv
    hit('#again')
    assert cash()==0 and page.inner_text('#seconds')=='60초'
    hit('#pause');hit('#quit')
    page.wait_for_selector('#playCafe:visible')
    assert not errors,errors
    browser.close()
