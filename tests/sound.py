"""Render each effect offline to test signal, peak levels, decay and mute."""
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page()
    page.goto('http://127.0.0.1:3000/')
    for kind in ('cook','stretch','roll','dip','take','ready','sell','star','jackpot','oops','fever','muted'):
        peak,tail=page.evaluate("""async kind=>{
          audioContext=new OfflineAudioContext(1,24000,48000);
          output=null;
          muted=kind==='muted';
          sfx(kind,4);
          const out=await audioContext.startRendering();
          const samples=out.getChannelData(0).map(Math.abs);
          return [Math.max(...samples),Math.max(...samples.slice(-1000))];
        }""",kind)
        print(kind,round(peak,3))
        assert peak==0 if kind=='muted' else .01<peak<1
        assert tail<.001
    browser.close()
