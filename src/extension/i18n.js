// The extension's words, by language: the popup's, and the dragon koi's banner on the page (koi.js). The language is the
// browser's: the first of its languages there are words for, else English. Every Chinese (zh-TW and zh-HK included) gets
// Simplified and every Portuguese (pt-PT included) Brazilian, the only ones there are, as on Home Page OS.
//
// The popup loads this before popup.js; background.js puts it on a page before koi.js. The site doesn't load it, so its
// copy of the panel and the banner stay in English, like the rest of the site. What the stores show, the extension's name
// and description, is in packaging/_locales/ instead, in the same languages.
(() => {
  if (window.__koiText) return;

  const STRINGS = {
    'en': {
      'fish': 'Fish',
      'fish.group': 'Number of fish',
      'fish.fewer': 'Fewer fish',
      'fish.more': 'More fish',
      'size': 'Size',
      'size.group': 'Size of the fish',
      'size.0': 'Very small',
      'size.1': 'Small',
      'size.2': 'Medium',
      'size.3': 'Big',
      'size.4': 'Very big',
      'on': 'On',
      'off': 'Off',
      'closed.waiting': 'The browser keeps extensions off this page. The koi return on the next ordinary one.',
      'closed': 'The browser keeps extensions off this page. Try an ordinary website.',
      'dragon.title': 'Congratulations! You found the dragon koi',
      'dragon.line': 'Only 1 in 20 computers has one, and it comes and goes.',
    },
    'es': {
      'fish': 'Peces',
      'fish.group': 'Número de peces',
      'fish.fewer': 'Menos peces',
      'fish.more': 'Más peces',
      'size': 'Tamaño',
      'size.group': 'Tamaño de los peces',
      'size.0': 'Muy pequeños',
      'size.1': 'Pequeños',
      'size.2': 'Medianos',
      'size.3': 'Grandes',
      'size.4': 'Muy grandes',
      'on': 'Activados',
      'off': 'Desactivados',
      'closed.waiting': 'El navegador no permite extensiones en esta página. Los koi volverán en cuanto abras una página normal.',
      'closed': 'El navegador no permite extensiones en esta página. Prueba en una página normal.',
      'dragon.title': '¡Felicidades! Has encontrado al koi dragón',
      'dragon.line': 'Solo vive en 1 de cada 20 equipos, y aparece cuando quiere.',
    },
    'fr': {
      'fish': 'Poissons',
      'fish.group': 'Nombre de poissons',
      'fish.fewer': 'Moins de poissons',
      'fish.more': 'Plus de poissons',
      'size': 'Taille',
      'size.group': 'Taille des poissons',
      'size.0': 'Très petits',
      'size.1': 'Petits',
      'size.2': 'Moyens',
      'size.3': 'Grands',
      'size.4': 'Très grands',
      'on': 'Activés',
      'off': 'Désactivés',
      'closed.waiting': 'Le navigateur n’autorise pas les extensions sur cette page. Les carpes reviendront dès que vous ouvrirez une page ordinaire.',
      'closed': 'Le navigateur n’autorise pas les extensions sur cette page. Essayez sur une page ordinaire.',
      'dragon.title': 'Félicitations ! Vous avez trouvé la carpe dragon',
      'dragon.line': 'Elle ne vit que sur 1 ordinateur sur 20, et n’en fait qu’à sa tête.',
    },
    'pt-BR': {
      'fish': 'Peixes',
      'fish.group': 'Número de peixes',
      'fish.fewer': 'Menos peixes',
      'fish.more': 'Mais peixes',
      'size': 'Tamanho',
      'size.group': 'Tamanho dos peixes',
      'size.0': 'Muito pequenos',
      'size.1': 'Pequenos',
      'size.2': 'Médios',
      'size.3': 'Grandes',
      'size.4': 'Muito grandes',
      'on': 'Ligados',
      'off': 'Desligados',
      'closed.waiting': 'O navegador não permite extensões nesta página. As carpas voltam assim que você abrir uma página comum.',
      'closed': 'O navegador não permite extensões nesta página. Tente em uma página comum.',
      'dragon.title': 'Parabéns! Você encontrou a carpa-dragão',
      'dragon.line': 'Ela só vive em 1 de cada 20 computadores e aparece quando quer.',
    },
    'de': {
      'fish': 'Fische',
      'fish.group': 'Anzahl der Fische',
      'fish.fewer': 'Weniger Fische',
      'fish.more': 'Mehr Fische',
      'size': 'Größe',
      'size.group': 'Größe der Fische',
      'size.0': 'Sehr klein',
      'size.1': 'Klein',
      'size.2': 'Mittel',
      'size.3': 'Groß',
      'size.4': 'Sehr groß',
      'on': 'An',
      'off': 'Aus',
      'closed.waiting': 'Auf dieser Seite lässt der Browser keine Erweiterungen zu. Auf der nächsten normalen Seite sind die Kois wieder da.',
      'closed': 'Auf dieser Seite lässt der Browser keine Erweiterungen zu. Probier es auf einer normalen Seite.',
      'dragon.title': 'Glückwunsch! Du hast den Drachenkoi entdeckt',
      'dragon.line': 'Es gibt ihn nur auf 1 von 20 Computern, und er kommt und geht, wie er will.',
    },
    'ru': {
      'fish': 'Рыбы',
      'fish.group': 'Количество рыб',
      'fish.fewer': 'Меньше рыб',
      'fish.more': 'Больше рыб',
      'size': 'Размер',
      'size.group': 'Размер рыб',
      'size.0': 'Очень маленькие',
      'size.1': 'Маленькие',
      'size.2': 'Средние',
      'size.3': 'Большие',
      'size.4': 'Очень большие',
      'on': 'Вкл.',
      'off': 'Выкл.',
      'closed.waiting': 'Браузер не разрешает расширениям работать на этой странице. Откройте обычную страницу, и карпы вернутся.',
      'closed': 'Браузер не разрешает расширениям работать на этой странице. Попробуйте на обычной.',
      'dragon.title': 'Поздравляем! Вы встретили карпа-дракона',
      'dragon.line': 'Он живёт только на 1 компьютере из 20 и появляется, когда захочет.',
    },
    'zh-CN': {
      'fish': '鱼',
      'fish.group': '鱼的数量',
      'fish.fewer': '少一条',
      'fish.more': '多一条',
      'size': '大小',
      'size.group': '鱼的大小',
      'size.0': '很小',
      'size.1': '小',
      'size.2': '中',
      'size.3': '大',
      'size.4': '很大',
      'on': '开',
      'off': '关',
      'closed.waiting': '浏览器不让扩展在这个页面上运行。换个普通网页，锦鲤就回来了。',
      'closed': '浏览器不让扩展在这个页面上运行，换个普通网页试试吧。',
      'dragon.title': '恭喜！你遇到了龙锦鲤',
      'dragon.line': '每 20 台电脑里只有 1 台能遇到，它来去随缘。',
    },
    'ja': {
      'fish': '数',
      'fish.group': '鯉の数',
      'fish.fewer': '減らす',
      'fish.more': '増やす',
      'size': '大きさ',
      'size.group': '鯉の大きさ',
      'size.0': 'とても小さい',
      'size.1': '小さい',
      'size.2': 'ふつう',
      'size.3': '大きい',
      'size.4': 'とても大きい',
      'on': 'オン',
      'off': 'オフ',
      'closed.waiting': 'このページでは、ブラウザの制限で拡張機能が動きません。ふつうのページを開けば、鯉が戻ってきます。',
      'closed': 'このページでは、ブラウザの制限で拡張機能が動きません。ふつうのページでお試しください。',
      'dragon.title': 'おめでとうございます！竜の鯉に出会えました',
      'dragon.line': '出会えるのは 20 台に 1 台だけ。気まぐれに現れては、また去っていきます。',
    },
  };

  function language() {
    for (const tag of navigator.languages || [navigator.language || 'en']) {
      const l = String(tag).toLowerCase();
      if (l.startsWith('zh')) return 'zh-CN';
      if (l.startsWith('pt')) return 'pt-BR';
      const base = l.split('-')[0];
      if (STRINGS[base]) return base;
    }
    return 'en';
  }

  const lang = language();
  const t = (key) => STRINGS[lang][key] ?? STRINGS.en[key] ?? key;

  // Static words name their key: data-i18n for the text, data-i18n-aria for the aria-label.
  function translate(root = document) {
    root.querySelectorAll('[data-i18n]').forEach((n) => { n.textContent = t(n.dataset.i18n); });
    root.querySelectorAll('[data-i18n-aria]').forEach((n) => n.setAttribute('aria-label', t(n.dataset.i18nAria)));
  }

  window.__koiText = { STRINGS, lang, t, translate };
})();
