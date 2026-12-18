// 東浜進学ゼミ：ローディング画面
(() => {
  const loader = document.querySelector(".loader");
  if (!loader) return;

  // 「動きを減らす」設定の人にはローディング画面を出さない
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    loader.remove();
    return;
  }

  const number = loader.querySelector(".loader-num");
  const message = loader.querySelector(".loader-message");

  const DURATION = 2200;   // 0→100%にかかる最短時間(ミリ秒)
  const HOLD_AT = 90;      // ページの読み込みが終わるまで、ここで待つ
  const TIMEOUT = 6000;    // 読み込みが遅くても、この時間で強制的に進める

  const messages = [
    { from: 0, text: "現在地を確認中…" },
    { from: 35, text: "伸びしろを計算中…" },
    { from: 70, text: "あと少し…" },
    { from: 100, text: "準備OK!" }
  ];

  let pageLoaded = document.readyState === "complete";
  window.addEventListener("load", () => { pageLoaded = true; });
  setTimeout(() => { pageLoaded = true; }, TIMEOUT);

  const startTime = performance.now();
  let progress = 0;

  const finish = () => {
    loader.classList.add("is-done");
    setTimeout(() => loader.remove(), 800);
  };

  const tick = (now) => {
    const t = Math.min((now - startTime) / DURATION, 1);
    const eased = 1 - Math.pow(1 - t, 2);
    const target = pageLoaded ? 100 : HOLD_AT;
    const next = Math.min(eased * 100, target);

    // 急にジャンプしないよう、1フレームで進む量に上限をつける
    progress = Math.min(next, progress + 2);

    const shown = Math.round(progress);
    loader.style.setProperty("--p", progress.toFixed(1));
    loader.setAttribute("aria-valuenow", String(shown));
    number.textContent = shown;

    const current = messages.filter((m) => shown >= m.from).pop();
    if (current && message.textContent !== current.text) {
      message.textContent = current.text;
    }

    if (progress >= 100) {
      setTimeout(finish, 400);
    } else {
      requestAnimationFrame(tick);
    }
  };

  requestAnimationFrame(tick);
})();

// 東浜進学ゼミ：スマホメニューとFAQの操作
document.addEventListener("DOMContentLoaded", () => {
  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.querySelector(".global-nav");

  if (menuButton && navigation) {
    const closeMenu = () => {
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", "メニューを開く");
      navigation.classList.remove("is-open");
    };

    menuButton.addEventListener("click", () => {
      const isOpen = menuButton.getAttribute("aria-expanded") === "true";
      menuButton.setAttribute("aria-expanded", String(!isOpen));
      menuButton.setAttribute("aria-label", isOpen ? "メニューを開く" : "メニューを閉じる");
      navigation.classList.toggle("is-open", !isOpen);
    });

    navigation.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 900) closeMenu();
    });
  }

  // スマホ用の固定「無料体験」ボタン：ファーストビューを過ぎたら表示し、申し込み系の場所では隠す
  const stickyCta = document.querySelector(".sticky-cta");
  if (stickyCta) {
    if (!("IntersectionObserver" in window)) {
      stickyCta.classList.add("is-visible");
    } else {
      const firstView = document.querySelector(".hero, .page-hero");
      const hideTargets = document.querySelectorAll(".trial-strip, .final-cta, .site-footer");
      let pastFirstView = !firstView;
      const hiding = new Set();

      const updateStickyCta = () => {
        stickyCta.classList.toggle("is-visible", pastFirstView && hiding.size === 0);
      };

      if (firstView) {
        new IntersectionObserver(([entry]) => {
          pastFirstView = !entry.isIntersecting;
          updateStickyCta();
        }).observe(firstView);
      }

      const hideObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            hiding.add(entry.target);
          } else {
            hiding.delete(entry.target);
          }
        });
        updateStickyCta();
      }, { rootMargin: "-80px 0px 0px 0px" }); // 上のヘッダーに隠れている分は「見えている」とみなさない
      hideTargets.forEach((target) => hideObserver.observe(target));
    }
  }

  // 合格実績の人数：画面に入ったら、0から目標の数字までカウントアップ
  const countTargets = document.querySelectorAll("[data-count]");
  const resultsPanel = document.querySelector(".results-panel");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (countTargets.length && resultsPanel && "IntersectionObserver" in window && !prefersReducedMotion) {
    countTargets.forEach((el) => { el.textContent = "0"; });

    const runCount = (el, delay) => {
      const target = Number(el.dataset.count);
      const duration = 1200;
      setTimeout(() => {
        const startTime = performance.now();
        const step = (now) => {
          const t = Math.min((now - startTime) / duration, 1);
          const eased = 1 - Math.pow(1 - t, 3);
          el.textContent = String(Math.round(target * eased));
          if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }, delay);
    };

    const countObserver = new IntersectionObserver((entries, observer) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        countTargets.forEach((el, index) => runCount(el, index * 120));
        observer.disconnect();
      }
    }, { threshold: 0.2 });
    countObserver.observe(resultsPanel);
  }

  // 申し込み先URLがまだ無いリンク（data-coming-soon付き）は、移動せずに「準備中」を知らせる
  document.querySelectorAll("[data-coming-soon]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      alert("無料体験授業のお申し込みページは、ただいま準備中です。\n公開まで、もうしばらくお待ちください。");
    });
  });

  // FAQは1項目を開くと、ほかの項目を閉じるアコーディオン形式
  const faqItems = document.querySelectorAll(".faq-item");
  faqItems.forEach((item) => {
    item.addEventListener("toggle", () => {
      if (item.open) {
        faqItems.forEach((otherItem) => {
          if (otherItem !== item) otherItem.open = false;
        });
      }
    });
  });
});