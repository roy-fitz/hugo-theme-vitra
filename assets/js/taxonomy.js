(function () {
  "use strict";

  const indexRoot = document.querySelector("[data-taxonomy-index]");
  const termRoot = document.querySelector("[data-term-page]");
  if (!indexRoot && !termRoot) return;

  // One collator for both pinyin grouping and sorting; filtering works without Intl.
  let collator = null;
  if (indexRoot && typeof Intl !== "undefined" && Intl.Collator) {
    try {
      if (Intl.Collator.supportedLocalesOf(["zh"]).length) {
        collator = new Intl.Collator("zh-u-co-pinyin", {
          numeric: true,
          sensitivity: "base",
        });
      }
    } catch (_) {
      // Keep the server-rendered A-Z/# grouping if pinyin collation is unavailable.
    }
  }

  // Boundaries approximate single-character pinyin; polyphonic names follow ICU.
  const initials = [
    ["A", "吖"], ["B", "八"], ["C", "嚓"], ["D", "咑"],
    ["E", "婀"], ["F", "发"], ["G", "旮"], ["H", "哈"],
    ["J", "机"], ["K", "咔"], ["L", "垃"], ["M", "妈"],
    ["N", "拿"], ["O", "哦"], ["P", "趴"], ["Q", "七"],
    ["R", "然"], ["S", "撒"], ["T", "他"], ["W", "哇"],
    ["X", "夕"], ["Y", "丫"], ["Z", "匝"],
  ];

  function normalize(value) {
    return value.normalize("NFKC").toLowerCase().trim();
  }

  function firstLetter(name) {
    const first = Array.from(name)[0] || "";
    if (/^[a-z]$/i.test(first)) return first.toUpperCase();
    // Do not misclassify numbers, emoji or other scripts as Chinese initials.
    if (!collator || !/^[\u3400-\u4dbf\u4e00-\u9fff]$/.test(first)) return "#";
    let low = 0;
    let high = initials.length - 1;
    let result = "#";
    while (low <= high) {
      const mid = (low + high) >>> 1;
      if (collator.compare(first, initials[mid][1]) >= 0) {
        result = initials[mid][0];
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    return result;
  }

  function bindFilter(root, input, items, status, empty, afterFilter) {
    const controls = root.querySelector("[data-taxonomy-controls]");
    const count = status && status.querySelector("[data-filter-count]");
    if (!input || !status || !count || !empty || !controls) return;

    function applyFilter() {
      const query = normalize(input.value);
      let visible = 0;
      items.forEach(function (item) {
        const matches = !query || item.text.includes(query);
        item.el.hidden = !matches;
        if (matches) visible++;
      });
      if (afterFilter) afterFilter();
      count.hidden = visible === 0;
      count.textContent = visible ? (status.dataset.format || "")
        .replace(/\{visible\}/g, String(visible))
        .replace(/\{total\}/g, String(items.length)) : "";
      empty.hidden = visible > 0;
      empty.textContent = query && items.length ? empty.dataset.noMatch : empty.dataset.empty;
    }

    let composing = false;
    input.addEventListener("compositionstart", () => { composing = true; });
    input.addEventListener("compositionend", () => {
      composing = false;
      applyFilter();
    });
    input.addEventListener("input", (event) => {
      if (!composing && !event.isComposing) applyFilter();
    });
    // Handle restored input values when returning through the browser's history.
    window.addEventListener("pageshow", () => {
      composing = false;
      applyFilter();
    });
    applyFilter();
    controls.hidden = items.length === 0;
  }

  if (indexRoot) {
    const list = indexRoot.querySelector("#tagIndexList");
    if (list) {
      const groups = Array.from(list.querySelectorAll(".tag-index-group"));
      const items = Array.from(list.querySelectorAll(".tag-index-item")).map(function (el) {
        return { el: el, text: normalize(el.dataset.tag || "") };
      });
      if (collator) {
        const buckets = new Map();
        groups.forEach(function (group) {
          buckets.set(group.dataset.letter, group.querySelector(".tag-index-group-list"));
        });
        items.sort(function (a, b) { return collator.compare(a.text, b.text); });
        items.forEach(function (item) {
          const bucket = buckets.get(firstLetter(item.text)) || buckets.get("#");
          if (bucket) bucket.appendChild(item.el);
        });
      }
      bindFilter(indexRoot, indexRoot.querySelector("#tagFilter"), items,
        indexRoot.querySelector("#tagFilterStatus"), indexRoot.querySelector("#tagIndexEmpty"),
        function () {
          groups.forEach(function (group) {
            group.hidden = !group.querySelector(".tag-index-item:not([hidden])");
          });
          const section = indexRoot.querySelector("#tagGroupsSection");
          if (section) section.hidden = !groups.some((group) => !group.hidden);
        });
    }
  }

  if (termRoot) {
    const items = Array.from(termRoot.querySelectorAll(".tag-entry")).map(function (el) {
      return { el: el, text: normalize(el.dataset.title || "") };
    });
    bindFilter(termRoot, termRoot.querySelector("#termFilter"), items,
      termRoot.querySelector("#termFilterStatus"), termRoot.querySelector("#termFilterEmpty"));
  }
})();
