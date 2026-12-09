/* 다모아플라워 로그인·회원가입 화면 소셜 버튼 순서 (v1.0.15, 2026-12-08, PM 12-08)
 * 하는 일: /bbs/login.php·/bbs/register.php 의 테마 소셜 버튼 묶음(#sns_login·#sns_register)에서
 *  - 카카오 버튼을 맨 위로 옮기고 크게(login_fix.js 주문 경유 화면의 노란 큰 버튼과 같은 #FEE500·둥근 54px·굵은 글씨),
 *  - 네이버 버튼은 그 아래 작은 회색 글자 링크로(없애지 않음 — 기존 네이버 회원 로그인).
 *  목적 = 새 가입을 카카오로 모아 카카오톡 채널 추가(가입 동의 화면 체크칸)를 늘림.
 *  버튼 요소·주소·테마 클릭 동작(휴대폰 이동·PC 팝업, .sns-wrap 위임 처리)은 그대로 — 순서와 모양(class 하나)만 바꾼다.
 *  주문 경유 로그인 화면(login_fix.js v6 탭형)의 '아이디로 로그인' 탭 안 테마 버튼도 같은 순서·모양이 된다(맨 위 카카오 큰 버튼은 login_fix 그대로).
 * 카카오·네이버 중 하나라도 없거나 구조가 다르면 아무것도 안 함. 두 번 실행되어도 한 번만.
 */
(function () {
  'use strict';
  try {
    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    if (path.indexOf('/bbs/login.php') === -1 && path.indexOf('/bbs/register.php') === -1) return;
    if (window.__dmfKarrot && window.__dmfKarrot.is()) return; // v1.0.18: 당근 손님에게는 카카오를 앞세우지 않음(테마 원래 순서, PM 12-09)
    var ids = ['sns_login', 'sns_register'];
    for (var i = 0; i < ids.length; i++) {
      var box = document.getElementById(ids[i]);
      if (!box || /(^|\s)dmf-kfirst(\s|$)/.test(box.className)) continue;
      var wrap = box.querySelector('.sns-wrap');
      var k = wrap && wrap.querySelector('a.sns-kakao[href]');
      var n = wrap && wrap.querySelector('a.sns-naver[href]');
      if (!k || !n || k.parentNode !== wrap || n.parentNode !== wrap) continue;
      if (!/[?&]provider=kakao/.test(k.getAttribute('href') || '') || !/[?&]provider=naver/.test(n.getAttribute('href') || '')) continue;
      wrap.insertBefore(k, wrap.firstChild);
      wrap.appendChild(n);
      box.className += ' dmf-kfirst';
    }
  } catch (e) { /* 어떤 경우에도 페이지를 깨뜨리지 않음 */ }
})();
