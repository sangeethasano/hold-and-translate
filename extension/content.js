(() => {
  const holdDelay = 550;
  const selectionLimit = 2000;
  const excluded = "input,textarea,select,button,[role=textbox],[contenteditable]:not([contenteditable=false])";
  const sheet = new CSSStyleSheet();
  sheet.replaceSync([
    ":host { all:initial; color-scheme:light; }",
    "* { box-sizing:border-box; }",
    "section { width:min(310px,calc(100vw - 16px)); max-height:calc(100vh - 16px); overflow:auto; padding:15px; border:1px solid #a2b1a6; border-radius:12px; background:#fffcf6; color:#253a36; box-shadow:0 6px 26px #152e3229; font:14px/1.4 Inter,system-ui,sans-serif; text-align:start; direction:ltr; }",
    "header { display:flex; align-items:center; justify-content:space-between; gap:8px; }",
    "strong { font:600 19px/1.3 Georgia,serif; }",
    "button,select { font:inherit; color:inherit; background:white; border:1px solid #899b94; border-radius:5px; padding:4px 6px; }",
    "button { cursor:pointer; } header button { border:0; background:transparent; font-size:19px; line-height:1; }",
    "blockquote { margin:10px 0; padding-inline-start:10px; border-inline-start:3px solid #82a894; max-height:64px; overflow:auto; color:#4a5b52; overflow-wrap:anywhere; }",
    "fieldset { display:flex; gap:8px; margin:0; padding:0; border:0; }",
    "label { flex:1; min-width:0; font-size:12px; font-weight:600; }",
    "select { width:100%; margin-top:3px; font-size:13px; }",
    "output { display:block; margin-top:12px; overflow-wrap:anywhere; white-space:pre-wrap; }",
    "output[data-result] { font-size:19px; font-weight:550; }",
    "details { margin-top:12px; padding-top:8px; border-top:1px solid #d3dcd5; }",
    "summary { cursor:pointer; font-weight:600; }",
    "dt { margin-top:6px; font-weight:600; } dd,dl { margin:0; } details p { margin:6px 0 0; }",
    "section > button { margin-top:8px; background:#21594b; color:white; padding:6px 12px; }"
  ].join("\n"));

  let active;
  let press;
  let heldPointer;
  let sourceOverride = "";
  let sourcePage = location.href;

  chrome.runtime.onMessage.addListener((message, sender, respond) => {
    if (sender.id === chrome.runtime.id && message?.type === "check-page") respond({ ready: true });
  });

  function close() {
    if (!active) return;
    active.task?.abort();
    active.observer?.disconnect();
    active.host.remove();
    active = null;
  }

  function ignored(event) {
    return event.composedPath().some(node =>
      node === active?.host || (node instanceof Element && (node.matches(excluded) || node.isContentEditable)));
  }

  function wordAt(x, y) {
    const caret = document.caretPositionFromPoint(x, y);
    const node = caret?.offsetNode;
    if (node?.nodeType !== Node.TEXT_NODE || node.parentElement?.closest(excluded)) return;
    const text = node.data;
    const segments = new Intl.Segmenter(undefined, { granularity: "word" }).segment(text);
    // A caret in the right half of the last letter can fall just past the word.
    for (const offset of [caret.offset, caret.offset - 1]) {
      const part = offset >= 0 && segments.containing(offset);
      if (!part?.isWordLike) continue;
      const range = new Range();
      range.setStart(node, part.index);
      range.setEnd(node, part.index + part.segment.length);
      if ([...range.getClientRects()].some(r => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom)) {
        return { text: part.segment, element: node.parentElement };
      }
    }
  }

  function showSelection() {
    const selection = window.getSelection();
    if (!selection?.rangeCount || selection.isCollapsed) return;
    const range = selection.getRangeAt(0);
    const node = range.startContainer;
    const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    if (element?.closest(excluded) || element?.isContentEditable || document.activeElement?.matches(excluded)) return;
    const text = selection.toString().trim();
    if (!text) return;
    const rect = range.getBoundingClientRect();
    show(text, element, rect.left, rect.bottom);
  }

  function cancelPress() {
    clearTimeout(press?.timer);
    press = null;
  }
  document.addEventListener("pointerdown", e => {
    cancelPress();
    heldPointer = null;
    if (!e.isTrusted || !e.isPrimary || e.button !== 0 || e.composedPath().includes(active?.host)) return;
    close();
    if (ignored(e)) return;
    const { clientX: x, clientY: y, pointerId: id } = e;
    press = { x, y, id, timer: setTimeout(() => {
      const word = wordAt(x, y);
      if (!word) return;
      heldPointer = id;
      show(word.text, word.element, x, y);
    }, holdDelay) };
  }, true);
  document.addEventListener("pointermove", e => {
    if (press?.id === e.pointerId && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 7) cancelPress();
  }, true);
  document.addEventListener("pointerup", e => {
    cancelPress();
    if (!e.isTrusted || e.button !== 0 || heldPointer === e.pointerId || ignored(e)) return;
    showSelection();
  }, true);
  // Keep a deliberate hold on linked text from following the link on release.
  document.addEventListener("click", e => {
    if (e.isTrusted && e.detail && heldPointer != null && !e.composedPath().includes(active?.host)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      heldPointer = null;
    }
  }, true);
  document.addEventListener("keyup", e => {
    if (e.key === "Escape") { close(); return; }
    if (e.isTrusted && e.shiftKey && /^(Arrow|Home|End)/.test(e.key) && !ignored(e)) showSelection();
  }, true);
  document.addEventListener("pointercancel", cancelPress, true);
  window.addEventListener("blur", cancelPress);
  document.addEventListener("scroll", e => {
    if (e.composedPath().includes(active?.host)) return;
    cancelPress();
    close();
  }, true);
  window.addEventListener("resize", close);

  function show(text, element, x, y) {
    close();
    if (sourcePage !== location.href) {
      sourcePage = location.href;
      sourceOverride = "";
    }
    const host = document.createElement("div");
    for (const [key, value] of Object.entries({all:"initial", position:"fixed", display:"block", "z-index":"2147483647", left:"0", top:"0"})) {
      host.style.setProperty(key, value, "important");
    }
    const root = host.attachShadow({ mode: "closed" });
    root.adoptedStyleSheets = [sheet];
    function add(parent, tag, label) {
      const child = document.createElement(tag);
      if (label) child.textContent = label;
      parent.append(child);
      return child;
    }
    const panel = add(root, "section");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Hold to Translate");
    panel.lang = "en";
    const header = add(panel, "header");
    add(header, "strong", "Hold to Translate");
    const dismiss = add(header, "button", "×");
    dismiss.setAttribute("aria-label", "Close");
    dismiss.onclick = close;
    add(panel, "blockquote", text.slice(0, selectionLimit)).dir = "auto";
    const fields = add(panel, "fieldset");
    const source = add(add(fields, "label", "From"), "select");
    const target = add(add(fields, "label", "Translate into"), "select");
    const output = add(panel, "output");
    output.dir = "auto";
    output.setAttribute("role", "status");
    const action = add(panel, "button");
    action.hidden = true;
    const copy = add(panel, "button", "Copy translation");
    copy.hidden = true;
    const related = add(panel, "details");
    related.hidden = true;
    const relatedTitle = add(related, "summary", "Synonyms and antonyms");
    const relatedBody = add(related, "div");
    function showRelated(from) {
      const entry = from && text.length <= selectionLimit && wordRelations.lookup(text, from);
      related.hidden = !entry;
      relatedBody.replaceChildren();
      if (!entry) return;
      relatedTitle.textContent = "Synonyms and antonyms · " + translationLanguages.name(from);
      if (!entry.supported) {
        add(relatedBody, "p", "The offline dictionary covers German and English.");
      } else if (!entry.synonyms.length && !entry.antonyms.length) {
        add(relatedBody, "p", "No entry for this word in the offline dictionary.");
      } else {
        const list = add(relatedBody, "dl");
        for (const [label, words] of [["Synonyms", entry.synonyms], ["Antonyms", entry.antonyms]]) {
          add(list, "dt", label);
          const value = add(list, "dd", words.length ? words.join(", ") : "None listed");
          if (words.length) value.lang = from;
        }
      }
    }
    copy.onclick = async () => {
      const task = state.task;
      try {
        await navigator.clipboard.writeText(output.textContent);
        if (!task.signal.aborted) copy.textContent = "Copied";
      } catch {
        if (!task.signal.aborted) copy.textContent = "Select the translation to copy it manually";
      }
    };
    const state = { host, task: null };
    active = state;
    let detectedSource = "";
    translationLanguages.fill(source, "Auto-detect");
    translationLanguages.fill(target, "Choose language");
    source.disabled = target.disabled = true;
    document.documentElement.append(host);
    function place() {
      if (active !== state) return;
      const rect = host.getBoundingClientRect();
      const top = y + 12 + rect.height <= innerHeight ? y + 12 : y - rect.height - 12;
      host.style.setProperty("top", Math.max(8, Math.min(top, innerHeight - rect.height - 8)) + "px", "important");
      host.style.setProperty("left", Math.max(8, Math.min(x, innerWidth - rect.width - 8)) + "px", "important");
    }
    place();
    state.observer = new ResizeObserver(place);
    state.observer.observe(host);

    async function translate(allowDownload = false) {
      state.task?.abort();
      const controller = new AbortController();
      state.task = controller;
      const { signal } = controller;
      action.hidden = true;
      copy.hidden = true;
      copy.textContent = "Copy translation";
      delete output.dataset.result;
      const from = source.value || detectedSource;
      showRelated(from);
      if (text.length > selectionLimit) { output.textContent = "Select up to 2,000 characters."; return; }
      if (!target.value) { output.textContent = "Which language would you like to translate into? Your choice becomes the default."; return; }
      if (!from) { output.textContent = "Which language is the original text in?"; return; }
      if (from === target.value) { output.textContent = "Already in " + translationLanguages.name(target.value) + "."; return; }
      if (!globalThis.Translator) { output.textContent = "Use an up-to-date desktop browser with on-device translation and a page that permits it."; return; }
      const pair = { sourceLanguage: from, targetLanguage: target.value };
      let translator;
      function retry(label) {
        action.textContent = label;
        action.hidden = false;
        action.onclick = () => translate(true);
      }
      try {
        output.textContent = "Checking language pack…";
        const availability = await Translator.availability(pair);
        if (signal.aborted) return;
        if (availability === "unavailable") {
          output.textContent = "Your browser can’t translate this pair here. Try another language or open the page in its own tab.";
          return;
        }
        if (availability === "downloadable" && !allowDownload) {
          output.textContent = "Your browser needs to download a language pack for this translation.";
          retry("Download and translate");
          return;
        }
        output.textContent = availability === "available" ? "Translating…" : "Waiting for the browser to prepare the language pack…";
        translator = await Translator.create({ ...pair, signal, monitor(monitor) {
          monitor.addEventListener("downloadprogress", e => {
            if (!signal.aborted) output.textContent = "Preparing language pack… " + Math.round(e.loaded * 100) + "%";
          });
        } });
        if (signal.aborted) return;
        output.textContent = "Translating…";
        const result = await translator.translate(text, { signal });
        if (signal.aborted) return;
        output.textContent = result;
        output.dataset.result = "";
        copy.hidden = false;
      } catch {
        if (signal.aborted) return;
        output.textContent = "Your browser couldn’t finish. Check your connection for language downloads and try again.";
        retry("Try again");
      } finally { translator?.destroy(); }
    }

    source.onchange = () => {
      sourceOverride = source.value;
      translate();
    };
    target.onchange = async () => {
      try {
        await chrome.storage.local.set({ target: target.value });
        if (active === state) translate();
      } catch { output.textContent = "Couldn’t save your choice. Refresh the page and try again."; }
    };
    async function initialize() {
      const declared = element?.closest("[lang]")?.lang;
      let from = translationLanguages.normalize(declared);
      if (!from && !declared && text.length <= selectionLimit) {
        const guess = await chrome.i18n.detectLanguage(text);
        if (guess.isReliable) from = translationLanguages.normalize(guess.languages[0]?.language);
      }
      const { target: saved } = await chrome.storage.local.get("target");
      if (active !== state) return;
      detectedSource = from;
      if (from) source.options[0].textContent = "Auto · " + translationLanguages.name(from);
      source.value = sourceOverride;
      target.value = translationLanguages.normalize(saved);
      source.disabled = target.disabled = false;
      translate();
    }
    initialize().catch(() => { output.textContent = "Refresh this page to reconnect to the extension."; });
  }
})();
