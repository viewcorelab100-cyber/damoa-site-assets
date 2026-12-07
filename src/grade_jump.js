/* 다모아플라워 등급 비교 '보기' 도착 위치 (v1.0.11, PM 12-07 A안)
 * 하는 일
 *  - 상품 페이지 주소 끝에 #dmf-buy 가 붙어 왔을 때만(등급 비교 블록의 '○○ 보기 ›'·사진 카드 링크), 상세 블록(need)이 위에 길게 붙어 있어도
 *    상품 사진·가격·바로구매 영역에서 시작하게 스크롤한다. need·dg 는 그대로라 손님이 위로 올리면 상세 블록도 보인다.
 *  - 표시 없는 주소는 아무것도 하지 않는다(v1.0.10 과 같음).
 *  - 왜 해시인가: 서버로 가지 않아 상품 페이지·로그인 복귀·preload·need/dg 판정(모두 location.search 만 읽음)과 분석 주소에 영향이 없다.
 *    페이지에 id="dmf-buy" 요소는 만들지 않으므로 브라우저 기본 해시 점프는 일어나지 않는다. 읽자마자 주소에서 해시를 지운다(새로고침·뒤로가기 때 다시 끌어내리지 않게).
 *  - 위치: 사진 위(#sit)부터 바로구매 버튼(#sit_ov_btn)까지가 한 화면(위 고정 헤더·아래 고정 구매 바 제외)에 들어오면 사진 위에서,
 *    안 들어오면(휴대폰·PC 대부분) 상품명·가격·바로구매(#sit_ov) 위에서 시작. 위쪽은 고정 헤더 높이 + 12px 띄움.
 *  - 사진·글꼴이 늦게 들어와 위치가 밀리면 6초 동안 매 프레임 다시 맞추되, 손님이 그새 화면을 만졌으면(휠·터치·키·마우스) 바로 멈춘다.
 *    사이트의 부드러운 스크롤(scroll-behavior:smooth)은 이동하는 순간만 끄고 바로 되돌린다(순간 이동).
 * 오류가 나면 아무것도 하지 않는다(원래 맨 위에서 시작).
 */
(function () {
  'use strict';
  try {
    if (window.__dmfGradeJump) return;
    window.__dmfGradeJump = true;
    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    if (path.indexOf('/shop/item.php') === -1) return;
    if (location.hash !== '#dmf-buy') return;

    // 주소에서 해시 지우기(경로·검색어는 그대로)
    try { if (window.history && history.replaceState) history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { /* 무시 */ }
    // 새로고침·뒤로가기로 온 경우는 브라우저가 기억한 위치를 따름
    try {
      var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
      if (nav && nav.type && nav.type !== 'navigate') return;
    } catch (e) { /* 무시 */ }

    var GAP = 12, LIMIT_MS = 6000, t0 = Date.now(), stopped = false;
    function stop() { stopped = true; }
    var EV = ['wheel', 'touchstart', 'keydown', 'mousedown'];
    for (var i = 0; i < EV.length; i++) window.addEventListener(EV[i], stop, { passive: true, capture: true });

    function topBarH() { // 화면 위에 붙어 있는 헤더 높이(보이는 것 중 가장 아래 끝)
      var h = 0, ns = document.querySelectorAll('.site_header_bar, #header_compact');
      for (var k = 0; k < ns.length; k++) {
        try {
          var n = ns[k], cs = window.getComputedStyle(n);
          if ((cs.position === 'fixed' || cs.position === 'sticky') && n.offsetHeight > 0 && cs.display !== 'none' && cs.visibility !== 'hidden') {
            h = Math.max(h, (parseFloat(cs.top) || 0) + n.offsetHeight);
          }
        } catch (e) { /* 무시 */ }
      }
      return h;
    }
    function bottomBarH() { // 아래 고정 구매 바(휴대폰)
      var b = document.getElementById('dmf-buybar');
      if (!b || !b.offsetHeight) return 0;
      try { if (window.getComputedStyle(b).position !== 'fixed') return 0; } catch (e) { return 0; }
      return b.offsetHeight;
    }
    function absTop(n) { return n.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop || 0); }

    function targetY() {
      var sit = document.getElementById('sit'), ov = document.getElementById('sit_ov'), btn = document.getElementById('sit_ov_btn');
      if (!sit && !ov) return null;
      var off = topBarH() + GAP;
      var usable = (window.innerHeight || document.documentElement.clientHeight) - off - bottomBarH() - GAP;
      if (sit && btn) {
        var span = btn.getBoundingClientRect().bottom - sit.getBoundingClientRect().top;
        if (span > 0 && span <= usable) return Math.max(0, Math.round(absTop(sit) - off));
      }
      return Math.max(0, Math.round(absTop(ov || sit) - off));
    }

    // 사이트가 html 에 scroll-behavior:smooth 를 걸어 두어 그냥 scrollTo 하면 1초 넘게 미끄러지며 내려감(그 사이 손님 손길을 못 막음) → 순간 이동
    function jumpTo(y) {
      var de = document.documentElement, bd = document.body;
      var a = de.style.scrollBehavior, b = bd ? bd.style.scrollBehavior : '';
      de.style.scrollBehavior = 'auto'; if (bd) bd.style.scrollBehavior = 'auto';
      try { window.scrollTo(0, y); } finally { de.style.scrollBehavior = a; if (bd) bd.style.scrollBehavior = b; }
    }
    function align() {
      if (stopped) return;
      if (Date.now() - t0 > LIMIT_MS) { stop(); return; }
      var y = targetY();
      if (y === null) return;
      var cur = window.pageYOffset || document.documentElement.scrollTop || 0;
      if (Math.abs(cur - y) > 2) jumpTo(y);
    }
    // 매 화면 그리기마다 확인(위쪽 사진·상세 블록 높이가 바뀌면 바로 따라감), 6초 또는 손님 손길에서 끝
    var raf = window.requestAnimationFrame || function (f) { return setTimeout(f, 50); };
    function loop() { if (stopped) return; align(); raf(loop); }
    align();
    raf(loop);
    window.addEventListener('load', function () { align(); });
    window.__dmfGradeJumpStop = stop; // 시험용
  } catch (e) { /* 어떤 경우에도 페이지를 깨뜨리지 않음 */ }
})();
