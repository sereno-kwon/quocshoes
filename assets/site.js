// QUOC 코리아 거래처 페이지 스크립트: 헤더, 모바일 메뉴, 뉴스 슬라이드, 딜러맵 연동
(function () {
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* 헤더 선과 모바일 메뉴 */
  const header = $('header.site');
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 4);
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const burger = $('.burger');
  const setMenu = open => {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  };
  burger.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $$('.drawer a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  /* 현재 섹션 메뉴 표시 */
  const links = $$('.menu a');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
    }), { rootMargin: '-40% 0px -55% 0px' });
    $$('#news, #preorder, #dealers').forEach(s => io.observe(s));
  }

  /* 01 뉴스 슬라이드 */
  const rh = $('.rh');
  if (rh) {
    const slides = $$('.rh-slide', rh), dots = $$('.rh-dot', rh);
    const dur = parseFloat(getComputedStyle(rh).getPropertyValue('--rh-dur')) * 1000 || 7000;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let i = 0, timer = 0, paused = reduce, left = dur, started = 0;
    if (paused) rh.classList.add('is-paused');
    function go(n) {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => { s.classList.toggle('is-active', k === i); s.setAttribute('aria-hidden', k !== i); });
      dots.forEach((d, k) => {
        d.classList.toggle('is-done', k < i);
        d.classList.remove('is-active'); void d.offsetWidth; // 막대 애니메이션 다시 시작
        d.classList.toggle('is-active', k === i);
        d.setAttribute('aria-current', k === i ? 'true' : 'false');
      });
      left = dur; schedule();
    }
    function schedule() {
      clearTimeout(timer);
      if (paused) return;
      started = performance.now();
      timer = setTimeout(() => go(i + 1), left);
    }
    function pause(p) {
      if (p === paused) return;
      paused = p; rh.classList.toggle('is-paused', p);
      $('.rh-toggle', rh).setAttribute('aria-label', p ? '자동 넘김 시작' : '자동 넘김 멈춤');
      if (p) { clearTimeout(timer); left = Math.max(300, left - (performance.now() - started)); }
      else schedule();
    }
    dots.forEach((d, k) => d.addEventListener('click', () => go(k)));
    $('.rh-prev', rh).addEventListener('click', () => go(i - 1));
    $('.rh-next', rh).addEventListener('click', () => go(i + 1));
    $('.rh-toggle', rh).addEventListener('click', () => pause(!paused));
    // 스와이프
    let x0 = null;
    rh.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    rh.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) go(i + (dx < 0 ? 1 : -1));
    });
    // 화면 밖이거나 탭이 가려지면 멈춤
    document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(timer); } else if (!paused) { left = dur; schedule(); } });
    slides.forEach((s, k) => s.setAttribute('aria-hidden', k !== 0));
    // 슬라이드 이미지는 첫 장만 먼저, 나머지는 곧이어 미리 불러옴
    window.addEventListener('load', () => $$('.rh-slide img[loading="lazy"]', rh).forEach(img => { img.loading = 'eager'; }));
    go(0);
  }

  /* 03 딜러맵: 지도 확대 + 아코디언 연동 */
  const map = $('#dealerMap'), list = $('#dealerList');
  if (map && window.QMap) {
    QMap.enhance(map).then(() => {
      const svg = $('svg', map);
      const flash = li => {
        if (!li) return;
        const d = li.closest('details');
        if (d && !d.open) d.open = true;
        li.classList.add('flash');
        setTimeout(() => li.classList.remove('flash'), 1600);
        if (window.matchMedia('(max-width: 900px)').matches) li.scrollIntoView({ behavior: 'smooth', block: 'center' });
      };
      // 지도 점 → 목록 강조
      svg.addEventListener('click', e => {
        const mk = e.target.closest && e.target.closest('.mk');
        if (mk) flash($('li[data-id="' + mk.dataset.id + '"]', list));
      });
      // 목록 → 지도 점 강조
      $$('li[data-id]', list).forEach(li => {
        const mk = $('.mk[data-id="' + li.dataset.id + '"]', svg);
        if (mk) {
          li.addEventListener('mouseenter', () => mk.classList.add('hit'));
          li.addEventListener('mouseleave', () => mk.classList.remove('hit'));
        }
        if (li.dataset.region && svg.zoomRegion) li.addEventListener('click', () => svg.zoomRegion(li.dataset.region));
      });
    });
  }
})();
