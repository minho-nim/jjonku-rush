"""Play a rush round through real input in Chromium. Use --full for all 60 seconds."""
import sys,math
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
    def swipe(flavors,guest):
        pts=[center('pan',0)]+[center('bowl',i) for i in flavors]+[center('guest',guest) if guest is not None else box_center()]
        trace(pts)
    def trace(pts,steps=5):
        if mobile:
            def send(kind,points):
                session.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':[dict(x=x,y=y) for x,y in points]})
            send('Start',[pts[0]])
            for pt in pts[1:]:send('Move',[pt])
            send('End',[])
        else:
            page.mouse.move(*pts[0])
            page.mouse.down()
            for pt in pts[1:]:page.mouse.move(*pt,steps=steps)
            page.mouse.up()
    def order(i):
        label=page.get_attribute(selector('guest',i),'aria-label').split('손님 ')[1].split(' · ')[0]
        return [['코코아','딸기','말차','인절미','흑임자'].index(name) for name in label.split(' + ')]
    def cash():
        return int(page.inner_text('#cash')[:-1])
    def deliver(i):
        before=cash()
        swipe(order(i)[::-1],i)
        if page.is_visible('#result'):return
        assert cash()>before,(i,order(i),page.inner_text('#guide'),page.inner_text('#seconds'),page.inner_text('#panRow'),page.get_attribute(selector('guest',i),'class'))
    assert page.locator('#menuButtons button').all_text_contents()==['러쉬 시작','게임 방법']
    hit('#playCafe')
    shot('first')
    def batch(first=False):
        box=page.locator('#bench').bounding_box()
        x,y=box['x']+box['width']/2,box['y']+box['height']/2
        unit=min(box['width']/580,box['height']/320)
        trace([(x-205*unit,y),(x+205*unit,y),(x-205*unit,y)])
        assert page.get_attribute('#board','data-stage')=='1'
        box=page.locator('#mat').bounding_box()
        x,y=box['x']+box['width']/2,box['y']+box['height']/2
        unit=min(box['width']/580,box['height']/320)
        trace([(x,y),(x-190*unit,y)])
        if first:shot('pulled')
        trace([(x,y),(x+190*unit,y)])
        assert page.is_visible('#board.sealing')
        target=page.locator('#board').bounding_box()
        point=dict(x=target['x']+target['width']/2,y=target['y']+target['height']/2)
        if mobile:
            session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[point]})
        else:
            page.mouse.move(**point);page.mouse.down()
        page.wait_for_timeout(410)
        if mobile:session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:page.mouse.up()
        assert page.get_attribute('#board','data-stage')=='2'
        trace([(x+100*unit*math.cos(i*math.pi/8),y+100*unit*math.sin(i*math.pi/8)) for i in range(18)],1)
        assert page.locator('.pan:enabled').count()==1,page.inner_text('#guide')
    batch(True)
    shot('trays')
    if '--coat' in sys.argv:
        x,y=center('bowl',1)
        d=page.locator('.bowl').first.bounding_box()['width']*.26
        trace([center('pan',0),(x,y),(x+d,y),(x-d,y),center('guest',1)])
        assert cash()==310,cash()
    else:
        deliver(1)
        assert cash()==270,cash()
    assert page.locator('.guest[data-mood=love]').count()==1
    shot('love')
    hit('#pause')
    page.wait_for_selector("#panel:visible")
    time=page.inner_text('#seconds')
    page.wait_for_timeout(1150)
    assert time==page.inner_text('#seconds')
    hit('#resume')
    page.wait_for_selector('#panel',state='hidden')
    assert not page.is_visible('.pan:enabled')
    batch()
    hit(selector('bowl',0))
    shot('coated')
    # Pick up the cookie again, crossing other powders en route to the bear.
    trace([center('pan',0),center('bowl',2),center('guest',0)])
    assert not page.is_visible('.pan:enabled') and page.inner_text('#combo')=='2콤보'
    batch()
    hit(selector('bowl',2))
    hit(selector('guest',2))
    assert page.inner_text('#combo')=='3콤보'
    batch()
    page.wait_for_selector('.guest:nth-child(2):not(.served)')
    deliver(1)
    assert page.inner_text('#combo')=='피버 쓰기'
    if mobile:hit('#boost')
    else:page.keyboard.press('f')
    page.wait_for_selector('#counter.fever')
    assert page.inner_text('#combo')=='피버 ×2'
    page.wait_for_selector('.ticket.special')
    special=int(page.locator('.guest:has(.ticket.special)').get_attribute('data-slot'))
    shot('fever')
    before=cash()
    deliver(special)
    assert cash()-before>=400
    guest=(special+1)%3
    page.wait_for_selector(selector('guest',guest)+':not(.served)')
    f=order(guest)[0]
    swipe([(f+1)%5],guest)
    assert '다시' in page.inner_text('#guide')
    page.wait_for_timeout(550)
    before=cash()
    page.keyboard.press('12345'[f])
    page.keyboard.press('qwe'[guest])
    assert cash()>before
    if '--stars' in sys.argv:
        for n in range(3):
            if page.locator('.got').count()==3:break
            page.wait_for_selector('.guest.target')
            idx=int(page.locator('.guest.target').get_attribute('data-slot'))
            old=page.locator('.got').count()
            deliver(idx)
            assert page.locator('.got').count()==old+1
        assert page.locator('.got').count()==3
        assert page.is_visible('.jackpot')
        shot('jackpot')
    if '--box' in sys.argv:
        # Cook a fresh cookie for each of the three box slots.
        page.evaluate('kitchen.advance(13500-(60000-kitchen.game.left));handleEvents()')
        if not page.is_visible('.pan:enabled'):batch()
        assert page.locator('.pan:enabled').count()==1
        page.wait_for_selector('#box:visible')
        seal=page.locator('#boxSeal svg')
        assert seal.is_visible()
        assert page.locator('#box').evaluate('el=>el.scrollWidth<=el.clientWidth')
        b=seal.bounding_box()
        (page.touchscreen.tap if mobile else page.mouse.click)(b['x']+b['width']/2,b['y']+b['height']/2)
        page.wait_for_selector('#box.accepted')
        assert seal.is_visible()
        hit('#pause')
        page.wait_for_selector("#panel:visible")
        t=page.inner_text('#boxTime')
        page.wait_for_timeout(1100)
        assert page.inner_text('#boxTime')==t
        hit('#resume')

        before=cash()
        flavors=[['코코아','딸기','말차','인절미','흑임자'].index(name) for name in page.get_attribute('#boxItems','aria-label').split()]
        swipe([flavors[0]],None)
        assert page.locator('#boxItems b').count()==1
        shot('box')
        page.locator('#box').screenshot(path=out/f'{width}-tag.png')
        batch()
        hit(selector('bowl',flavors[1]));hit('#box')
        assert page.locator('#boxItems b').count()==2
        batch()
        page.wait_for_selector('#box.accepted')
        for key in ('12345'[flavors[2]],'r'):page.keyboard.press(key)
        assert cash()==before+900 and not page.is_visible('#box'),(page.inner_text('#guide'),cash())
        print('Box OK',width,flavors,flush=True)
    if '--full' in sys.argv:
        # Rotate stations, including cross-counter paths and two-flavour orders.
        i=0
        while page.is_visible('#counter') and page.inner_text('#seconds')!='1초':
            if page.is_enabled('#boost'):hit('#boost')
            if not page.is_visible('.pan:enabled'):
                if int(page.inner_text('#seconds')[:-1])<4:break
                batch()
            page.wait_for_selector(selector('guest',i)+':not(.served):not(.leaving), #result:visible')
            if page.is_visible('#result'):break
            deliver(i)
            i=(i+1)%3
            page.wait_for_timeout(540)
        page.wait_for_selector('#result:visible')
        assert '손님을 놓쳤어요' != page.inner_text('#result h2')
    else:
        page.wait_for_selector('#result:visible',timeout=35000)
        assert '손님을 놓쳤어요' == page.inner_text('#result h2')
    shot('end')
    print(width,page.inner_text('#result'),flush=True)
    assert '명품 ' in page.inner_text('#receipt') and '하트 눈 ' in page.inner_text('#receipt')
    hit('#again')
    page.wait_for_selector('#counter:visible')
    assert cash()==0 and page.inner_text('#seconds')=='60초'
    hit('#pause');hit('#quit')
    page.wait_for_selector('#playCafe:visible')
    assert not errors,errors
    browser.close()
