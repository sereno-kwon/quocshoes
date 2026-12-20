#!/usr/bin/env python3
"""QUOC 딜러맵 빌드: data/dealers.json 으로 index.html 의 build 표시 사이를 채웁니다.

  python3 tools/build.py

- dealer-facts : 요약 숫자 3칸
- dealer-map   : 지도 SVG (바탕 assets/korea.svg + 딜러 점). 자바스크립트 없이도 보이고, assets/map.js 가 확대 기능을 얹습니다.
- dealer-list  : 아코디언 (my.rubiworkshop.com 전략상황판 요헤미티 '거래처 구성'과 같은 구조)
- dealer-ld    : 구조화 데이터(Store 목록)
- sitemap.xml  : lastmod 갱신

좌표는 위도·경도를 넣으면 korea.svg 와 같은 투영(경도 125.9~129.75, 위도 33.1~38.75, 380x692)으로 바꿉니다.
label: always(항상 이름 표시) / zoom(2.5배 확대부터) / zoom2(5배 확대부터, 서울 도심처럼 붙어 있는 곳)
anchor: start(오른쪽) / end(왼쪽) / below(아래)
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / 'data' / 'dealers.json').read_text(encoding='utf-8'))
W, H = 380, 692
LON0, LON1, LAT0, LAT1 = 125.9, 129.75, 33.1, 38.75

GROUP_ORDER = ['서울', '경기', '인천', '강원', '충청', '대전', '세종', '대구', '경북', '울산', '경남', '부산', '광주', '전라', '제주']
CAPITAL = {'서울', '경기', '인천'}
e = lambda s: html.escape(str(s), quote=True)


def xy(lat, lon):
    return round((lon - LON0) * W / (LON1 - LON0), 1), round((LAT1 - lat) * H / (LAT1 - LAT0), 1)


def tel(p):
    return 'tel:' + re.sub(r'\D', '', p)


def label_svg(d, x, y, big=True):
    cls = {'always': '', 'zoom': 'zl', 'zoom2': 'zl2'}.get(d.get('label', 'zoom'), 'zl')
    anchor = d.get('anchor', 'start')
    off = 9 if big else 7
    if anchor == 'below':
        tx, ty, ta = x, y + 18, 'middle'
    elif anchor == 'end':
        tx, ty, ta = x - off, y + 4, 'end'
    else:
        tx, ty, ta = x + off, y + 4, 'start'
    c = f' class="{cls}"' if cls else ''
    if big:
        return (f'<text{c} x="{tx}" y="{ty}" text-anchor="{ta}" font-size="12" fill="#101114" stroke="#fff" stroke-width="3" paint-order="stroke">'
                f'{e(d["name"])}<tspan x="{tx}" dy="13" font-size="10.5" fill="#6e6f73">{e(d["area"])}</tspan></text>')
    return (f'<text{c} x="{tx}" y="{ty}" text-anchor="{ta}" font-size="10.5" fill="#6e6f73" stroke="#f4f4f4" stroke-width="2.5" paint-order="stroke">'
            f'{e(d["name"])}</text>')


def build_map():
    ds = DATA['dealers']
    out = ['<svg viewBox="0 0 380 692" role="img" aria-labelledby="mapTitle mapDesc" tabindex="0">',
           '<title id="mapTitle">QUOC 딜러맵</title>',
           f'<desc id="mapDesc">QUOC 인증 딜러 {sum(d["type"] == "certified" for d in ds)}곳, 루비서플라이 쇼룸, QUOC 취급 매장과 2027 신규 딜러 모집 지역을 표시한 한국 지도</desc>',
           '<image href="assets/korea.svg" x="0" y="0" width="380" height="692"/>']
    # 전체 보기에서만 보이는 수도권 요약 (확대하면 숨김)
    cap = [d for d in ds if d['group'] in CAPITAL and d['type'] == 'certified']
    if cap:
        out.append(f'<text class="zh" x="150" y="160" font-size="11.5" fill="#101114" stroke="#fff" stroke-width="3" paint-order="stroke">수도권<tspan x="150" dy="14" font-size="10.5" fill="#6e6f73">인증 딜러 {len(cap)} · 쇼룸</tspan></text>')
    # 모집 지역 (실제 넓이, 확대해도 줄이지 않음)
    for r in DATA.get('recruit', []):
        x, y = xy(r['lat'], r['lon'])
        out.append(f'<circle data-geo class="rc" data-id="{e(r["id"])}" cx="{x}" cy="{y}" r="{r["r"]}" fill="#c9a36a" fill-opacity=".08" stroke="#c9a36a" stroke-width="1.2" stroke-dasharray="3 3"><title>2027 신규 딜러 모집 · {e(r["name"])}</title></circle>')
    # 취급 매장 → 쇼룸 → 인증 딜러 순서로 (위에 그린 것이 위로 옴)
    for d in [d for d in ds if d['type'] == 'carrier']:
        x, y = xy(d['lat'], d['lon'])
        out.append(f'<circle class="mk" data-id="{e(d["id"])}" cx="{x}" cy="{y}" r="3.5" fill="#101114"><title>{e(d["name"])} · {e(d["area"])}</title></circle>')
        out.append(label_svg(dict(d, label='zoom', anchor=d.get('anchor', 'start')), x, y, big=False))
    for d in [d for d in ds if d['type'] == 'showroom']:
        x, y = xy(d['lat'], d['lon'])
        out.append(f'<rect class="mk" data-id="{e(d["id"])}" x="{round(x - 5, 1)}" y="{round(y - 5, 1)}" width="10" height="10" fill="#9b2335"><title>{e(d["name"])} · {e(d["area"])} (루비서플라이 쇼룸)</title></rect>')
        out.append(label_svg(d, x, y))
    for d in [d for d in ds if d['type'] == 'certified']:
        x, y = xy(d['lat'], d['lon'])
        out.append(f'<circle class="mk" data-id="{e(d["id"])}" cx="{x}" cy="{y}" r="6" fill="#c9a36a" stroke="#fff" stroke-width="1.5"><title>{e(d["name"])} · {e(d["area"])} (QUOC 인증 딜러)</title></circle>')
        out.append(label_svg(d, x, y))
    out.append('</svg>')
    out.append('<p class="legend"><span><i class="dot g"></i>QUOC 인증 딜러</span><span><i class="dot sq"></i>루비서플라이 쇼룸</span><span><i class="dot sm"></i>QUOC 취급 매장</span><span><i class="dot rc"></i>2027 모집 지역</span></p>')
    return '\n'.join(out)


def grouped(items):
    groups = {}
    for d in items:
        groups.setdefault(d['group'], []).append(d)
    order = sorted(groups, key=lambda g: GROUP_ORDER.index(g) if g in GROUP_ORDER else 99)
    return [(g, groups[g]) for g in order]


def li(d):
    return (f'<li data-id="{e(d["id"])}"><span class="nm">{e(d["name"])}<span class="ad">{e(d["address"])}</span></span>'
            f'<span class="p">{e(d["area"])}<a href="{tel(d["phone"])}">{e(d["phone"])}</a></span></li>')


def build_list():
    ds, types = DATA['dealers'], DATA['types']
    out = []

    def block(tkey, dot, items, note='', open_=False):
        t = types[tkey]
        body = []
        multi = len({d['group'] for d in items}) > 1
        for g, rows in grouped(items):
            if multi:
                body.append(f'<p class="g">{e(g)} {len(rows)}</p>')
            body.append('<ul>' + ''.join(li(d) for d in rows) + '</ul>')
        if note:
            body.append(f'<p class="note">{note}</p>')
        o = ' open' if open_ else ''
        out.append(f'<details data-type="{tkey}"{o}><summary><span class="dot {dot}"></span><span class="t">{e(t["label"])}</span>'
                   f'<span class="c">{len(items)}곳</span></summary><div class="bd">{"".join(body)}</div></details>')

    cert = [d for d in ds if d['type'] == 'certified']
    block('certified', 'g', cert, 'QUOC 슈즈의 상담과 구매가 한 번에 이어지는 매장입니다. 매장 방문 전 재고와 사이즈는 매장에 먼저 확인해 주세요.', open_=True)
    block('showroom', 'sq', [d for d in ds if d['type'] == 'showroom'], '루비서플라이 쇼룸을 겸하는 루비워크샵입니다. 운영시간 월~금 12:00~19:00, 토 10:00~15:30.')
    carriers = [d for d in ds if d['type'] == 'carrier']
    if carriers:
        block('carrier', 'sm', carriers, '루비서플라이 사업자 회원 가운데 QUOC 제품을 취급하는 매장입니다.')

    rec = DATA.get('recruit', [])
    if rec:
        rows = ''.join(f'<li data-id="{e(r["id"])}" data-region="{e(r["name"].split("·")[0])}"><span class="nm">{e(r["name"])}</span><span class="p">모집 중</span></li>' for r in rec)
        out.append('<details data-type="recruit"><summary><span class="dot rc"></span><span class="t">2027 신규 딜러 모집 지역</span>'
                   f'<span class="c">{len(rec)}곳</span></summary><div class="bd"><ul>{rows}</ul>'
                   '<p class="note">아직 QUOC 인증 딜러가 없는 지역에서 함께할 매장을 찾습니다. 지역 밖의 매장도 문의할 수 있습니다.</p>'
                   '<p class="acts"><a class="btn" href="https://pf.kakao.com/_NFnBj/chat" target="_blank" rel="noopener">입점 문의</a>'
                   '<a class="btn ghost" href="tel:025168465">02-516-8465</a></p></div></details>')
    out.append(f'<p class="src">{e(DATA["updated"].replace("-", ". "))} 기준 · {e(DATA["source"])} · '
               '<a href="https://rubisupply.com/stores" target="_blank" rel="noopener">스토어 찾기에서 전체 매장 보기</a></p>')
    return '\n'.join(out)


def build_facts():
    ds = DATA['dealers']
    cert = [d for d in ds if d['type'] == 'certified']
    regions = sorted({d['group'] for d in cert}, key=lambda g: GROUP_ORDER.index(g) if g in GROUP_ORDER else 99)
    rec = DATA.get('recruit', [])
    return ('<div class="facts">'
            f'<div class="fact"><p class="k">QUOC 인증 딜러</p><p class="v">{len(cert)}곳</p><p class="s">{" · ".join(regions)}</p></div>'
            f'<div class="fact"><p class="k">쇼룸</p><p class="v">서울 반포</p><p class="s">루비워크샵 · 루비서플라이 쇼룸</p></div>'
            f'<div class="fact"><p class="k">2027 모집 지역</p><p class="v">{len(rec)}곳</p><p class="s">{" · ".join(r["name"] for r in rec)}</p></div>'
            '</div>')


def build_ld():
    items = []
    for i, d in enumerate([d for d in DATA['dealers'] if d['type'] in ('certified', 'showroom')], 1):
        m = re.match(r'(\S+?(?:특별시|광역시|도))\s+(\S+?(?:시|군|구))\s+(.*)', d['address'])
        region, locality, street = (m.groups() if m else ('', '', d['address']))
        items.append({
            '@type': 'ListItem', 'position': i,
            'item': {
                '@type': 'SportingGoodsStore', 'name': d['name'], 'telephone': d['phone'],
                'address': {'@type': 'PostalAddress', 'streetAddress': street, 'addressLocality': locality, 'addressRegion': region, 'addressCountry': 'KR'},
                'geo': {'@type': 'GeoCoordinates', 'latitude': d['lat'], 'longitude': d['lon']},
                'description': DATA['types'][d['type']]['label'],
            }})
    ld = {'@context': 'https://schema.org', '@type': 'ItemList', '@id': 'https://quoc.rubisupply.com/#dealers', 'name': 'QUOC 인증 딜러', 'itemListElement': items}
    return '<script type="application/ld+json">\n' + json.dumps(ld, ensure_ascii=False, indent=1) + '\n</script>'


def put(src, key, body):
    pat = re.compile(r'(<!-- build:%s -->\n).*?(<!-- /build:%s -->)' % (key, key), re.S)
    if not pat.search(src):
        raise SystemExit(f'index.html 에 build:{key} 표시가 없습니다')
    return pat.sub(lambda m: m.group(1) + body + '\n' + m.group(2), src)


def main():
    p = ROOT / 'index.html'
    s = p.read_text(encoding='utf-8')
    s = put(s, 'dealer-facts', build_facts())
    s = put(s, 'dealer-map', build_map())
    s = put(s, 'dealer-list', build_list())
    s = put(s, 'dealer-ld', build_ld())
    p.write_text(s, encoding='utf-8')
    sm = ROOT / 'sitemap.xml'
    if sm.exists():
        sm.write_text(re.sub(r'<lastmod>[^<]*</lastmod>', f'<lastmod>{DATA["updated"]}</lastmod>', sm.read_text(encoding='utf-8')), encoding='utf-8')
    print('ok:', len(DATA['dealers']), 'dealers')


if __name__ == '__main__':
    main()
