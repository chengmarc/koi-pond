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
      'closed.waiting': '浏览器不允许扩展在这个页面上运行。到下一个普通网页，锦鲤就会回来。',
      'closed': '浏览器不允许扩展在这个页面上运行。换一个普通网站试试。',
      'dragon.title': '恭喜！你找到了龙锦鲤',
      'dragon.line': '每 20 台电脑里只有 1 台有它，而且它时来时去。',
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
      'closed.waiting': 'El navegador no deja entrar extensiones en esta página. Los koi vuelven en la siguiente página normal.',
      'closed': 'El navegador no deja entrar extensiones en esta página. Prueba con un sitio web normal.',
      'dragon.title': '¡Enhorabuena! Has encontrado el koi dragón',
      'dragon.line': 'Solo 1 de cada 20 ordenadores tiene uno, y va y viene.',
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
      'closed.waiting': 'このページでは、ブラウザが拡張機能を動かせないようにしています。次の通常のページで鯉は戻ってきます。',
      'closed': 'このページでは、ブラウザが拡張機能を動かせないようにしています。通常のウェブサイトでお試しください。',
      'dragon.title': 'おめでとうございます！龍の鯉を見つけました',
      'dragon.line': '20 台に 1 台のコンピューターにしかいない、現れては消える鯉です。',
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
      'closed.waiting': 'Der Browser hält Erweiterungen von dieser Seite fern. Die Kois kommen auf der nächsten normalen Seite zurück.',
      'closed': 'Der Browser hält Erweiterungen von dieser Seite fern. Versuch es mit einer normalen Website.',
      'dragon.title': 'Glückwunsch! Du hast den Drachenkoi gefunden',
      'dragon.line': 'Nur einer von 20 Computern hat ihn, und er kommt und geht.',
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
      'closed.waiting': 'Le navigateur tient les extensions à l’écart de cette page. Les koïs reviennent sur la prochaine page ordinaire.',
      'closed': 'Le navigateur tient les extensions à l’écart de cette page. Essayez un site web ordinaire.',
      'dragon.title': 'Félicitations ! Vous avez trouvé le koï dragon',
      'dragon.line': 'Seul 1 ordinateur sur 20 en a un, et il va et vient.',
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
      'closed.waiting': 'O navegador não deixa extensões entrarem nesta página. As carpas voltam na próxima página comum.',
      'closed': 'O navegador não deixa extensões entrarem nesta página. Tente um site comum.',
      'dragon.title': 'Parabéns! Você encontrou a carpa-dragão',
      'dragon.line': 'Só 1 em cada 20 computadores tem uma, e ela vem e vai.',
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
      'closed.waiting': 'Браузер не пускает расширения на эту страницу. Карпы вернутся на следующей обычной странице.',
      'closed': 'Браузер не пускает расширения на эту страницу. Попробуйте обычный сайт.',
      'dragon.title': 'Поздравляем! Вы нашли карпа-дракона',
      'dragon.line': 'Он есть только на одном компьютере из 20, и то появляется, то исчезает.',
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
