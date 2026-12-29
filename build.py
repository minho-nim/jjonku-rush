"""Build the standalone HTML, including the hand-drawn sprites and local Jua font."""
from pathlib import Path
import json, base64, math, random, subprocess
import xml.etree.ElementTree as ET

src=Path('src')
out=Path('docs')
out.mkdir(exist_ok=True)
Path('artifacts').mkdir(exist_ok=True)
Path('dist').mkdir(exist_ok=True)
version=Path('version.json').read_text()
(out/'version.json').write_text(version)
rand=random.Random(17)

def powder(cx,cy,rx,ry,n):
    art=[]
    for i in range(n):
        x=rand.randrange(cx-rx,cx+rx)
        y=rand.randrange(cy-ry,cy+ry)
        if ((x-217)/102)**2+((y-231)/53)**2<1: continue
        r=round(rand.uniform(.7,3.1),1)
        color=rand.choice(['#55200e','#f1a36a','#75321b'])
        art.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{color}" opacity=".52"/>')
    return ''.join(art)

def filling():
    art=[]
    for i in range(340):
        a=rand.uniform(-3.14,3.14)
        d=rand.random()**.5
        x=round(440+98*d*math.cos(a))
        y=round(275+87*d*math.sin(a))
        angle=rand.uniform(0,6.28)
        l=rand.randint(7,26)
        dx,dy=round(math.sin(angle)*l),round(math.cos(angle)*l)
        path=f'M{x} {y}q{dx//2+rand.randint(-5,5)} {dy//2+rand.randint(-6,6)} {dx} {dy}'
        color=rand.choice(['#e0e95c','#ffe58b','#a1b82d','#b5cd39','#88a021','#f5d05d','#cddc50'])
        w=rand.randint(2,5)
        art.append(f'<path stroke="#666b19" stroke-width="{w+2}" opacity=".74" d="{path}"/><path stroke="{color}" stroke-width="{w}" d="{path}"/>')
    return '<g fill="none">'+''.join(art)+'</g>'

def uri(data,mime='image/svg+xml'):
    return 'data:'+mime+';base64,'+base64.b64encode(data).decode()

credit='by minoffia'
html=(src/'index.html').read_text().replace('@@version',json.loads(version)['version']).replace('@@credit',credit)
for file in ('style.css','prep.js','prep.css','config.js','game.js','effects.js','counter.js','cafe.js','cafe-art.js','cafe.css','share.js','share.css'):
    html=html.replace('@@'+file,(src/file).read_text())
subprocess.run(['pyftsubset','src/Jua.ttf','--text='+''.join(sorted(set(html)))+'0123456789','--flavor=woff','--output-file=artifacts/jua.woff'],check=True)
html=html.replace('@@font',uri(Path('artifacts/jua.woff').read_bytes(),'font/woff'))
html=html.replace('@@icon.png',uri((src/'icon.png').read_bytes(),'image/png'))
for folder in (out,Path('dist')):
    (folder/'apple-touch-icon.png').write_bytes((src/'apple-touch-icon.png').read_bytes())
for file in src.glob('*.svg'):
    art=file.read_text()
    if file.stem=='hero':
        art=art.replace('<!--wholeDust-->',powder(248,227,164,135,580)).replace('<!--sliceDust-->',powder(441,275,120,105,290)).replace('<!--filling-->',filling())
    if file.stem=='kitchen':
        # Recompose the window and shelf for a tall portrait instead of distorting the artwork.
        tall=art.replace('viewBox="0 0 1440 900"','viewBox="470 0 500 900"')
        tall=tall.replace('<!-- Garden. -->','<g transform="translate(190 0)">')
        tall=tall.replace('<!-- Daisies. -->','<g transform="translate(40 0)">')
        tall=tall.replace('<!-- A shelf with baking supplies. -->','</g></g><g transform="translate(-153 12)">')
        tall=tall.replace('<!-- Light maple worktop. -->','</g>')
        ET.fromstring(tall)
        html=html.replace('@@portrait',uri(tall.encode()))
    ET.fromstring(art)
    html=html.replace('@@'+file.name,uri(art.encode()))
assert '@@' not in html
(out/'index.html').write_text(html.replace('</html>','<!--\n'+Path('OFL.txt').read_text()+'\n-->\n</html>'))

Path('dist/index.html').write_bytes((out/'index.html').read_bytes())
Path('dist/version.json').write_text(version)
