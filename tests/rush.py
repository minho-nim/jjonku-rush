"""Play a shift by reading controls and sending touch, mouse or keyboard inputs."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path('artifacts/rush')
out.mkdir(parents=True,exist_ok=True)
url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/'
def play(w,h):
    mobile=w<500
    page=browser.new_page(viewport={'width':w,'height':h},is_mobile=mobile,has_touch=mobile)
    page.set_default_timeout(5500)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.goto(url)
    page.evaluate('document.fonts.ready')
    hit=page.tap if mobile else page.click
    def shot(scene):
        page.screenshot(path=out/f'{w}-{scene}.png')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert not errors,errors
    def aim():
        page.wait_for_function("Math.abs(parseFloat(document.getElementById('needle').style.left)-parseFloat(document.getElementById('target').style.left))<4")
        if mobile:page.touchscreen.tap(w/2,h*.87)
        else:page.keyboard.press('Space')
    def tap3():
        for i in range(3):
            if mobile:hit('#action')
            else:page.keyboard.press('Space')
    shot('menu')
    hit('#rush')
    shot('first')
    hit('#pause')
    time=page.inner_text('#clock')
    page.wait_for_timeout(1100)
    assert time==page.inner_text('#clock')
    hit('#resume')
    for order in range(3):
        page.wait_for_selector('#work.toast')
        aim()
        page.wait_for_selector('#work.mix')
        tap3()
        page.wait_for_selector('#work.melt')
        aim()
        page.wait_for_selector('#work.fold')
        if not order:shot('fold')
        for i in range(4):
            correct=page.locator('.wanted')
            if mobile:correct.tap()
            else:page.keyboard.press(['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'][int(correct.get_attribute('data-choice'))])
        page.wait_for_selector('#choices.flavors')
        if not order:shot('powder')
        flavor=page.inner_text('#order').split(' · ')[0]
        if order==2:
            page.locator('.flavors button').filter(has_not_text=flavor).first.click()
            assert page.is_visible('#feedback.oops')
            page.wait_for_timeout(600)
        hit('.flavors button:text-is("'+flavor+'")')
        if not order:shot('roll')
        tap3()
        page.wait_for_selector('#work.toast')
        print(w,order+1,page.inner_text('#points'),page.get_attribute('#points','data-chain'),flush=True)
        assert page.get_attribute('#points','data-chain')==['1개','2콤보','3개'][order]
    score=page.inner_text('#points')
    page.wait_for_selector('#result:visible',timeout=65000)
    shot('end')
    assert '3개 판매' in page.inner_text('#stars')
    assert score in page.inner_text('#score')
    hit('#again')
    assert page.inner_text('#points')=='0점'
    hit('#pause');hit('#quit')
    assert page.is_visible('#rush') and not errors,errors
    print('OK',w,score,flush=True)
    page.close()
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    play(400,844) if '--mobile' in sys.argv else play(1400,900)
    browser.close()
