// 搜索配置、文案由模板提供；索引与查询只作为文本处理。
import { createSearchEngine, normalize } from "./search-worker.js";

(() => {
  const component = document.getElementById("searchComponent");
  if (!component) return;

  const input = component.querySelector("#searchInput");
  const form = component.querySelector("#searchbox");
  const resultsList = component.querySelector("#searchResults");
  const resultsWrapper = component.querySelector("#searchResultsWrapper");
  const initial = component.querySelector("#searchInitial");
  const status = component.querySelector("#searchStatus");
  const retry = component.querySelector("#searchRetry");
  const clear = component.querySelector("#searchClear");
  const emptyHelp = component.querySelector("#searchEmptyHelp");
  if (!input || !form || !resultsList || !resultsWrapper || !initial || !status || !retry) return;

  const messages = component.dataset;
  const format = (template, values = {}) =>
    (template || "").replace(/\{(query|count)\}/g, (_, key) => String(values[key] ?? ""));
  const queryValue = () => normalize(input.value);
  const config = { indexUrl: messages.indexUrl, baseURL: window.location.href, fuseOptions: messages.fuseOptions };
  let timer;
  let composing = false;
  let links = [];
  let requestId = 0;
  let pendingRestore;
  let mainEngine;
  let worker;
  let workerReady = false;
  let workerDisabled = !messages.workerUrl || typeof Worker === "undefined";
  let workerTimeout;
  let workerJob;

  const cancelSearch = () => {
    window.clearTimeout(timer);
    timer = undefined;
  };

  const safePermalink = (value) => {
    if (typeof value !== "string" || !value.trim()) return null;
    try {
      const url = new URL(value, window.location.href);
      return ["http:", "https:"].includes(url.protocol) ? url.href : null;
    } catch {
      return null;
    }
  };

  const appendHighlighted = (element, text, ranges) => {
    let cursor = 0;
    for (const [from, to] of ranges) {
      const start = Math.max(cursor, from);
      const end = Math.min(text.length, to);
      if (end <= start) continue;
      element.appendChild(document.createTextNode(text.slice(cursor, start)));
      const mark = document.createElement("mark");
      mark.textContent = text.slice(start, end);
      element.appendChild(mark);
      cursor = end;
    }
    element.appendChild(document.createTextNode(text.slice(cursor)));
  };

  const createResult = (result) => {
    const item = result.item;
    const li = document.createElement("li");
    li.className = "search-result";
    const link = document.createElement("a");
    link.className = "search-result-link";
    link.href = safePermalink(item.permalink);
    const title = document.createElement("span");
    title.className = "search-result-title";
    appendHighlighted(title, item.title, result.titleRanges);
    link.appendChild(title);
    const preview = result.preview;
    if (preview.text) {
      const summary = document.createElement("span");
      summary.className = "search-result-summary";
      appendHighlighted(summary, preview.text, preview.ranges);
      link.appendChild(summary);
    }
    const meta = document.createElement("span");
    meta.className = "search-result-meta";
    if (/^\d{4}-\d{2}-\d{2}$/.test(item.date || "")) {
      const date = document.createElement("time");
      date.className = "search-result-date";
      date.dateTime = item.date;
      date.textContent = item.date;
      meta.appendChild(date);
    }
    for (const term of result.taxonomy) {
      const label = document.createElement("span");
      label.className = "search-result-taxonomy";
      appendHighlighted(label, term.value, term.ranges);
      meta.appendChild(label);
    }
    if (meta.childNodes.length) link.appendChild(meta);
    li.appendChild(link);
    return li;
  };

  // 只替换当前历史项，输入不产生一串后退记录；不使用本地存储记录搜索。
  const syncURL = (position) => {
    try {
      const url = new URL(window.location.href);
      const query = queryValue();
      const changed = (url.searchParams.get("q") || "") !== query;
      if (query) url.searchParams.set("q", query);
      else url.searchParams.delete("q");
      const state = history.state && typeof history.state === "object" ? { ...history.state } : {};
      if (changed) delete state.vitraSearch;
      if (position) state.vitraSearch = { query, ...position };
      if (changed || position) history.replaceState(state, "", url.href);
    } catch {
      // 浏览器禁用 History API 时，搜索本身仍可继续使用。
    }
  };

  const savePosition = () => {
    const active = document.activeElement;
    syncURL({ scrollY: window.scrollY, href: links.includes(active) ? active.href : "" });
  };

  const restorePosition = () => {
    if (!pendingRestore) return;
    const saved = pendingRestore;
    pendingRestore = undefined;
    if (saved.query !== queryValue()) return;
    window.requestAnimationFrame(() => {
      if (composing || saved.query !== queryValue()) return;
      const link = links.find((entry) => entry.href === saved.href);
      if (link) link.focus({ preventScroll: true });
      if (Number.isFinite(saved.scrollY)) window.scrollTo({ top: saved.scrollY, behavior: "instant" });
    });
  };

  const render = (state, results = [], hasMore = false) => {
    const query = queryValue();
    const keepResults = state === "loading" && Boolean(query) && links.length > 0;
    component.dataset.searchState = state;
    resultsWrapper.setAttribute("aria-busy", String(state === "loading"));
    initial.hidden = Boolean(query);
    resultsWrapper.hidden = state !== "results" && !keepResults;
    retry.hidden = state !== "error";
    if (clear) clear.hidden = !input.value;
    if (emptyHelp) emptyHelp.hidden = state !== "empty" && state !== "error";
    if (!keepResults) {
      if (resultsList.contains(document.activeElement)) input.focus({ preventScroll: true });
      const fragment = document.createDocumentFragment();
      for (const result of results) fragment.appendChild(createResult(result));
      resultsList.replaceChildren(fragment);
      links = Array.from(resultsList.querySelectorAll(".search-result-link"));
    }
    const templates = {
      initial: messages.searchInitial,
      loading: messages.searchLoading,
      results: hasMore ? messages.searchLimited : messages.searchCount,
      empty: messages.searchEmpty,
      error: messages.searchError,
    };
    status.textContent = format(templates[state], { query, count: results.length });
  };

  const isCurrent = (id, query) => id === requestId && !composing && Boolean(query) && query === queryValue();
  const showResults = (response, id, query) => {
    if (!isCurrent(id, query)) return;
    const results = response.results.filter((result) => safePermalink(result.item.permalink));
    render(results.length ? "results" : "empty", results, response.hasMore);
    restorePosition();
  };
  const showError = (id, query) => {
    if (!isCurrent(id, query)) return;
    render("error");
  };

  const searchOnMain = async (id, query) => {
    try {
      if (!mainEngine) mainEngine = createSearchEngine(config);
      await mainEngine.load();
      // 下载期间可切换查询；旧任务不再执行全文搜索或覆盖清空/IME 状态。
      if (isCurrent(id, query)) showResults(mainEngine.search(query), id, query);
    } catch {
      showError(id, query);
    }
  };

  const fallback = () => {
    if (workerDisabled) return;
    workerDisabled = true;
    workerReady = false;
    window.clearTimeout(workerTimeout);
    if (worker) worker.terminate();
    worker = undefined;
    workerJob = undefined;
    // 仅运行能力失败才自动降级；清空后不因异步错误重新下载索引。
    if (!composing && queryValue()) performSearch();
  };

  const postWorkerQuery = () => {
    if (!workerReady || !workerJob || !isCurrent(workerJob.id, workerJob.query)) return;
    try {
      worker.postMessage({ type: "search", ...workerJob, config });
    } catch {
      fallback();
    }
  };

  const searchInWorker = (id, query) => {
    workerJob = { id, query };
    if (worker) {
      postWorkerQuery();
      return;
    }
    try {
      const url = safePermalink(messages.workerUrl);
      if (!url) throw new Error("Invalid search worker URL");
      worker = new Worker(url);
      // CSP/脚本加载失败通常触发 error；无 ready 的启动失败也不能一直停在加载中。
      workerTimeout = window.setTimeout(fallback, 10000);
      worker.onerror = (event) => { event.preventDefault(); fallback(); };
      worker.onmessageerror = fallback;
      worker.onmessage = ({ data }) => {
        try {
          if (data.type === "ready") {
            window.clearTimeout(workerTimeout);
            workerReady = true;
            postWorkerQuery();
          } else if (data.type === "results") {
            showResults(data, data.id, workerJob?.query);
          } else if (data.type === "error") {
            if (data.retryable) showError(data.id, workerJob?.query);
            else fallback();
          } else {
            fallback();
          }
        } catch {
          fallback();
        }
      };
    } catch {
      fallback();
    }
  };

  const performSearch = () => {
    cancelSearch();
    if (composing) return;
    syncURL();
    const query = queryValue();
    const id = ++requestId;
    if (!query) {
      workerJob = undefined;
      render("initial");
      restorePosition();
      return;
    }
    render("loading");
    if (workerDisabled) searchOnMain(id, query);
    else searchInWorker(id, query);
  };

  const scheduleSearch = () => {
    cancelSearch();
    ++requestId;
    pendingRestore = undefined;
    syncURL();
    if (!queryValue()) {
      performSearch();
      return;
    }
    // 输入时立即使旧响应失效；防抖期间保留已有结果，首次查询才启动后端。
    component.dataset.searchState = "loading";
    resultsWrapper.setAttribute("aria-busy", "true");
    initial.hidden = true;
    if (clear) clear.hidden = !input.value;
    if (emptyHelp) emptyHelp.hidden = true;
    timer = window.setTimeout(performSearch, 150);
  };

  const clearSearch = () => {
    cancelSearch();
    pendingRestore = undefined;
    input.value = "";
    input.focus({ preventScroll: true });
    performSearch();
  };

  input.addEventListener("compositionstart", () => {
    composing = true;
    ++requestId;
    cancelSearch();
  });
  input.addEventListener("compositionend", () => {
    composing = false;
    scheduleSearch();
  });
  input.addEventListener("input", (event) => {
    if (!composing && !event.isComposing) scheduleSearch();
  });
  input.addEventListener("search", () => {
    if (!composing) performSearch();
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (composing) return;
    input.focus({ preventScroll: true });
    performSearch();
  });
  retry.addEventListener("click", () => {
    input.focus({ preventScroll: true });
    performSearch();
  });
  if (clear) clear.addEventListener("click", clearSearch);
  resultsList.addEventListener("click", savePosition);
  window.addEventListener("pagehide", savePosition);

  // 只监听组件内事件，保留中文输入法与其它站点快捷键。
  component.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.isComposing || composing || event.keyCode === 229) return;
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const active = document.activeElement;
    if (!component.contains(active)) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      clearSearch();
      return;
    }
    if (event.key === "Enter" && active === input) {
      event.preventDefault();
      performSearch();
      return;
    }
    if (event.shiftKey || (event.key !== "ArrowDown" && event.key !== "ArrowUp")) return;
    if (timer && active === input) performSearch();
    if (!links.length) return;
    const index = links.indexOf(active);
    if (active !== input && index === -1) return;
    event.preventDefault();
    const next = event.key === "ArrowDown" ? index + 1 : index - 1;
    if (active === input) {
      links[event.key === "ArrowDown" ? 0 : links.length - 1].focus();
    } else {
      (links[next] || input).focus();
    }
  });

  const readURL = () => (new URLSearchParams(window.location.search).get("q") || "")
    .slice(0, input.maxLength > 0 ? input.maxLength : 64);
  window.addEventListener("popstate", () => {
    composing = false;
    input.value = readURL();
    pendingRestore = history.state?.vitraSearch;
    performSearch();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted && !composing) {
      pendingRestore = history.state?.vitraSearch;
      performSearch();
    }
  });

  if (!input.value) input.value = readURL();
  pendingRestore = history.state?.vitraSearch;
  performSearch();
})();
