/* 다모아플라워 상세 블록 도착 안내 (v1.0.28, PM 12-22 'B안 + E안')
 * B안 = 주문 버튼 위 안내 카드(트럭 + 도착 시점 크게), E안 = 첫 화면 글(근조·개업·행사)을 접속 시각에 맞게.
 * 한국 시각 기준: 자정~아침 8시 '오늘 오전 중 도착' / 8시~저녁 7시 '오늘'(남은 시간) / 7시 이후 '내일 오전 중 도착'.
 * 토·일·공휴일(holidays.js)은 '오전 중' 자리가 '오후 1시 전후', 낮 첫 화면은 '접수 후 3시간 내' 대신 '오늘 배송'(휴일은 더 걸림, F6).
 * 결혼식 첫 화면은 접속 시각과 관계없는 약속(예식 30분~1시간 전)이라 detail_wedding.js 에 글이 고정돼 있다.
 * 사실 기준: 기획 저장소 plan/손님안내문구_목록.md F3~F7·F21. 이 블록이 없거나 오류면 상세 블록은 예전 한 줄 문구를 쓴다.
 */
(function () {
  'use strict';
  try {
    function state() {
      var k = new Date(Date.now() + 9 * 60 * 60 * 1000); // 한국 시각(UTC+9)
      var dow = k.getUTCDay(), rest = window.__dmfRestDay ? window.__dmfRestDay(k) : (dow === 0 || dow === 6);
      var when = rest ? '오후 1시 전후' : '오전 중';
      if (k.getUTCHours() < 8) return { big: '오늘 ' + when + ' 도착', sub: '아침 8시에 접수됩니다' };
      var mins = 19 * 60 - (k.getUTCHours() * 60 + k.getUTCMinutes());
      if (mins > 0) {
        var h = Math.floor(mins / 60), m = mins % 60;
        return { big: '오늘 배송', hero: rest ? '' : '오늘, 접수 후 3시간 내', sub: '저녁 7시 마감까지 <b>' + (h ? h + '시간 ' : '') + m + '분</b>' };
      }
      return { big: '내일 ' + when + ' 도착', sub: '오늘 배송은 저녁 7시에 마감되었습니다' };
    }
    function lines(big, sub) {
      return '<span class="dw-arr-cap">지금 주문하시면</span><b class="dw-arr-big">' + big + '</b><span class="dw-arr-sub">' + sub + '</span>';
    }
    function heroHTML() { var s = state(); return lines(s.hero || s.big, s.sub); }
    window.__dmfArr = {
      card: function (truck) {
        var s = state();
        return '<span class="dw-arr-box"><img class="dw-emo-m" src="' + truck + '" alt=""><span class="dw-arr-tx">' + lines(s.big, s.sub) + '</span></span>' +
          '<small>기본 배송비 무료 · 일부 도서산간 지역만 추가</small>';
      },
      /* 첫 화면 글 한 덩어리(.dw-body 하나 — 당근 첫 섹션 교체가 .dw-body 1개를 전제로 함). more = 아래 덧붙일 줄 */
      hero: function (more) {
        return '<p class="dw-body dw-arr-hero"><span data-dw="arrhero">' + heroHTML() + '</span>' + (more ? '<span class="dw-arr-more">' + more + '</span>' : '') + '</p>';
      }
    };
    var last = heroHTML();
    setInterval(function () {
      try {
        var h = heroHTML();
        if (h === last) return;
        last = h;
        var els = document.querySelectorAll('[data-dw="arrhero"]');
        for (var i = 0; i < els.length; i++) els[i].innerHTML = h;
      } catch (e) { /* 무시 */ }
    }, 30000);
  } catch (e) { /* 상세 블록은 예전 문구를 씀 */ }
})();
