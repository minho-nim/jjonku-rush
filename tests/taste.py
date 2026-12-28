"""Cook four different cookies for the same guest with real pointer input."""
import math
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

out=Path('artifacts/taste')
out.mkdir(parents=True,exist_ok=True)
url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:3000/'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':400,'height':844},reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def drag(points):
        coords=[(cx+dx*unit,cy+dy*unit) for dx,dy in points]
        page.mouse.move(*coords[0])
        page.mouse.down()
        for point in coords[1:]:
            page.mouse.move(*point)
        page.mouse.up()
    for grade,mood,comment,points in [('투박','unsure','피가 덜 녹았어…',150),('보통','content','쫄깃하네',230),('우수','smile','쫀득쫀득!',250),('명품','love','인생 쫀쿠!',270)]:
        page.goto(url)
        page.click('#playCafe')
        def station(sel):
            box=page.locator(sel).bounding_box()
            return box['x']+box['width']/2,box['y']+box['height']/2,min(box['width']/580,box['height']/320)
        page.click('#pot')
        cx,cy,unit=station('#melt')
        circle=[(110*math.cos(i*math.pi/8),110*math.sin(i*math.pi/8)) for i in range(18)]
        drag([(-210,-10),(210,-10)]*3 if grade=='투박' else circle)
        page.click('#board')
        page.click('#prep')
        cx,cy,unit=station('#bench')
        drag([(-200,0),(200,0),(-200,0)])
        if grade in ('우수','명품'):page.wait_for_selector('#prep[data-roast=crisp]')
        page.click('#board')
        page.click('#spread')
        cx,cy,unit=station('#mat')
        r=110 if grade=='명품' else 48
        drag([(r*math.cos(i*math.pi/8),r*math.sin(i*math.pi/8)) for i in range(18)])
        page.click('.pan[data-slot="0"]')
        assert page.locator('.pan:enabled .tag').all_text_contents()==[grade]
        for cls in ('bowl','guest'):
            page.locator('.'+cls).nth(1).click()
        guest=page.locator('.guest').nth(1)
        assert guest.get_attribute('data-mood')==mood
        assert guest.locator('strong').inner_text()==comment
        assert page.inner_text('#cash')==f'{points}점'
        page.wait_for_timeout(280)
        page.screenshot(path=out/f'{mood}.png')
        print(grade,mood,comment,points,flush=True)
    assert not errors,errors
    browser.close()
