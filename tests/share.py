"""Capture the social preview from the release file on the local server."""
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':1200,'height':630},reduced_motion='reduce')
    page.goto('http://127.0.0.1:3000/')
    page.evaluate('document.fonts.ready')
    page.screenshot(path='docs/share.png')
    browser.close()
