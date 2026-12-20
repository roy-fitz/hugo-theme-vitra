(() => {
  "use strict";

  const settings = document.getElementById("vitra-theme-script")?.dataset || {};
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const desktop = window.matchMedia("(width > 1200px)");
  const root = document.documentElement;
  const languageLinks = Array.from(document.querySelectorAll("a[data-language]"));
  const searchInput = document.querySelector("#searchComponent #searchInput");
  const languageURLs = new Map(languageLinks.map((link) => [link, link.href]));
  function syncLanguageLinks() {
    if (!searchInput) return;
    const query = searchInput.value.trim();
    languageLinks.forEach((link) => {
      const url = new URL(languageURLs.get(link));
      if (query) url.searchParams.set("q", query);
      else url.searchParams.delete("q");
      link.href = url.href;
    });
  }
  languageLinks.forEach((link) => {
    link.addEventListener("click", () => {
      syncLanguageLinks();
      try { sessionStorage.setItem("vitra-lang-pref", link.dataset.language); } catch (_) { /* 显式首页选择也随目标地址传递。 */ }
    });
    link.addEventListener("pointerdown", syncLanguageLinks);
    link.addEventListener("contextmenu", syncLanguageLinks);
  });
  if (searchInput) {
    searchInput.addEventListener("input", syncLanguageLinks);
    searchInput.addEventListener("change", syncLanguageLinks);
    window.addEventListener("pageshow", syncLanguageLinks);
    window.addEventListener("popstate", syncLanguageLinks);
    syncLanguageLinks();
  }
  let anchorOffset = 0;
  let selectTocTarget = () => {};

  function writeStorage(key, value) {
    try { window.localStorage.setItem(key, value); return true; } catch (_) { return false; }
  }

  function fragmentTarget(hash) {
    if (!hash || hash === "#") return null;
    const raw = hash.slice(1);
    let id = raw;
    try { id = decodeURIComponent(raw); } catch (_) { /* 畸形百分号仍可作为字面 ID。 */ }
    return document.getElementById(id) || document.getElementById(raw);
  }

  function focusTarget(target) {
    const temporary = !target.hasAttribute("tabindex") && target.tabIndex < 0;
    if (temporary) {
      target.setAttribute("tabindex", "-1");
      target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
    }
    target.focus({ preventScroll: true });
  }

  const header = document.querySelector(".header");
  function updateHeaderOffset() {
    anchorOffset = (header ? header.getBoundingClientRect().height : 0) + 16;
    root.style.setProperty("--anchor-offset", `${anchorOffset}px`);
  }
  updateHeaderOffset();
  window.addEventListener("resize", updateHeaderOffset, { passive: true });
  if (header && "ResizeObserver" in window) new ResizeObserver(updateHeaderOffset).observe(header);

  // 仅增强有效页内锚点；修饰键、下载、新窗口、缺失 ID 与 history 异常均保留原生行为。
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const anchor = event.target.closest?.('a[href^="#"]');
    if (!anchor || anchor.hasAttribute("download") || (anchor.target && anchor.target !== "_self")) return;
    const hash = anchor.getAttribute("href");
    const target = fragmentTarget(hash);
    if (!target || typeof target.scrollIntoView !== "function") return;
    try {
      if (hash === "#top") {
        history.replaceState(history.state, "", location.pathname + location.search);
      } else if (location.hash !== hash) {
        history.pushState(history.state, "", hash);
      }
    } catch (_) { return; }
    event.preventDefault();
    selectTocTarget(target);
    focusTarget(target);
    target.scrollIntoView({ behavior: reducedMotion.matches ? "instant" : "smooth", block: "start" });
  });

  const toggle = document.getElementById("theme-toggle");
  const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
  const validTheme = (value) => ["auto", "light", "dark"].includes(value);
  const defaultTheme = validTheme(settings.defaultTheme) ? settings.defaultTheme : "auto";
  let themePreference = validTheme(root.dataset.themePreference) ? root.dataset.themePreference : defaultTheme;
  let unsavedTheme = false;

  function applyTheme() {
    const resolved = themePreference === "auto" ? (systemTheme.matches ? "dark" : "light") : themePreference;
    root.dataset.themePreference = themePreference;
    root.dataset.theme = resolved;
    if (!toggle) return;
    const label = themePreference === "auto"
      ? (resolved === "dark" ? settings.themeAutoDarkLabel : settings.themeAutoLightLabel)
      : (resolved === "dark" ? settings.themeDarkLabel : settings.themeLightLabel);
    if (label) {
      toggle.setAttribute("aria-label", label);
      toggle.title = label;
    }
  }

  function restoreTheme() {
    // 写入失败时，仍存活的页面保留手动选择；不让 pageshow 用旧持久值撤销它。
    if (settings.themeToggle === "true" && !unsavedTheme) {
      try {
        const saved = window.localStorage.getItem("pref-theme");
        themePreference = validTheme(saved) ? saved : defaultTheme;
      } catch (_) { /* 存储禁用时保留当前页面的偏好。 */ }
    }
    applyTheme();
  }

  if (toggle && settings.themeToggle === "true") {
    toggle.addEventListener("click", () => {
      // 图标表示目标外观：第一次点击就反转当前实际明暗，不经过无视觉变化的自动档。
      const current = themePreference === "auto" ? (systemTheme.matches ? "dark" : "light") : themePreference;
      themePreference = current === "dark" ? "light" : "dark";
      unsavedTheme = !writeStorage("pref-theme", themePreference);
      applyTheme();
    });
  }
  if (systemTheme.addEventListener) systemTheme.addEventListener("change", applyTheme);
  else systemTheme.addListener(applyTheme);
  window.addEventListener("pageshow", restoreTheme);
  window.addEventListener("storage", (event) => {
    if (settings.themeToggle !== "true" || (event.key !== "pref-theme" && event.key !== null)) return;
    // 同步其他标签页的显式选择，但忽略同名 sessionStorage 事件。
    try { if (event.storageArea !== window.localStorage) return; } catch (_) { return; }
    unsavedTheme = false;
    restoreTheme();
  });
  applyTheme();

  const topLink = document.getElementById("top-link");
  if (topLink) {
    let frame = 0;
    const update = () => {
      frame = 0;
      topLink.classList.toggle("hidden", window.scrollY <= window.innerHeight);
    };
    const schedule = () => { if (!frame && !document.hidden) frame = requestAnimationFrame(update); };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    document.addEventListener("visibilitychange", schedule);
    update();
  }

  function legacyCopy(text) {
    const active = document.activeElement;
    const selection = window.getSelection();
    const previous = selection
      ? Array.from({ length: selection.rangeCount }, (_, i) => selection.getRangeAt(i))
      : [];
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.readOnly = true;
    textarea.style.cssText = "position:fixed;inset:0 auto auto 0;opacity:0;pointer-events:none";
    document.body.appendChild(textarea);
    try {
      textarea.select();
      return document.execCommand("copy") === true;
    } finally {
      textarea.remove();
      active?.focus({ preventScroll: true });
      if (selection) {
        selection.removeAllRanges();
        previous.forEach((saved) => selection.addRange(saved));
      }
    }
  }

  function codeText(code) {
    if (!code.querySelector(".ln, .lnt")) return code.textContent;
    const content = code.cloneNode(true);
    content.querySelectorAll(".ln, .lnt").forEach((number) => number.remove());
    return content.textContent;
  }

  async function copyText(text) {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch (_) { /* 权限拒绝时仍尝试用户触发的传统复制。 */ }
    }
    if (!legacyCopy(text)) throw new Error("copy");
  }

  if (settings.codeCopy === "true") {
    document.querySelectorAll("pre > code").forEach((code) => {
      const pre = code.parentElement;
      const cell = code.closest("td");
      if (cell && cell.parentElement.children.length > 1 && cell === cell.parentElement.firstElementChild) return;
      let container = code.closest(".highlight") || pre;
      if (container.querySelector(".copy-code")) return;
      if (container === pre) {
        container = document.createElement("div");
        container.className = "code-block";
        pre.before(container);
        container.appendChild(pre);
      }
      const toolbar = document.createElement("div");
      toolbar.className = "code-toolbar";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "copy-code";
      button.textContent = settings.copyLabel;
      button.setAttribute("aria-live", "polite");
      let resetTimer = 0;
      button.addEventListener("click", async () => {
        clearTimeout(resetTimer);
        const hadFocus = document.activeElement === button;
        button.disabled = true;
        try {
          await copyText(codeText(code));
          button.dataset.state = "success";
          button.textContent = settings.copiedLabel;
          resetTimer = setTimeout(() => {
            button.textContent = settings.copyLabel;
            delete button.dataset.state;
          }, 2000);
        } catch (_) {
          button.dataset.state = "error";
          button.textContent = settings.copyFailedLabel;
        } finally {
          button.disabled = false;
          if (hadFocus && document.activeElement === document.body) button.focus({ preventScroll: true });
        }
      });
      toolbar.appendChild(button);
      container.prepend(toolbar);
    });
  }

  // 仅真正横向溢出的阅读区域进入 Tab 顺序，短代码不保留 Hugo 的默认 tabindex。
  const readingScrollers = [];
  document.querySelectorAll(".md-content table").forEach((table) => {
    if (table.closest(".gist") || table.parentElement.closest("table")) return;
    const scroller = document.createElement("div");
    scroller.className = "reading-scroll";
    table.before(scroller);
    scroller.appendChild(table);
    readingScrollers.push({ element: scroller, label: table.closest(".highlight") ? settings.codeScrollLabel : settings.tableScrollLabel });
  });
  document.querySelectorAll(".md-content pre").forEach((pre) => {
    if (pre.closest(".gist")) return;
    if (pre.closest(".highlight table")) {
      pre.removeAttribute("tabindex");
      return;
    }
    pre.classList.add("reading-scroll");
    readingScrollers.push({ element: pre, label: settings.codeScrollLabel });
  });
  if (readingScrollers.length) {
    let scrollFrame = 0;
    const updateScrollers = () => {
      scrollFrame = 0;
      readingScrollers.forEach(({ element, label }) => {
        const overflowing = element.clientWidth > 0 && element.scrollWidth > element.clientWidth + 1;
        if (overflowing) {
          element.tabIndex = 0;
          element.setAttribute("role", "region");
          element.setAttribute("aria-label", label);
        } else {
          element.removeAttribute("tabindex");
          element.removeAttribute("role");
          element.removeAttribute("aria-label");
        }
      });
    };
    const scheduleScrollers = () => {
      if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScrollers);
    };
    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(scheduleScrollers);
      readingScrollers.forEach(({ element }) => {
        observer.observe(element);
        if (element.firstElementChild) observer.observe(element.firstElementChild);
      });
    }
    window.addEventListener("resize", scheduleScrollers, { passive: true });
    window.addEventListener("pageshow", scheduleScrollers);
    document.fonts?.ready.then(scheduleScrollers);
    updateScrollers();
  }

  // 可见性只在观察器/生命周期事件中检测，不在 scroll 热路径读取布局。
  function observeVisibility(element, callback) {
    let intersects = !("IntersectionObserver" in window);
    let previous;
    const sync = () => {
      const visible = !document.hidden && intersects && element.getClientRects().length > 0 && getComputedStyle(element).visibility !== "hidden";
      if (visible !== previous) { previous = visible; callback(visible); }
    };
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        intersects = entries.some((entry) => entry.isIntersecting);
        sync();
      }).observe(element);
    }
    if ("ResizeObserver" in window) new ResizeObserver(sync).observe(element);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("resize", sync, { passive: true });
    sync();
  }

  function initToc() {
    const details = document.querySelector(".toc-right .toc-details");
    const content = document.querySelector(".post-content");
    if (!details || !content) return;
    const inner = details.querySelector(".toc-inner");
    // 桌面三栏：目录高度跟随左栏个人卡，超出部分留在目录内部滚动。
    const sidebarColumn = details.closest(".toc-right");
    const sidebarCard = document.querySelector(".sidebar-profile-inner");
    let sidebarFrame = 0;
    function syncSidebarMaxHeight() {
      sidebarFrame = 0;
      if (!sidebarColumn) return;
      if (!desktop.matches || !sidebarCard) { sidebarColumn.style.removeProperty("--toc-max-h"); return; }
      const limit = Math.min(
        Math.round(sidebarCard.getBoundingClientRect().height),
        Math.round(root.clientHeight - anchorOffset - 16)
      );
      if (limit > 160) sidebarColumn.style.setProperty("--toc-max-h", `${limit}px`);
      else sidebarColumn.style.removeProperty("--toc-max-h");
    }
    function scheduleSidebarMaxHeight() { if (!sidebarFrame) sidebarFrame = requestAnimationFrame(syncSidebarMaxHeight); }
    scheduleSidebarMaxHeight();
    if (sidebarCard && "ResizeObserver" in window) new ResizeObserver(scheduleSidebarMaxHeight).observe(sidebarCard);
    desktop.addEventListener("change", scheduleSidebarMaxHeight);
    // 只改窗口高度时卡片与断点都不变，需靠 resize 让视口钳制项保持有效。
    window.addEventListener("resize", scheduleSidebarMaxHeight, { passive: true });
    if (document.fonts) document.fonts.ready.then(scheduleSidebarMaxHeight);
    const linksByHeading = new Map();
    details.querySelectorAll('a[href^="#"]').forEach((link) => {
      const heading = fragmentTarget(link.getAttribute("href"));
      if (heading && content.contains(heading) && !linksByHeading.has(heading)) linksByHeading.set(heading, link);
    });
    const pairs = Array.from(content.querySelectorAll("h1[id], h2[id], h3[id], h4[id], h5[id], h6[id]"))
      .filter((heading) => linksByHeading.has(heading))
      .map((heading) => ({ heading, link: linksByHeading.get(heading) }));
    if (!pairs.length) return;
    let offsets = [];
    let contentEnd = 0;
    let pageEnd = 0;
    let dirty = true;
    let visible = false;
    let running = false;
    let frame = 0;
    let active = null;
    let revealActive = false;
    let selected = null;
    let settledAt = null;
    let settleTimer = 0;

    function setActive(next) {
      if (next !== active) {
        if (active) { active.classList.remove("active"); active.removeAttribute("aria-current"); }
        next.classList.add("active");
        next.setAttribute("aria-current", "location");
        active = next;
        revealActive = true;
      }
      if (!running || !revealActive) return;
      revealActive = false;
      // 只滚动目录容器，不用 scrollIntoView 带动正文。
      const bounds = inner.getBoundingClientRect();
      const linkBounds = next.getBoundingClientRect();
      const band = bounds.height * 0.25;
      if (linkBounds.top < bounds.top + band) inner.scrollTop -= (bounds.top + band) - linkBounds.top;
      else if (linkBounds.bottom > bounds.bottom - band) inner.scrollTop += linkBounds.bottom - (bounds.bottom - band);
    }

    function update() {
      frame = 0;
      if (!running || document.hidden || !details.open) return;
      if (dirty) {
        const scrollY = window.scrollY;
        offsets = pairs.map((pair) => ({ ...pair, top: pair.heading.getBoundingClientRect().top + scrollY }));
        offsets.sort((a, b) => a.top - b.top);
        contentEnd = content.getBoundingClientRect().bottom + scrollY;
        pageEnd = (document.scrollingElement || root).scrollHeight;
        dirty = false;
      }
      // 显式选择优先：末尾两个标题可能只能滚到同一位置，不能据此覆盖用户选择。
      let next = selected;
      if (!next) {
        const viewport = root.clientHeight;
        const atEnd = pageEnd > viewport + 2 && window.scrollY > 2
          && window.scrollY + viewport >= Math.min(contentEnd, pageEnd) - 2;
        if (atEnd) {
          next = offsets[offsets.length - 1].link;
        } else {
          // 平常滚动仍按标题越过固定页头的顺序，O(log n) 查询缓存。
          const threshold = window.scrollY + anchorOffset + 8;
          let low = 0;
          let high = offsets.length;
          while (low < high) {
            const middle = (low + high) >>> 1;
            if (offsets[middle].top <= threshold) low = middle + 1;
            else high = middle;
          }
          next = offsets[Math.max(0, low - 1)].link;
        }
      }
      setActive(next);
    }
    function schedule() { if (running && !frame) frame = requestAnimationFrame(update); }
    function invalidate() { dirty = true; schedule(); }
    function sync() {
      running = visible && details.open && !document.hidden;
      if (running) { revealActive = true; invalidate(); }
      else if (frame) { cancelAnimationFrame(frame); frame = 0; }
    }

    function rememberSelection() {
      try {
        const state = history.state && typeof history.state === "object" ? { ...history.state } : {};
        state.vitraToc = selected ? { hash: location.hash, target: selected.getAttribute("href"), y: window.scrollY } : null;
        history.replaceState(state, "");
      } catch (_) { /* 历史状态不可写时，刷新仍按实际阅读位置高亮。 */ }
    }
    function settleSelection() {
      if (selected) { settledAt = window.scrollY; rememberSelection(); }
    }
    function waitForScroll() {
      clearTimeout(settleTimer);
      // 兼容没有 scrollend 的浏览器；仅记录停稳位置，不按超时取消选中。
      settleTimer = setTimeout(settleSelection, 180);
    }
    function releaseSelection(persist = true) {
      selected = null;
      settledAt = null;
      clearTimeout(settleTimer);
      if (persist) rememberSelection();
      schedule();
    }
    function restoreSelection() {
      const saved = history.state?.vitraToc;
      releaseSelection(false);
      // 只恢复与浏览器实际位置吻合的显式选择，不将 URL 中的旧锚点当作阅读位置。
      if (saved && saved.hash === location.hash && Number.isFinite(saved.y) && Math.abs(saved.y - window.scrollY) <= 2) {
        selected = linksByHeading.get(fragmentTarget(saved.target)) || null;
        if (selected) { settledAt = window.scrollY; setActive(selected); }
      }
      invalidate();
    }
    selectTocTarget = (heading) => {
      clearTimeout(settleTimer);
      selected = linksByHeading.get(heading) || null;
      settledAt = null;
      if (selected) { setActive(selected); waitForScroll(); }
      else schedule();
    };
    function syncHash() { selectTocTarget(fragmentTarget(location.hash)); invalidate(); }
    function onScroll() {
      // 平滑跳转停止后，拖动滚动条或其他位置变更也恢复自动跟随。
      if (selected && settledAt !== null && Math.abs(window.scrollY - settledAt) > 2) releaseSelection();
      if (selected) waitForScroll();
      schedule();
    }
    function pageScrollIntent(target, delta) {
      if (!selected || !delta) return;
      // 在目录、代码块等内部滚动不等同于滚动正文。
      for (let el = target instanceof Element ? target : null; el && el !== document.body && el !== root; el = el.parentElement) {
        if (el === inner) return;
        if (el.scrollHeight <= el.clientHeight + 2) continue;
        const style = getComputedStyle(el);
        if (!/auto|scroll/.test(style.overflowY)) continue;
        if ((delta < 0 && el.scrollTop > 0) || (delta > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1)
          || /contain|none/.test(style.overscrollBehaviorY)) return;
      }
      // 页底继续向下滚可能没有 scroll 事件，也应立即恢复末节高亮。
      releaseSelection();
    }
    document.addEventListener("wheel", (event) => {
      if (!event.defaultPrevented && !event.ctrlKey && Math.abs(event.deltaY) >= Math.abs(event.deltaX)) pageScrollIntent(event.target, event.deltaY);
    }, { passive: true });
    let touchY = null;
    document.addEventListener("touchstart", (event) => { touchY = event.touches.length === 1 ? event.touches[0].clientY : null; }, { passive: true });
    document.addEventListener("touchmove", (event) => {
      if (event.defaultPrevented || touchY === null || event.touches.length !== 1) return;
      const delta = touchY - event.touches[0].clientY;
      if (Math.abs(delta) > 6) pageScrollIntent(event.target, delta);
    }, { passive: true });
    document.addEventListener("keydown", (event) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey
        || event.target.closest?.('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) return;
      if (event.key === " " && event.target.closest?.('button, summary, a[href], [role="button"]')) return;
      const delta = ["ArrowUp", "PageUp", "Home"].includes(event.key) || (event.key === " " && event.shiftKey) ? -1
        : ["ArrowDown", "PageDown", "End", " "].includes(event.key) ? 1 : 0;
      pageScrollIntent(event.target, delta);
    });

    function applyBreakpoint() { details.open = desktop.matches; sync(); }
    applyBreakpoint();
    desktop.addEventListener("change", applyBreakpoint);
    details.addEventListener("toggle", sync);
    observeVisibility(details, (value) => { visible = value; sync(); });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("scrollend", (event) => { if (event.target === document) settleSelection(); });
    window.addEventListener("resize", invalidate, { passive: true });
    const navigation = performance.getEntriesByType?.("navigation")[0];
    const restoringPage = navigation && navigation.type !== "navigate";
    let historyHash = null;
    window.addEventListener("load", () => { if (restoringPage) requestAnimationFrame(restoreSelection); else invalidate(); });
    window.addEventListener("pageshow", (event) => { if (event.persisted || restoringPage) requestAnimationFrame(restoreSelection); });
    window.addEventListener("pagehide", rememberSelection);
    window.addEventListener("hashchange", () => {
      if (historyHash === location.hash) { historyHash = null; return; }
      historyHash = null;
      syncHash();
    });
    window.addEventListener("popstate", () => {
      historyHash = location.hash;
      releaseSelection(false);
      requestAnimationFrame(restoreSelection);
    });
    content.addEventListener("load", invalidate, true);
    content.addEventListener("toggle", invalidate, true);
    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(invalidate);
      observer.observe(content.closest(".post-single") || content);
      observer.observe(root);
      if (header) observer.observe(header);
    }
    if (document.fonts) document.fonts.ready.then(invalidate);
    if (!restoringPage) syncHash();
    else invalidate();
  }
  initToc();

  function initQuote() {
    const quote = document.getElementById("vitra-quote");
    if (!quote) return;
    const text = quote.querySelector("[data-quote-text]");
    const source = quote.querySelector("[data-quote-source]");
    const button = quote.querySelector("[data-quote-refresh]");
    const status = quote.querySelector("[data-quote-status]");
    if (!text || !source || !button || !status) return;
    const labels = quote.dataset;
    if (labels.quoteRemote === "false") { quote.dataset.state = "local"; return; }
    const provider = labels.quoteProvider || "hitokoto";
    let url;
    try {
      if (!["hitokoto", "adviceslip"].includes(provider)) throw new Error("quote provider");
      url = new URL(labels.quoteUrl, location.href);
      if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw new Error("quote URL");
    } catch (_) {
      quote.dataset.state = "error";
      status.textContent = labels.errorLabel;
      return;
    }
    const requestedInterval = Number(labels.quoteInterval);
    const interval = Number.isFinite(requestedInterval) && requestedInterval > 0
      ? Math.min(Math.max(10, requestedInterval) * 1000, 2147483647) : 0;
    // Advice Slip 的服务端缓存为 2 秒；不绕过缓存，也不立即重试相同内容。
    const cooldown = provider === "adviceslip" ? 2100 : 0;
    let availableAt = 0;
    let buttonTimer = 0;
    let visible = false;
    let pageActive = true;
    let attempted = false;
    let request = null;
    let pausedRequest = false;
    let timer = 0;
    const isActive = () => visible && pageActive && !document.hidden;
    const clearTimer = () => { clearTimeout(timer); timer = 0; };
    function updateButton() {
      clearTimeout(buttonTimer);
      buttonTimer = 0;
      const remaining = Math.max(0, availableAt - Date.now());
      button.disabled = Boolean(request) || remaining > 0;
      if (!request && remaining > 0 && isActive()) buttonTimer = setTimeout(updateButton, remaining);
    }
    function scheduleNext() {
      clearTimer();
      if (interval && isActive() && !request) timer = setTimeout(refresh, Math.max(interval, availableAt - Date.now()));
    }
    function parseQuote(data) {
      const content = provider === "adviceslip" ? data?.slip?.advice : data?.hitokoto;
      if (typeof content !== "string" || !content.trim() || content.length > 2000) throw new Error("quote content");
      // Advice Slip 没有作者字段，服务名称是来源，不伪造名人署名。
      const attribution = provider === "adviceslip" ? "Advice Slip" : [data.from_who, data.from]
        .filter((value) => typeof value === "string" && value.trim())
        .map((value) => value.trim().slice(0, 120)).join(" · ") || labels.sourceFallback;
      return { text: content.trim(), source: attribution };
    }
    async function refresh() {
      if (request || !isActive()) return;
      clearTimer();
      const remaining = availableAt - Date.now();
      if (remaining > 0) { timer = setTimeout(refresh, remaining); return; }
      attempted = true;
      const controller = new AbortController();
      request = controller;
      pausedRequest = false;
      const previousState = quote.dataset.state;
      const previousStatus = status.textContent;
      const previousText = text.textContent.trim();
      const timeout = setTimeout(() => controller.abort(), 5000);
      quote.dataset.state = "loading";
      quote.setAttribute("aria-busy", "true");
      updateButton();
      status.textContent = labels.loadingLabel;
      try {
        // 仅请求 JSON，不发送 Cookie 或完整页面 Referer，不执行远端脚本。
        let entry;
        const attempts = provider === "adviceslip" ? 1 : 2;
        for (let attempt = 0; attempt < attempts; attempt++) {
          const response = await fetch(url.href, {
            signal: controller.signal, cache: "no-store", credentials: "omit",
            referrerPolicy: "no-referrer", headers: { Accept: "application/json" },
          });
          if (!response.ok) throw new Error("quote response");
          entry = parseQuote(await response.json());
          if (entry.text !== previousText) break;
        }
        if (controller.signal.aborted) throw new Error("quote aborted");
        text.textContent = entry.text;
        source.textContent = entry.source;
        quote.dataset.state = entry.text === previousText ? "unchanged" : "success";
        status.textContent = entry.text === previousText
          ? (labels.unchangedLabel || labels.updatedLabel) : labels.updatedLabel;
      } catch (_) {
        if (pausedRequest && controller.signal.aborted) {
          // 隐藏/离开页面造成的取消不是服务故障，回来后再完成首次更新。
          attempted = false;
          quote.dataset.state = previousState;
          status.textContent = previousStatus;
        } else {
          quote.dataset.state = "error";
          status.textContent = labels.errorLabel;
        }
      } finally {
        clearTimeout(timeout);
        request = null;
        if (!pausedRequest) availableAt = Date.now() + cooldown;
        updateButton();
        quote.setAttribute("aria-busy", "false");
        if (isActive() && !attempted) refresh();
        else scheduleNext();
      }
    }
    function sync() {
      updateButton();
      if (!isActive()) {
        clearTimer();
        if (request) { pausedRequest = true; request.abort(); }
      }
      else if (!attempted) refresh();
      else scheduleNext();
    }
    button.hidden = false;
    button.addEventListener("click", refresh);
    observeVisibility(quote, (value) => { visible = value; sync(); });
    window.addEventListener("pagehide", () => { pageActive = false; sync(); });
    window.addEventListener("pageshow", () => { pageActive = true; sync(); });
  }
  initQuote();

  const greeting = document.getElementById("time-greeting");
  if (greeting) {
    const text = greeting.querySelector(".time-greeting-text");
    const icon = greeting.querySelector(".time-greeting-icon");
    let timer = 0;
    const update = () => {
      const hour = new Date().getHours();
      const period = hour >= 5 && hour < 12 ? "morning" : hour >= 12 && hour < 18 ? "afternoon" : "evening";
      if (text && text.textContent !== greeting.dataset[period]) text.textContent = greeting.dataset[period];
      if (icon) icon.dataset.period = period;
    };
    observeVisibility(greeting, (visible) => {
      clearInterval(timer);
      timer = 0;
      if (visible) { update(); timer = setInterval(update, 60000); }
    });
  }

  const runtime = document.getElementById("site-runtime");
  if (runtime) {
    const widget = runtime.closest(".runtime-widget");
    const status = widget?.querySelector("[data-runtime-status]");
    const labels = widget?.dataset || {};
    const startText = (runtime.dataset.start || "").trim();
    const start = Date.parse(startText);
    const units = ["days", "hours", "minutes", "seconds"].map((unit) => runtime.querySelector(`[data-unit="${unit}"]`));
    const setState = (state) => {
      if (widget) widget.dataset.state = state;
      if (status && status.textContent !== labels[`${state}Label`]) status.textContent = labels[`${state}Label`] || "";
    };
    if (!startText || !Number.isFinite(start)) {
      setState(startText ? "invalid" : "empty");
    } else {
      runtime.title = new Date(start).toLocaleString(root.lang || undefined);
      let timer = 0;
      const update = () => {
        if (Date.now() < start) {
          setState("future");
          units.forEach((node) => { if (node) node.textContent = "--"; });
          return;
        }
        setState("running");
        const elapsed = Math.floor((Date.now() - start) / 1000);
        const values = [Math.floor(elapsed / 86400), Math.floor(elapsed / 3600) % 24, Math.floor(elapsed / 60) % 60, elapsed % 60];
        units.forEach((node, i) => {
          const value = i ? String(values[i]).padStart(2, "0") : String(values[i]);
          if (node && node.textContent !== value) node.textContent = value;
        });
      };
      observeVisibility(runtime, (visible) => {
        clearInterval(timer);
        timer = 0;
        if (visible) { update(); timer = setInterval(update, 1000); }
      });
    }
  }
})();
