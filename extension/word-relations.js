const wordRelations = (() => {
  // Each row describes one sense. Words on the same side are synonyms in that
  // sense, and words on opposite sides are antonyms. Keep the display spelling.
  const entries = {
    de: [
      [["schnell", "rasch", "flink"], ["langsam", "gemächlich"]],
      [["einfach", "leicht"], ["schwierig", "kompliziert"]],
      [["fröhlich", "heiter"], ["traurig", "betrübt"]],
      [["laut", "lautstark"], ["leise"]],
      [["richtig", "korrekt"], ["falsch", "inkorrekt"]],
      [["teuer", "kostspielig"], ["günstig", "preiswert"]],
      [["freundlich", "nett"], ["unfreundlich"]],
      [["mutig", "tapfer"], ["feige"]],
      [["hell", "licht"], ["dunkel", "finster"]],
      [["sauber", "rein"], ["schmutzig", "dreckig"]],
      [["voll", "gefüllt"], ["leer"]],
      [["offen", "geöffnet"], ["geschlossen", "zu"]],
      [["pünktlich"], ["unpünktlich", "verspätet"]],
      [["beginnen", "anfangen"], ["enden", "aufhören"]],
      [["erlauben", "gestatten"], ["verbieten", "untersagen"]],
      [["lieben"], ["hassen", "verabscheuen"]],
      [["kaufen", "erwerben"], ["verkaufen", "veräußern"]],
      [["gewinnen", "siegen"], ["verlieren"]],
      [["Anfang", "Beginn"], ["Ende", "Schluss"]],
      [["Erfolg", "Gelingen"], ["Misserfolg", "Scheitern"]],
      [["Vorteil", "Pluspunkt"], ["Nachteil", "Minuspunkt"]],
      [["Frage"], ["Antwort", "Erwiderung"]],
      [["Grammatik", "Sprachlehre"]],
      [["Präposition", "Verhältniswort"]],
      [["Pronomen", "Fürwort"]],
      [["Nomen", "Substantiv", "Hauptwort"]],
      [["Verb", "Zeitwort"]],
      [["Adjektiv", "Eigenschaftswort"]],
      [["Unterricht", "Unterweisung"]],
      [["üben", "trainieren"]],
      [["verstehen", "begreifen"]],
      [["erklären", "erläutern"]],
      [["sprechen", "reden"]],
      [["prüfen", "überprüfen"]],
      [["wichtig", "bedeutsam"], ["unwichtig", "belanglos"]],
      [["häufig", "oft"], ["selten"]],
      [["zusammen", "gemeinsam"], ["allein"]],
      [["Tag"], ["Nacht"]],
      [["kalt", "kühl"], ["warm", "heiß"]],
      [["stark", "kräftig"], ["schwach", "kraftlos"]]
    ],
    en: [
      [["fast", "quick", "swift"], ["slow", "sluggish"]],
      [["easy", "straightforward"], ["difficult", "hard"]],
      [["happy", "glad", "pleased"], ["sad", "unhappy"]],
      [["loud", "noisy"], ["quiet", "hushed"]],
      [["correct", "right", "accurate"], ["wrong", "incorrect"]],
      [["expensive", "costly"], ["cheap", "inexpensive"]],
      [["kind", "considerate"], ["unkind", "inconsiderate"]],
      [["brave", "courageous"], ["cowardly", "timid"]],
      [["bright", "well-lit"], ["dark", "unlit"]],
      [["clean", "spotless"], ["dirty", "filthy"]],
      [["full", "filled"], ["empty"]],
      [["open"], ["closed", "shut"]],
      [["begin", "start", "commence"], ["end", "finish"]],
      [["allow", "permit"], ["forbid", "prohibit"]],
      [["love", "adore"], ["hate", "detest"]],
      [["buy", "purchase"], ["sell"]],
      [["win", "triumph"], ["lose"]],
      [["success", "achievement"], ["failure"]],
      [["advantage", "benefit"], ["disadvantage", "drawback"]],
      [["question", "query"], ["answer", "reply"]],
      [["learn", "study"]],
      [["understand", "comprehend", "grasp"]],
      [["explain", "clarify"]],
      [["speak", "talk"]],
      [["check", "verify"]],
      [["important", "significant"], ["unimportant", "insignificant"]],
      [["often", "frequently"], ["rarely", "seldom"]],
      [["strong", "powerful"], ["weak", "feeble"]],
      [["large", "big"], ["small", "little"]],
      [["near", "close"], ["far", "distant"]],
      [["new", "novel"], ["old"]],
      [["early"], ["late", "tardy"]],
      [["cold", "chilly"], ["hot", "warm"]],
      [["day", "daytime"], ["night", "nighttime"]],
      [["silent", "soundless"], ["audible"]],
      [["freedom", "liberty"], ["captivity"]],
      [["help", "assist"], ["hinder", "obstruct"]],
      [["remember", "recall"], ["forget"]],
      [["increase", "grow"], ["decrease", "shrink"]],
      [["visible", "observable"], ["invisible", "unseen"]]
    ]
  };

  function lookup(text, language) {
    const key = text.trim().normalize("NFC").replace(/^[\p{P}]+|[\p{P}]+$/gu, "");
    if (!/^[\p{L}\p{M}]+(?:[-’'][\p{L}\p{M}]+)*$/u.test(key)) return null;
    if (!Object.hasOwn(entries, language)) return { supported: false };
    const word = key.toLocaleLowerCase(language);
    for (const [left, right = []] of entries[language]) {
      for (const [similar, opposite] of [[left, right], [right, left]]) {
        if (similar.some(term => term.toLocaleLowerCase(language) === word)) {
          return {
            supported: true,
            synonyms: similar.filter(term => term.toLocaleLowerCase(language) !== word),
            antonyms: opposite
          };
        }
      }
    }
    return { supported: true, synonyms: [], antonyms: [] };
  }
  return { lookup };
})();
