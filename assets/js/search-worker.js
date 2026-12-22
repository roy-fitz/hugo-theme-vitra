// 由 Hugo 分别打入 Worker 与主线程降级包；全文处理保持同一实现。
export const normalize = (value) => typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
const terms = (value) => (Array.isArray(value) ? value : [value]).map(normalize).filter(Boolean);

export const createSearchEngine = ({ indexUrl, baseURL, fuseOptions }) => {
  let fuse;
  let loading;
  let limit = 50;
  let caseSensitive = false;

  const buildOptions = () => {
    const configured = JSON.parse(fuseOptions || "{}");
    const options = {};
    for (const [key, value] of Object.entries(configured || {})) options[key.toLowerCase()] = value;
    const requestedLimit = Number(options.limit);
    limit = Number.isSafeInteger(requestedLimit) && requestedLimit > 0 ? requestedLimit : 50;
    caseSensitive = options.iscasesensitive ?? false;
    return {
      isCaseSensitive: caseSensitive,
      includeScore: options.includescore ?? false,
      includeMatches: true,
      minMatchCharLength: options.minmatchcharlength ?? 1,
      shouldSort: options.shouldsort ?? true,
      findAllMatches: options.findallmatches ?? false,
      keys: options.keys ?? [
        { name: "title", weight: 0.4 },
        { name: "tags", weight: 0.2 },
        { name: "categories", weight: 0.15 },
        { name: "summary", weight: 0.15 },
        { name: "content", weight: 0.1 },
      ],
      location: options.location ?? 0,
      threshold: options.threshold ?? 0.4,
      distance: options.distance ?? 100,
      ignoreLocation: options.ignorelocation ?? true,
    };
  };

  const safePermalink = (value) => {
    if (typeof value !== "string" || !value.trim()) return null;
    try {
      const url = new URL(value, baseURL);
      return ["http:", "https:"].includes(url.protocol) ? url.href : null;
    } catch {
      return null;
    }
  };

  const load = () => {
    if (fuse) return Promise.resolve();
    // 输入变化与重复提交共享同一次下载；失败后清除 Promise，允许重试。
    if (loading) return loading;
    loading = (async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000);
      let data;
      try {
        if (!indexUrl) throw new Error("Missing search index URL");
        const url = safePermalink(indexUrl);
        if (!url) throw new Error("Invalid search index URL");
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error(`Search index HTTP ${response.status}`);
        data = await response.json();
        if (!Array.isArray(data)) throw new Error("Invalid search index");
      } catch (error) {
        // 网络/数据失败留在当前后端等待用户重试，不再自动重复下载。
        const failure = new Error("Search index unavailable", { cause: error });
        failure.searchIndexError = true;
        throw failure;
      } finally {
        clearTimeout(timeout);
      }
      const documents = [];
      for (const item of data) {
        if (!item || typeof item.title !== "string") continue;
        const permalink = safePermalink(item.permalink);
        if (!permalink) continue;
        documents.push({
          ...item, permalink,
          title: normalize(item.title),
          content: normalize(item.content),
          summary: normalize(item.summary),
          tags: terms(item.tags),
          categories: terms(item.categories),
        });
      }
      fuse = new Fuse(documents, buildOptions());
    })().finally(() => { loading = undefined; });
    return loading;
  };

  const exactRanges = (text, query) => {
    if (!query) return [];
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(escaped, caseSensitive ? "gu" : "giu");
    const ranges = [];
    for (const match of text.matchAll(pattern)) {
      ranges.push([match.index, match.index + match[0].length]);
      if (ranges.length === 256) break;
    }
    return ranges;
  };

  const matchRanges = (text, query, matches = []) => {
    const exact = exactRanges(text, query);
    if (exact.length) return exact;
    const qlen = Array.from(query).length; const minimum = qlen === 1 ? 1 : Math.max(3, Math.ceil(qlen / 2));
    return matches.flatMap((match) => match.indices || [])
      .filter(([start, end]) => end - start + 1 >= minimum && start >= 0 && end < text.length)
      .map(([start, end]) => [start, end + 1])
      .sort((a, b) => a[0] - b[0]);
  };

  const fieldMatches = (result, key, value) => (result.matches || [])
    .filter((match) => match.key === key && (value === undefined || match.value === value));

  const excerpt = (result, query) => {
    const item = result.item;
    let key = item.summary ? "summary" : "content";
    if (exactRanges(item.content, query).length) key = "content";
    else if (exactRanges(item.summary, query).length) key = "summary";
    else if (fieldMatches(result, "content").length) key = "content";
    const source = item[key];
    const ranges = matchRanges(source, query, fieldMatches(result, key));
    const anchor = ranges.reduce((best, range) =>
      !best || range[1] - range[0] > best[1] - best[0] ? range : best, null);
    let start = anchor ? Math.max(0, anchor[0] - 55) : 0;
    if (start > 0 && /[\uDC00-\uDFFF]/.test(source[start])) start -= 1;
    const text = Array.from(source.slice(start, start + 360)).slice(0, 180).join("");
    const prefix = start > 0 ? "…" : "";
    const end = start + text.length;
    return {
      text: prefix + text + (end < source.length ? "…" : ""),
      ranges: ranges.filter(([a, b]) => b > start && a < end)
        .map(([a, b]) => [Math.max(a, start) - start + prefix.length, Math.min(b, end) - start + prefix.length]),
    };
  };

  const present = (result, query) => {
    const item = result.item;
    const taxonomy = [];
    for (const key of ["categories", "tags"]) {
      for (const value of item[key]) {
        if (taxonomy.some((term) => term.value === value)) continue;
        taxonomy.push({ value, ranges: matchRanges(value, query, fieldMatches(result, key, value)) });
      }
    }
    taxonomy.sort((a, b) => Number(Boolean(b.ranges.length)) - Number(Boolean(a.ranges.length)));
    // 不传正文、原始 matches（含全文 value）或额外索引字段给主线程。
    return {
      item: { title: item.title, permalink: item.permalink, date: item.date },
      titleRanges: matchRanges(item.title, query, fieldMatches(result, "title")),
      preview: excerpt(result, query),
      taxonomy: taxonomy.slice(0, 3),
    };
  };

  const search = (query) => {
    if (!query) return { results: [], hasMore: false };
    // limit + 1 仅用于截断判断，不计算或宣称完整命中总数。
    const results = fuse.search(query, { limit: limit + 1 });
    return { results: results.slice(0, limit).map((result) => present(result, query)), hasMore: results.length > limit };
  };
  return { load, search };
};

// 经典 Worker 的 Fuse 来自模板拼接；主线程导入此模块时不安装消息处理器。
if (typeof window === "undefined" && typeof self !== "undefined") {
  let engine;
  let latest;
  let running = false;
  let scheduled;
  const run = async () => {
    scheduled = undefined;
    if (running || !latest) return;
    running = true;
    let job;
    try {
      await engine.load();
      job = latest;
      latest = undefined;
      const response = engine.search(job.query);
      self.postMessage({ type: "results", id: job.id, ...response });
    } catch (error) {
      job = job || latest;
      latest = undefined;
      self.postMessage({ type: "error", id: job?.id, retryable: error.searchIndexError === true });
    } finally {
      running = false;
      if (latest) scheduled = setTimeout(run, 0);
    }
  };
  self.onmessage = ({ data }) => {
    if (data?.type !== "search" || !data.query) return;
    if (!engine) engine = createSearchEngine(data.config);
    latest = { id: data.id, query: data.query };
    if (!running && scheduled === undefined) scheduled = setTimeout(run, 0);
  };
  self.postMessage({ type: "ready" });
}
