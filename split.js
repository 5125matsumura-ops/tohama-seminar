// 東浜進学ゼミ：トップ → 合格実績を、斜めに割れるように切り替える（index.html専用）
// 仕組み：トップ画面を画面に固定したまま、スクロール量に合わせて「斜めの線より右側」を切り取っていく。
//         切り取った場所から、下に待機している合格実績の見出し画面があらわれる。
(() => {
  const wrap = document.querySelector(".split-wrap");
  if (!wrap) return;

  const stage = wrap.querySelector(".split-stage");
  const hero = stage.querySelector(".hero");
  const header = document.querySelector(".site-header");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const SLANT = 0.55;      // 線の傾き：画面の高さ × この値 だけ、上と下で横にずれる
  const EDGE_MARGIN = 40;  // 線が完全に画面の外へ出るための余白(px)

  let active = false;
  let ticking = false;
  let lastWidth = 0;
  let width = 0;
  let height = 0;
  let travel = 0;     // 切り替えにかかるスクロール量(px)
  let stickTop = 0;   // 画面に固定される位置（ヘッダーの下）
  let slant = 0;

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  // 真ん中でいちばん速く動く：「シャキーン」と走る感じを出す
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  const measure = () => {
    document.documentElement.style.setProperty("--header-h", header.offsetHeight + "px");
    width = stage.clientWidth;
    height = stage.clientHeight;
    travel = wrap.offsetHeight - height;
    stickTop = parseFloat(getComputedStyle(stage).top) || 0;
    slant = height * SLANT;
  };

  const render = () => {
    ticking = false;
    if (!active || travel <= 0) return;

    const raw = clamp((stickTop - wrap.getBoundingClientRect().top) / travel, 0, 1);
    const p = easeInOut(raw);

    // 線の「真ん中の高さ」でのx位置：右の外 → 左の外 へ動く
    const half = slant / 2;
    const start = width + half;
    const end = -half - EDGE_MARGIN;
    const x = start + (end - start) * p;

    const style = stage.style;
    style.setProperty("--tx", (x + half).toFixed(1) + "px"); // 線の上端
    style.setProperty("--bx", (x - half).toFixed(1) + "px"); // 線の下端
    style.setProperty("--pe", p.toFixed(3));
    style.setProperty("--q", clamp((p - 0.3) / 0.6, 0, 1).toFixed(3)); // 見出しが浮かび上がる量
    style.setProperty("--lo", Math.min(1, raw * 14, (1 - raw) * 14).toFixed(3)); // 線の濃さ

    hero.classList.toggle("is-gone", raw >= 1);
  };

  const requestRender = () => {
    if (!active || ticking) return;
    ticking = true;
    requestAnimationFrame(render);
  };

  const disable = () => {
    active = false;
    wrap.classList.remove("is-split");
    stage.removeAttribute("style");
    hero.classList.remove("is-gone");
  };

  const enable = () => {
    wrap.classList.add("is-split");
    measure();

    // トップの中身が1画面に収まらない端末（横向きのスマホなど）では、演出なしの並びにもどす
    const overflow = hero.scrollHeight > hero.clientHeight + 2;
    if (overflow || travel <= 0) {
      disable();
      return;
    }

    active = true;
    render();
  };

  const evaluate = (force) => {
    const currentWidth = window.innerWidth;

    if (reduceMotion.matches) {
      disable();
      lastWidth = currentWidth;
      return;
    }

    // スマホでアドレスバーが出入りしただけ（横幅が同じ）のときは、測り直すだけにする
    if (active && !force && currentWidth === lastWidth) {
      measure();
      render();
      return;
    }

    lastWidth = currentWidth;
    disable();
    enable();
  };

  // 合格実績が完全にあらわれる位置までスクロールする
  const resultsScrollTop = () => wrap.getBoundingClientRect().top + window.scrollY - stickTop + travel + 1;

  const goToResults = (behavior) => {
    window.scrollTo({ top: resultsScrollTop(), behavior });
  };

  // メニューの「合格実績」：演出中は、切り替わりが終わる位置まで移動する
  document.querySelectorAll('a[href="#results"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      if (!active) return;
      event.preventDefault();
      goToResults("smooth");
    });
  });

  // 他のページから index.html#results で来たとき
  const goToHash = () => {
    if (active && window.location.hash === "#results") goToResults("instant");
  };

  window.addEventListener("scroll", requestRender, { passive: true });

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => evaluate(false), 120);
  });

  window.addEventListener("load", () => {
    evaluate(true);
    goToHash();
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => evaluate(true));
  }

  if (reduceMotion.addEventListener) {
    reduceMotion.addEventListener("change", () => evaluate(true));
  } else if (reduceMotion.addListener) {
    reduceMotion.addListener(() => evaluate(true));
  }

  evaluate(true);
  goToHash();
})();
