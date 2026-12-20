// QUOC 딜러맵 확대 (my.rubiworkshop.com 전략상황판 지도와 같은 방식)
// 지도는 <svg> 안에 <image href="assets/korea.svg"> 바탕 + 딜러 점으로 되어 있고, 자바스크립트가 없어도 그대로 보입니다.
// 1) 바탕 그림을 인라인 SVG로 바꿔 시·도(광역시 포함)를 누를 수 있게 하고
// 2) 지역을 누르면 그 지역으로 확대(viewBox 애니메이션), 같은 지역이나 바다를 다시 누르거나 '전체 보기'를 누르면 원래대로.
// 확대해도 점·글자 크기는 그대로 보이도록 1/배율로 줄여 그림. data-geo 가 붙은 모집 지역 원은 실제 넓이라 줄이지 않음.
// 글자: .zl 은 2배 이상, .zl2 는 5배 이상 확대했을 때만 보이고, .zh 는 확대하면 숨김. 광역시 구·군 경계(.gu)와 이름(.gul)은 2배 이상.
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const cache = {};
  const MAX_ZOOM = 8;
  const DUR = 380;

  function loadBase(href) {
    if (!cache[href]) {
      cache[href] = fetch(href, { cache: 'force-cache' })
        .then(r => { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then(t => new DOMParser().parseFromString(t, 'image/svg+xml').documentElement);
    }
    return cache[href];
  }

  const num = (el, a) => parseFloat(el.getAttribute(a));
  const ease = t => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  // 글자가 붙어 있는 점(바로 앞의 circle/rect). 확대할 때 글자를 그 점 쪽으로 당겨 위치를 유지함
  function anchorOf(el) {
    let p = el.previousElementSibling;
    while (p && !/^(circle|rect)$/.test(p.tagName)) p = p.previousElementSibling;
    if (!p || p.dataset.geo !== undefined) return null;
    if (p.tagName === 'circle') return [num(p, 'cx'), num(p, 'cy')];
    return [num(p, 'x') + num(p, 'width') / 2, num(p, 'y') + num(p, 'height') / 2];
  }

  function setup(img, base) {
    const svg = img.ownerSVGElement;
    if (!svg || svg.dataset.zoom) return;
    svg.dataset.zoom = '1';
    const vb = svg.viewBox.baseVal;
    const W = vb.width, H = vb.height;

    const g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'mapbase');
    Array.from(base.children).forEach(c => g.appendChild(document.importNode(c, true)));
    img.replaceWith(g);
    const lb = g.querySelector('.lb');
    const lbSize = lb ? num(lb, 'font-size') || 11 : 11;
    const gul = g.querySelector('.gul');
    const gulSize = gul ? num(gul, 'font-size') || 8.5 : 8.5;
    const GU_AT = 2, LABEL_AT = 2, LABEL2_AT = 5;

    // 바탕 뒤에 오는 요소 = 딜러 표시. 원래 값을 기억해 두고 배율에 맞춰 줄임
    const marks = [];
    for (let el = g.nextElementSibling; el; el = el.nextElementSibling) {
      if (el.dataset.geo !== undefined) continue;
      const o = { el, sw: num(el, 'stroke-width') };
      if (el.tagName === 'circle') o.r = num(el, 'r');
      else if (el.tagName === 'rect') { o.w = num(el, 'width'); o.h = num(el, 'height'); o.cx = num(el, 'x') + o.w / 2; o.cy = num(el, 'y') + o.h / 2; }
      else if (el.tagName === 'text') {
        o.a = anchorOf(el); o.x = num(el, 'x'); o.y = num(el, 'y'); o.fs = num(el, 'font-size');
        o.ts = Array.from(el.querySelectorAll('tspan')).map(t => ({ t, fs: num(t, 'font-size'), dy: num(t, 'dy') }));
      }
      marks.push(o);
    }

    function scaleMarks(z) {
      marks.forEach(o => {
        const el = o.el;
        if (!isNaN(o.sw)) el.setAttribute('stroke-width', o.sw / z);
        if (o.r !== undefined) el.setAttribute('r', o.r / z);
        else if (o.w !== undefined) {
          el.setAttribute('width', o.w / z); el.setAttribute('height', o.h / z);
          el.setAttribute('x', o.cx - o.w / z / 2); el.setAttribute('y', o.cy - o.h / z / 2);
        } else if (o.fs) {
          const ax = o.a ? o.a[0] : o.x, ay = o.a ? o.a[1] : o.y;
          const x = ax + (o.x - ax) / z, y = ay + (o.y - ay) / z;
          el.setAttribute('x', x); el.setAttribute('y', y); el.setAttribute('font-size', o.fs / z);
          o.ts.forEach(s => {
            s.t.setAttribute('x', x);
            if (s.fs) s.t.setAttribute('font-size', s.fs / z);
            if (!isNaN(s.dy)) s.t.setAttribute('dy', s.dy / z);
          });
        }
      });
      if (lb) lb.setAttribute('font-size', lbSize / z);
      if (gul) gul.setAttribute('font-size', gulSize / z);
      svg.classList.toggle('gu-on', z >= GU_AT);
      svg.classList.toggle('zl-on', z >= LABEL_AT);
      svg.classList.toggle('zl2-on', z >= LABEL2_AT);
      svg.classList.toggle('zoomed', z > 1.05);
    }

    // 전체 보기 버튼과 지역 이름
    const box = svg.parentElement;
    box.classList.add('zoomable');
    const bar = document.createElement('div');
    bar.className = 'mapbar';
    bar.innerHTML = '<span class="nm"></span><button type="button">전체 보기</button>';
    box.insertBefore(bar, svg);
    const nm = bar.querySelector('.nm');

    let cur = [0, 0, W, H], active = null, raf = 0;
    function animateTo(t) {
      cancelAnimationFrame(raf);
      const from = cur.slice(), t0 = performance.now();
      const step = now => {
        const k = Math.min(1, (now - t0) / DUR), e = ease(k);
        cur = from.map((v, i) => v + (t[i] - v) * e);
        svg.setAttribute('viewBox', cur.map(v => v.toFixed(2)).join(' '));
        scaleMarks(W / cur[2]);
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }
    function reset() {
      if (active) active.classList.remove('on');
      active = null; box.classList.remove('zoomed'); nm.textContent = '';
      animateTo([0, 0, W, H]);
    }
    function zoomTo(p) {
      if (active === p) return reset();
      if (active) active.classList.remove('on');
      active = p; p.classList.add('on');
      const b = p.getBBox();
      const pad = Math.max(b.width, b.height) * .12 + 4;
      let w = Math.max(b.width + pad * 2, W / MAX_ZOOM), h = b.height + pad * 2;
      if (w / h > W / H) h = w * H / W; else w = h * W / H;
      const x = b.x + b.width / 2 - w / 2, y = b.y + b.height / 2 - h / 2;
      box.classList.add('zoomed'); nm.textContent = p.dataset.n || '';
      animateTo([x, y, w, h]);
    }
    function regionAt(e) {
      if (e.target.closest && e.target.closest('.rg')) return e.target;
      const els = document.elementsFromPoint ? document.elementsFromPoint(e.clientX, e.clientY) : [];
      return els.find(x => x.parentNode && x.parentNode.classList && x.parentNode.classList.contains('rg')) || null;
    }
    svg.addEventListener('click', e => {
      const p = regionAt(e);
      if (p) zoomTo(p); else if (active) reset();
    });
    bar.querySelector('button').addEventListener('click', reset);
    svg.addEventListener('keydown', e => { if (e.key === 'Escape') reset(); });

    // 바깥에서 지역 이름으로 확대 (아코디언 등에서 사용)
    svg.zoomRegion = name => {
      const p = g.querySelector('.rg path[data-n="' + name + '"]');
      if (p && active !== p) zoomTo(p);
    };
  }

  async function enhance(root) {
    const imgs = Array.from((root || document).querySelectorAll('svg image[href*="korea.svg"]'));
    if (!imgs.length) return;
    let base;
    try { base = await loadBase(imgs[0].getAttribute('href')); } catch (e) { return; }
    if (!base || !base.querySelector('.rg')) return;
    imgs.forEach(img => setup(img, base));
  }

  window.QMap = { enhance };
})();
