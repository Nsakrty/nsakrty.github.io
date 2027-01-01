/* ============================================================
   Nsakrty · 个人网站脚本
   星空背景 / 滚动渐入 / 导航高亮 / 复制邮箱
   无任何第三方依赖
   ============================================================ */
(function () {
  'use strict';

  var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------
     1. 星空
     --------------------------------------------------------- */
  var canvas = document.getElementById('starfield');

  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext('2d');
    var stars = [];
    var vw = 0;
    var vh = 0;
    var dpr = 1;
    var rafId = null;
    var running = false;

    function buildStars() {
      var count = Math.round((vw * vh) / 13000);
      count = Math.max(60, Math.min(count, 180));
      stars = [];
      for (var i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * vw,
          y: Math.random() * vh,
          r: Math.random() * 1.2 + 0.25,
          a: Math.random() * 0.5 + 0.2,
          phase: Math.random() * Math.PI * 2,
          drift: Math.random() * 0.07 + 0.015,
          tint: Math.random() < 0.16 ? '95,227,192' : '198,218,255'
        });
      }
    }

    function paint(now) {
      ctx.clearRect(0, 0, vw, vh);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];

        if (now) {
          s.y += s.drift;
          if (s.y > vh + 2) {
            s.y = -2;
            s.x = Math.random() * vw;
          }
        }

        var twinkle = now ? 0.62 + 0.38 * Math.sin(now * 0.0011 + s.phase) : 1;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + s.tint + ',' + (s.a * twinkle).toFixed(3) + ')';
        ctx.fill();
      }
    }

    function loop(now) {
      paint(now);
      rafId = window.requestAnimationFrame(loop);
    }

    function start() {
      if (running || prefersReduced) return;
      running = true;
      rafId = window.requestAnimationFrame(loop);
    }

    function stop() {
      running = false;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      vw = window.innerWidth;
      vh = window.innerHeight;
      canvas.width = Math.floor(vw * dpr);
      canvas.height = Math.floor(vh * dpr);
      canvas.style.width = vw + 'px';
      canvas.style.height = vh + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildStars();
      if (prefersReduced) {
        paint(0);
      }
    }

    resize();

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(resize, 180);
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        stop();
      } else {
        start();
      }
    });

    if (!prefersReduced) {
      start();
    }
  }

  /* ---------------------------------------------------------
     2. 滚动渐入
     --------------------------------------------------------- */
  var revealEls = [].slice.call(document.querySelectorAll('[data-reveal]'));

  if ('IntersectionObserver' in window && !prefersReduced) {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          revealIO.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });

    revealEls.forEach(function (el) {
      revealIO.observe(el);
    });
  } else {
    revealEls.forEach(function (el) {
      el.classList.add('in');
    });
  }

  /* ---------------------------------------------------------
     3. 导航高亮 + 吸顶态
     --------------------------------------------------------- */
  var nav = document.getElementById('nav');
  var navLinks = [].slice.call(document.querySelectorAll('.nav-links a'));
  var targets = [];

  navLinks.forEach(function (link) {
    var href = link.getAttribute('href');
    if (!href || href.charAt(0) !== '#') return;
    var sec = document.querySelector(href);
    if (sec) targets.push({ link: link, el: sec });
  });

  var ticking = false;

  function syncNav() {
    ticking = false;

    if (nav) {
      nav.classList.toggle('is-scrolled', window.scrollY > 12);
    }

    if (!targets.length) return;

    var line = window.scrollY + window.innerHeight * 0.34;
    var current = null;

    for (var i = 0; i < targets.length; i++) {
      if (targets[i].el.offsetTop <= line) {
        current = targets[i];
      }
    }

    // 滚到底部时强制高亮最后一个分区
    if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 4) {
      current = targets[targets.length - 1];
    }

    targets.forEach(function (t) {
      t.link.classList.toggle('active', t === current);
    });
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(syncNav);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  syncNav();

  /* ---------------------------------------------------------
     4. 数据卡数字滚动
     --------------------------------------------------------- */
  var statEls = [].slice.call(document.querySelectorAll('.stat-num'));

  function formatNum(value, decimals) {
    return decimals > 0 ? value.toFixed(decimals) : String(Math.round(value));
  }

  statEls.forEach(function (el) {
    var target = parseFloat(el.getAttribute('data-count'));
    if (isNaN(target)) return;

    var decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
    var suffix = el.getAttribute('data-suffix') || '';

    if (prefersReduced) {
      el.textContent = formatNum(target, decimals) + suffix;
      return;
    }

    el.textContent = formatNum(0, decimals) + suffix;

    var startedAt = null;
    var duration = 1400;

    function tick(now) {
      if (startedAt === null) startedAt = now;
      var progress = Math.min((now - startedAt) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = formatNum(target * eased, decimals) + suffix;
      if (progress < 1) {
        window.requestAnimationFrame(tick);
      } else {
        el.textContent = formatNum(target, decimals) + suffix;
      }
    }

    window.requestAnimationFrame(tick);
  });

  /* ---------------------------------------------------------
     5. 复制邮箱
     --------------------------------------------------------- */
  var copyBtn = document.getElementById('copyEmail');

  if (copyBtn) {
    var EMAIL = copyBtn.getAttribute('data-email');
    var label = copyBtn.querySelector('.copy-label');
    var resetTimer = null;

    var showDone = function () {
      copyBtn.classList.add('is-done');
      if (label) label.textContent = '已复制 ✓';
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(function () {
        copyBtn.classList.remove('is-done');
        if (label) label.textContent = '邮箱';
      }, 1600);
    };

    var legacyCopy = function () {
      var ta = document.createElement('textarea');
      ta.value = EMAIL;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-2000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, EMAIL.length);
      var ok = false;
      try {
        ok = document.execCommand('copy');
      } catch (err) {
        ok = false;
      }
      document.body.removeChild(ta);
      if (ok) showDone();
    };

    copyBtn.addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(EMAIL).then(showDone, legacyCopy);
      } else {
        legacyCopy();
      }
    });
  }

  /* ---------------------------------------------------------
     6. 页脚年份
     --------------------------------------------------------- */
  var yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
})();
