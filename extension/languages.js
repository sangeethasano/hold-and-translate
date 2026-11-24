const translationLanguages = (() => {
  const codes = "ar bg bn cs da de el en es fi fr he hi hr hu id it ja kn ko lt mr nl no pl pt ro ru sk sl sv ta te th tr uk vi zh zh-Hant".split(" ");
  const names = new Intl.DisplayNames(["en"], { type: "language" });
  function name(code) {
    if (code === "zh") return "Chinese (Simplified)";
    return names.of(code);
  }
  function fill(select, prompt) {
    select.add(new Option(prompt, ""));
    for (const code of codes.toSorted((a, b) => name(a).localeCompare(name(b), "en"))) {
      select.add(new Option(name(code), code));
    }
  }
  function normalize(tag) {
    if (!tag) return "";
    try {
      const locale = new Intl.Locale(tag);
      if (locale.language === "zh" && locale.maximize().script === "Hant") return "zh-Hant";
      if (locale.language === "nb") return "no";
      return codes.includes(locale.language) ? locale.language : "";
    } catch { return ""; }
  }
  return { fill, name, normalize };
})();
