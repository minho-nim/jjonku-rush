"""Run from game/ against the built game on localhost:3000."""
import json, math, time
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageStat

root=Path('artifacts')
run='play-'+str(int(time.time()))
out=root/run
out.mkdir(parents=True)
scenes=['menu','help','toast','mix','melt','fold','roll','result','pause']
manifest={'version':1,'runId':run,'captures':[]}
for mode in ['desktop','mobile']:
    for scene in scenes+(['miss'] if mode=='desktop' else []):
        manifest['captures'].append({'mode':mode,'state':scene,'report':str(out/f'{mode}-{scene}.json')})
(root/'evidence.json').write_text(json.dumps(manifest,indent=2))
print(out,flush=True)

def check(mode,w,h):
    mob=mode=='mobile'
    page=browser.new_page(viewport={'width':w,'height':h},is_mobile=mob,has_touch=mob)
    page.set_default_timeout(6000)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.on('requestfailed',lambda r:errors.append(r.url[:100]))
    page.goto('http://127.0.0.1:3000/')
    page.evaluate('document.fonts.ready')
    click=page.tap if mob else page.click
    def capture(name):
        path=out/f'{mode}-{name}.png'
        page.screenshot(path=path)
        spread=ImageStat.Stat(Image.open(path).convert('L')).stddev[0]
        assert spread>15
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors,errors
        path.with_suffix('.json').write_text(json.dumps(dict(state=name,width=w,height=h,errors=errors,screenshot=str(path),spread=spread)))
        print(mode,name,flush=True)
    def good():
        page.wait_for_function("()=>{const x=parseFloat(document.querySelector('#needle').style.left);return x>=44 && x<=56}")
        if mob:page.touchscreen.tap(w//2,int(h*.87))
        else:page.keyboard.press('Space')
    def wait(s):
        page.wait_for_selector('#work.'+s)
    def pt(x,y):
        return {'x':box['x']+box['width']*x/600,'y':box['y']+box['height']*y/420}
    def drag(points):
        for i,j in enumerate(points):
            client.send('Input.dispatchTouchEvent',{'type':'touchMove' if i else 'touchStart','touchPoints':[pt(*j)]})
        client.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    if mob:
        for width,height in [(320,568),(768,1024),(400,844)]:
            page.set_viewport_size({'width':width,'height':height})
            for button in ['#start','#help','#audio']:
                rect=page.locator(button).bounding_box()
                assert 0<=rect['x']<=width-rect['width'] and 0<=rect['y']<=height-rect['height'],rect
        page.set_viewport_size({'width':w,'height':h})
    capture('menu')
    click('#audio')
    assert page.get_attribute('#audio','aria-pressed')=='false'
    click('#audio')
    click('#help');capture('help');click('#resume')
    click('#start')
    if not mob:
        page.keyboard.press('Space')
        page.wait_for_selector('#panel[open][data-mode=miss]')
        capture('miss');click('#resume')
    wait('toast');capture('toast')
    click('#pause');capture('pause')
    pos=page.get_attribute('#needle','style')
    page.wait_for_timeout(160)
    assert pos==page.get_attribute('#needle','style')
    click('#resume')
    good()
    wait('mix')
    capture('mix')
    if mob:
        client=page.context.new_cdp_session(page)
        box=page.locator('#art').bounding_box()
        drag([(300+126*math.cos(i*.45),210+68*math.sin(i*.45)) for i in range(47)])
    else:
        for i in range(6):
            page.keyboard.press('Space')
            if i in [0,1,3]:
                page.wait_for_timeout(240)
                page.screenshot(path=out/f'stir-{i}.png')
    wait('melt')
    capture('melt')
    good()
    wait('fold')
    capture('fold')
    box=page.locator('#art').bounding_box()
    for x,y in [(300,80),(450,225),(300,365),(150,225)]:
        (page.touchscreen.tap if mob else page.mouse.click)(**pt(x,y))
    wait('roll')
    capture('roll')
    if mob:
        box=page.locator('#art').bounding_box()
        drag([(300,220)]+[(x,230) for x in [85,500]*4])
    else:
        for _ in range(6):click('#action')
    page.wait_for_selector('#result:visible')
    page.wait_for_timeout(340)
    capture('result')
    stars=page.locator('#stars .earned').count()
    assert stars==(3 if mob else 2),stars
    assert page.evaluate("localStorage.getItem('dujjon.best')")==str(stars)
    click('#again');wait('toast')
    click('#pause');click('#quit')
    assert page.is_visible('#start')
    assert not errors,errors
    print('OK',mode,stars,flush=True)
    page.close()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    check('desktop',1400,900)
    check('mobile',400,844)
    browser.close()
assert all(Path(c['report']).is_file() for c in manifest['captures'])
