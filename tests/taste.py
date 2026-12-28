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
    for grade,mood,comment,points in [('투박','unsure','피가 두꺼워…',150),('보통','content','쫄깃하네',230),('우수','smile','쫀득쫀득!',250),('명품','love','인생 쫀쿠!',270)]:
        page.goto(url)
        page.click('#playCafe')
        box=page.locator('#bench').bounding_box()
        cx,cy=box['x']+box['width']/2,box['y']+box['height']/2
        unit=min(box['width']/580,box['height']/320)
        if grade in ('투박','보통'):
            drag([(-80,0),(80,0)]*3)
        else:
            drag([(-200,0),(200,0),(-200,0)])
        box=page.locator('#mat').bounding_box()
        cx,cy=box['x']+box['width']/2,box['y']+box['height']/2
        unit=min(box['width']/580,box['height']/320)
        for side in [-1,1]:
            drag([(0,0),(75*side,0)]*2 if grade=='투박' else [(0,0),(155*side,0)])
        page.mouse.move(cx,cy);page.mouse.down()
        page.wait_for_timeout(420);page.mouse.up()
        r=110 if grade=='명품' else 48
        drag([(r*math.cos(i*math.pi/8),r*math.sin(i*math.pi/8)) for i in range(18)])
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
