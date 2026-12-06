"""Turn scraped Wix page JSON (.wix-dump/) into src/data/services/<slug>.json for src/pages/[service].astro.

Usage: python3 scripts/wix-import/convert.py individual-therapy-baltimore anxiety-therapy-baltimore ...
Then run node scripts/wix-import/compress.mjs to shrink new photos.
"""
import json, re, sys, os, html as H, urllib.request, hashlib
from pathlib import Path

SRC = Path('.wix-dump')
OUT = Path('src/data/services'); OUT.mkdir(parents=True, exist_ok=True)
IMG = Path('src/assets/services'); IMG.mkdir(parents=True, exist_ok=True)
SITE = 'https://www.baltimoretherapycenter.com'
downloads = {}

def media(url):
    """Download a Wix media original once, return the local file name."""
    m = re.search(r'/media/([^/]+?\.(?:jpe?g|png|webp|avif|gif))', url, re.I)
    if not m: return None
    mid = m.group(1)
    name = re.sub(r'[^a-z0-9._-]', '-', mid.lower()).replace('~mv2', '')
    # keep files small: let Wix give us a 1600px-wide version of the original
    ext = name.rsplit('.', 1)[1]
    local = name if ext in ('jpg', 'jpeg', 'png', 'webp', 'avif') else name + '.png'
    if local.endswith('.png') and (IMG / (local[:-4] + '.jpg')).exists():
        return local[:-4] + '.jpg'  # recompressed earlier as JPEG
    if not (IMG / local).exists():
        src = f'https://static.wixstatic.com/media/{mid}/v1/fit/w_1600,h_1600,q_85/{mid}'
        try:
            req = urllib.request.Request(src, headers={'User-Agent': 'site-migration-script'})
            data = urllib.request.urlopen(req, timeout=60).read()
        except Exception as e:  # fall back to the untransformed original
            data = urllib.request.urlopen(f'https://static.wixstatic.com/media/{mid}', timeout=60).read()
        (IMG / local).write_bytes(data)
    return local

def lum(rgb):
    m = re.findall(r'[\d.]+', rgb or '')
    if len(m) < 3: return 1, None
    r, g, b = [float(x) for x in m[:3]]
    a = float(m[3]) if len(m) > 3 else 1
    if a == 0: return 1, None
    return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255, '#%02x%02x%02x' % (int(r), int(g), int(b))

def text(h): return re.sub(r'\s+', ' ', H.unescape(re.sub(r'<[^>]+>', ' ', h or ''))).strip()

def tidy(h):
    h = h.replace('&nbsp;', ' ').replace('​', '')
    h = re.sub(r'</?(p|div|span|font)[^>]*>', '', h) if h.count('<p') <= 1 else h
    h = re.sub(r'<(/?)(?:b)>', r'<\1strong>', h)
    h = re.sub(r'<u>(<a [^>]*>)(.*?)</a></u>', r'\1\2</a>', h)
    h = re.sub(r'(<a [^>]*>)<u>(.*?)</u></a>', r'\1\2</a>', h)
    h = re.sub(r'<a [^>]*>(\s|<br>)*</a>', '', h)  # empty links (an accident in the Wix copy)
    h = re.sub(r'\s+', ' ', h).strip()
    return h

def alt_of(a):
    a = (a or '').strip()
    if not a or re.search(r'\.(jpe?g|png|webp|avif|gif)$', a, re.I) or re.fullmatch(r'(image|img|photo|untitled)[\s_\-\d]*', a, re.I) or re.search(r'[_]|\b[a-f0-9]{6,}\b', a):
        return ''
    return a

def item(i, page):
    t = i['t']
    if t == 'img':
        f = media(i['src'])
        if not f: return None
        return {'t': 'img', 'src': f, 'alt': alt_of(i.get('alt')), 'w': i['r'][2], 'h': i['r'][3]}
    if t == 'btn':
        href = i.get('href') or '/contact'
        href = re.sub(r'^https?://(www\.)?baltimoretherapycenter\.com', '', href) or '/'
        return {'t': 'btn', 'text': i['text'], 'href': href}
    if t == 'iframe':
        y = re.search(r'(?:youtube(?:-nocookie)?\.com/embed/|youtu\.be/)([\w-]{11})', i['src'])
        if y: return {'t': 'video', 'id': y.group(1)}
        return {'t': 'iframe', 'src': i['src'], 'h': i['r'][3]}
    h = tidy(i['html'])
    if not text(h): return None
    fs, fw = i.get('fs') or 16, int(i.get('fw') or 400)
    if t in ('h1',): t = 'h2'
    if t in ('h2', 'h3', 'h4', 'h5', 'h6') and fs <= 19:  # Wix pages use heading tags for body-size copy
        t = 'p'
        if fw >= 600 and len(text(h)) < 160 and '<strong>' not in h: h = f'<strong>{h}</strong>'
    if t == 'p' and fs >= 26: t = 'h2'
    elif t == 'p' and fs >= 21 and len(text(h)) < 140: t = 'h3'
    elif t in ('h4', 'h5', 'h6'): t = 'h3'
    if t == 'li': h = re.sub(r'</?(h\d|p|div)[^>]*>', '', h).strip()
    o = {'t': t, 'html': h}
    if i.get('al') == 'center': o['center'] = True
    if t == 'p' and fs >= 20: o['lead'] = True
    if i.get('c') and lum(i['c'])[0] > 0.8: o['light'] = True
    return o

def merge_lists(items):
    out = []
    for x in items:
        if x['t'] == 'li':
            if out and out[-1]['t'] == 'ul': out[-1]['items'].append(x['html'])
            else: out.append({'t': 'ul', 'items': [x['html']], **({'light': True} if x.get('light') else {})})
        else: out.append(x)
    return out

def overlap(a0, a1, b0, b1): return min(a1, b1) - max(a0, b0) > 4

def layout(raw):
    """Split a section's positioned items into stacked bands and column bands."""
    blocks, rest = [], sorted(raw, key=lambda i: (i['r'][1], i['r'][0]))
    while rest:
        # find the first pair that sits side by side
        zone = None
        for a in rest:
            for b in rest:
                if a is b: continue
                ax, ay, aw, ah = a['r']; bx, by, bw, bh = b['r']
                if overlap(ay, ay + ah, by, by + bh) and not overlap(ax, ax + aw, bx, bx + bw):
                    top = min(ay, by)
                    if zone is None or top < zone: zone = top
        if zone is None:
            imgs = [i for i in rest if i['t'] == 'img' and i['r'][2] >= 280]
            words = [i for i in rest if i['t'] not in ('img',)]
            if len(imgs) == 1 and len(words) >= 3:
                im = imgs[0]; icx = im['r'][0] + im['r'][2] / 2
                tx0 = min(i['r'][0] for i in words); tx1 = max(i['r'][0] + i['r'][2] for i in words)
                tcx = (tx0 + tx1) / 2
                if abs(icx - tcx) > 150:
                    tcol = {'x0': tx0, 'x1': tx1, 'items': words}
                    icol = {'x0': im['r'][0], 'x1': im['r'][0] + im['r'][2], 'items': [im]}
                    blocks.append(('cols', sorted([tcol, icol], key=lambda c: (c['x0'] + c['x1']) / 2))); break
            blocks.append(('stack', rest)); break
        head = [i for i in rest if i['r'][1] + i['r'][3] <= zone + 4]
        mid = [i for i in rest if i not in head]
        if head: blocks.append(('stack', head))
        # grow columns from the side-by-side items, then stop where everything is full width again
        cols = []
        for i in sorted(mid, key=lambda i: i['r'][1]):
            x0, x1 = i['r'][0], i['r'][0] + i['r'][2]
            hits = [c for c in cols if overlap(c['x0'], c['x1'], x0, x1)]
            if len(hits) > 1 and len(cols) > 1:
                break  # spans several columns: the column band ends here
            if hits:
                c = hits[0]; c['items'].append(i); c['x0'] = min(c['x0'], x0); c['x1'] = max(c['x1'], x1)
            else:
                cols.append({'x0': x0, 'x1': x1, 'items': [i]})
        used = [i for c in cols for i in c['items']]
        rest = [i for i in mid if i not in used]
        cols.sort(key=lambda c: c['x0'])
        if len(cols) == 1: blocks.append(('stack', cols[0]['items']))
        else: blocks.append(('cols', cols))
    return blocks

def convert(name):
    d = json.load(open(SRC / f'{name}.json'))
    page = {'path': '/' + name, 'title': d['title'], 'description': d.get('desc') or '', 'sections': []}
    for s in d['sections']:
        items = [i for i in s['items'] if i['r'][2] > 0 or i['t'] in ('p', 'li', 'h3')]
        txt = ' '.join(text(i.get('html', '')) for i in items)
        h1 = next((i for i in items if i['t'] == 'h1'), None)
        if h1 and 'banner' not in page:
            parts = [text(x) for x in re.split(r'<br\s*/?>|</p>|</h1>', h1['html']) if text(x)]
            page['h1'] = parts[0]
            subs = parts[1:] + [text(i['html']) for i in items if i['t'] in ('p', 'h2', 'h3') and i is not h1 and text(i.get('html', ''))]
            if subs: page['subtitle'] = ' '.join(subs)
            page['banner'] = media(s['bgImg']) if s.get('bgImg') else None
            if not page['banner']:
                im = next((i for i in items if i['t'] == 'img'), None)
                page['banner'] = media(im['src']) if im else None
            continue
        if 'Thousands of' in txt and 'Stars on Google' in txt:
            page['ribbon'] = re.search(r'Thousands of (\w+)', txt).group(1); continue
        if re.search(r'As Seen On', txt): page['sections'].append({'kind': 'seen'}); continue
        hidden = [i for i in items if i['r'][2] == 0 and i['t'] != 'img']
        qs = [i for i in items if i['t'] in ('h3', 'h4', 'p') and i['r'][2] > 0 and text(i['html']).endswith('?')]
        if hidden and qs and 'FAQ' in txt.upper():
            title = next((text(i['html']) for i in items if i['t'] == 'h2'), 'FAQs')
            faqs, cur = [], None
            for i in items:
                if i['r'][2] > 0 and text(i.get('html', '')).endswith('?') and i['t'] != 'btn':
                    cur = {'q': text(i['html']), 'a': []}; faqs.append(cur)
                elif i['r'][2] == 0 and cur is not None and i['t'] in ('p', 'li', 'h3', 'h4'):
                    cur['a'].append(i)
            for f in faqs:
                parts = merge_lists([{'t': x['t'], 'html': re.sub(r'</?(h\d|p|div)[^>]*>', '', tidy(x['html'])) if x['t'] == 'li' else tidy(x['html'])} for x in f['a'] if text(x['html'])])
                f['a'] = ''.join(f"<ul>{''.join(f'<li>{li}</li>' for li in p['items'])}</ul>" if p['t'] == 'ul' else f"<p>{p['html']}</p>" for p in parts)
            page['sections'].append({'kind': 'faq', 'title': title, 'items': [f for f in faqs if f['a']]})
            continue
        vis = [i for i in items if i['r'][2] > 0 and i['r'][3] > 0]
        # drop carousel clones that sit beyond the page width
        vis = [i for i in vis if i['r'][0] < 1280 and i['r'][0] + i['r'][2] > 0]
        bgl, bg = lum(s['bg'])
        is_bgimg = s.get('bgImg') and any(i['t'] == 'img' and i['r'][2] >= 1200 for i in vis)
        vis = [i for i in vis if not (i['t'] == 'img' and i['r'][2] >= 1200)]
        btns = [i for i in vis if i['t'] == 'btn']
        words = [i for i in vis if i['t'] != 'btn' and i['t'] != 'img']
        if is_bgimg and bgl >= 0.45 and btns and len(words) <= 2 and sum(len(text(w['html'])) for w in words) < 220:
            bh = re.sub(r'^https?://(www\.)?baltimoretherapycenter\.com', '', btns[0].get('href') or '/contact') or '/'
            page['sections'].append({'kind': 'cta', 'html': ' '.join(tidy(w['html']) for w in words), 'button': btns[0]['text'], 'href': bh})
            continue
        blocks = []
        for kind, grp in layout(vis):
            if kind == 'stack':
                its = merge_lists([x for x in (item(i, page) for i in grp) if x])
                if its: blocks.append({'type': 'stack', 'items': its})
            else:
                cols = []
                for c in grp:
                    its = merge_lists([x for x in (item(i, page) for i in sorted(c['items'], key=lambda i: i['r'][1])) if x])
                    if its: cols.append({'w': c['x1'] - c['x0'], 'items': its})
                if len(cols) > 1: blocks.append({'type': 'cols', 'cols': cols})
                elif cols: blocks.append({'type': 'stack', 'items': cols[0]['items']})
        if not blocks: continue
        dark = bgl < 0.45 or (bool(is_bgimg) and len([i for i in vis if i.get('c') and lum(i['c'])[0] > 0.8]) > len([i for i in vis if i.get('c')]) / 2)
        for b in blocks:
            runs = [b] if b['type'] == 'stack' else b['cols']
            for r in runs:
                words = [x for x in r['items'] if x['t'] in ('h2', 'h3', 'p', 'ul')]
                if not dark and words and all(x.get('light') for x in words) and b['type'] == 'cols':
                    r['panel'] = True
                for x in r['items']:
                    if x.pop('light', False) and not dark and not r.get('panel'): x['box'] = True
        sec = {'kind': 'content', 'blocks': blocks}
        if bg and bg not in ('#ffffff',): sec['bg'] = bg
        if dark: sec['dark'] = True
        if s.get('bgImg') and is_bgimg: sec['bgImage'] = media(s['bgImg'])
        page['sections'].append(sec)
    out = json.dumps(page, indent=1, ensure_ascii=False)
    for typo, fix in {'Maryalnd': 'Maryland'}.items(): out = out.replace(typo, fix)
    open(OUT / f'{name}.json', 'w').write(out)
    return page

if __name__ == '__main__':
    for n in sys.argv[1:]:
        p = convert(n)
        print(n, len(p['sections']), [s['kind'] for s in p['sections']])
