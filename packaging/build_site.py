"""Build the website into dist/site/, which koi-pond.chengmarc.com serves (wrangler.jsonc).

src/site/index.html stays the one page, in English. This writes it again for every other language the extension speaks,
so each has its own address that search engines can index, with its words already in the HTML:

    dist/site/
        index.html          /: English, and the page for every other language (x-default)
        es/  fr/  pt-BR/  de/  ru/  zh-CN/  ja/
        robots.txt  sitemap.xml
        site/  shared/      the files the pages use, as in src/
        app-icon.svg        the icon again, at the address it had before it moved into shared/

The words: every element of src/site/index.html a visitor reads names its key, in data-i18n (its text), data-i18n-html
(its text with markup, such as the koi-red accent) or data-i18n-<attribute> (that attribute; aria is aria-label).
The site's own words are in src/site/i18n.json; the fish panel's are the extension's own, in src/extension/i18n.js,
so the panel on the page says what the one in the toolbar says. The Japanese written into the design (the vertical
lines, the rail, the 登竜門 seal) stays as it is in every language.

Each page also gets a head of its own: <title> and description (meta.title and meta.description), canonical,
hreflang links to every language, og:locale, and the language menu's links. The language pages find the files at the root through <base href="../">,
so dist/site/ works opened from disk too. src/site/index.html has the same <base>, one folder down in src/; the
English page, at the root, drops it.

The English page also starts with a short script, ROUTE below: a visitor whose browser asks for another of these languages goes
to that page.

Only what the site uses is copied: not src/extension/, the raw pond photo, or i18n.json. dist/ is not kept in git.

Workers Builds runs this before each deploy (build command `python3 packaging/build_site.py`).
Run from anywhere:  python packaging/build_site.py
"""
import json
import re
import shutil
from datetime import date
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'src'
SITE = ROOT / 'dist' / 'site'
ORIGIN = 'https://koi-pond.chengmarc.com'
# What the site serves from src/, beside the pages: folders, and files that go at the root.
FOLDERS = ['site', 'shared']
AT_ROOT = ['site/robots.txt', 'shared/app-icon.svg']
# Left out of site/: what goes at the root; the photo photo-*.webp are made from; the words, already in the pages.
LEAVE_OUT = {'index.html', 'robots.txt', 'photo.webp', 'i18n.json'}

# Open Graph wants a territory with each language.
OG_LOCALE = {'en': 'en_US', 'es': 'es_ES', 'fr': 'fr_FR', 'pt-BR': 'pt_BR',
             'de': 'de_DE', 'ru': 'ru_RU', 'zh-CN': 'zh_CN', 'ja': 'ja_JP'}
# Each language in its own name, for the language menu.
NAMES = {'en': 'English', 'es': 'Español', 'fr': 'Français', 'pt-BR': 'Português',
         'de': 'Deutsch', 'ru': 'Русский', 'zh-CN': '简体中文', 'ja': '日本語'}

# On / only, before anything is drawn: go to the visitor's language. That's the one they last chose in the language menu
# (site.js keeps it), else the first of the browser's languages there's a page for, by the extension's rule
# (src/extension/i18n.js). Whoever comes to / from this site asked for English, so they stay. A language's own address
# never sends anyone elsewhere, so a shared link opens as it was sent. LANGS is filled in from the languages there are.
ROUTE = '''
	<script>
		(() => {
			if (!location.protocol.startsWith('http') || document.referrer.startsWith(location.origin + '/')) return;
			const langs = LANGS;
			let lang = null;
			try { lang = localStorage.getItem('koi-pond-language'); } catch { /* no storage: nothing was kept */ }
			if (!langs.includes(lang)) {
				const page = (tag) => {
					const base = tag.toLowerCase().split('-')[0];
					return langs.find((code) => code.toLowerCase().split('-')[0] === base);
				};
				lang = (navigator.languages || [navigator.language || 'en']).map(page).find(Boolean);
			}
			if (lang && lang !== 'en') location.replace('/' + lang + '/' + location.search + location.hash);
		})();
	</script>'''


def extension_strings() -> dict:
    """STRINGS from src/extension/i18n.js: {language: {key: text}}, in its order. One entry a line, 'key': 'text'."""
    js = (SRC / 'extension' / 'i18n.js').read_text(encoding='utf-8')
    strings, lang = {}, None
    for line in js.splitlines():
        if m := re.match(r"^    '([\w-]+)': \{$", line):
            lang = strings.setdefault(m.group(1), {})
        elif re.match(r'^    \},?$', line):
            lang = None
        elif lang is not None and (m := re.match(r"^      '([\w.]+)': '(.*)',$", line)):
            lang[m.group(1)] = m.group(2).replace("\\'", "'")
    if not strings.get('en'):
        raise SystemExit('build_site.py: found no strings in src/extension/i18n.js')
    return strings


def url(lang: str) -> str:
    return ORIGIN + '/' if lang == 'en' else f'{ORIGIN}/{lang}/'


def translate(html: str, table: dict, lang: str) -> str:
    """Fill every data-i18n* in, from `table`; a key it lacks stops the build."""
    def word(key):
        if key not in table:
            raise SystemExit(f'build_site.py: no {lang} words for {key!r} (src/site/i18n.json or src/extension/i18n.js)')
        return table[key]

    html = re.sub(r'(<(\w+)\b[^>]*?\sdata-i18n="([^"]+)"[^>]*>)[^<]*(</\2>)',
                  lambda m: m.group(1) + escape(word(m.group(3)), quote=False) + m.group(4), html)
    html = re.sub(r'(<(\w+)\b[^>]*?\sdata-i18n-html="([^"]+)"[^>]*>).*?(</\2>)',
                  lambda m: m.group(1) + word(m.group(3)) + m.group(4), html, flags=re.S)

    def attrs(m):
        tag = m.group(0)
        for data, key in re.findall(r'\sdata-i18n-([\w-]+)="([^"]+)"', tag):
            if data == 'html':
                continue
            attr = 'aria-label' if data == 'aria' else data
            value = escape(word(key), quote=True)
            tag, n = re.subn(rf'(\s{attr}=")[^"]*(")', lambda a: a.group(1) + value + a.group(2), tag, count=1)
            if not n:
                raise SystemExit(f'build_site.py: src/site/index.html names {attr} for {key!r} but has no {attr}=')
        return tag
    return re.sub(r'<[^>]*\sdata-i18n-[\w-]+="[^"]*"[^>]*>', attrs, html)


def language_menu(langs: list, lang: str) -> str:
    """What goes in the page's <details class="langs">: this page's language, then a link to every one. Real links, so
    search engines follow them; relative to the root, where every page's links start (<base>)."""
    links = ''.join(
        f'<li><a href="{"./" if code == "en" else code + "/"}" hreflang="{code}" lang="{code}"'
        + (' aria-current="page"' if code == lang else '') + f'>{NAMES[code]}</a></li>' for code in langs)
    return f'<span lang="{lang}">{NAMES[lang]}</span></summary><ul>{links}</ul></details>'


def page(src_html: str, langs: list, table: dict, lang: str) -> str:
    html = src_html if lang == 'en' else translate(src_html, table, lang)

    def sub(pattern, repl):
        nonlocal html
        html, n = re.subn(pattern, lambda m: repl, html, count=1)
        if n != 1:
            raise SystemExit(f'build_site.py: src/site/index.html has no {pattern!r}')

    canonical = url(lang)
    sub(r'<html lang="[^"]*">', f'<html lang="{lang}">')
    if lang == 'en':
        sub(r'\n\t<base href="\.\./">', ROUTE.replace('LANGS', json.dumps(langs)))
    else:
        title = escape(table['meta.title'], quote=True)
        description = escape(table['meta.description'], quote=True)
        sub(r'<title>.*?</title>', f'<title>{title}</title>')
        sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{description}">')
        sub(r'<meta property="og:title" content="[^"]*">', f'<meta property="og:title" content="{title}">')
        sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{description}">')
        sub(r'<meta property="og:url" content="[^"]*">', f'<meta property="og:url" content="{canonical}">')
        sub(r'"inLanguage": "[^"]*"', f'"inLanguage": "{lang}"')
        sub(r'<a class="mark" href="/">', f'<a class="mark" href="/{lang}/">')   # the name leads home, in this language
    alternates = ''.join(f'\n\t<link rel="alternate" hreflang="{code}" href="{url(code)}">' for code in langs)
    alternates += f'\n\t<link rel="alternate" hreflang="x-default" href="{url("en")}">'
    sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{canonical}">' + alternates)
    locales = f'\n\t<meta property="og:locale" content="{OG_LOCALE[lang]}">' + ''.join(
        f'\n\t<meta property="og:locale:alternate" content="{OG_LOCALE[code]}">' for code in langs if code != lang)
    sub(r'(<meta property="og:type" content="website">)', '<meta property="og:type" content="website">' + locales)
    sub(r'<!-- languages --></summary></details>', language_menu(langs, lang))
    return html


def sitemap(langs: list) -> str:
    today = date.today().isoformat()
    links = ''.join(f'\n\t\t<xhtml:link rel="alternate" hreflang="{code}" href="{url(code)}"/>' for code in langs)
    links += f'\n\t\t<xhtml:link rel="alternate" hreflang="x-default" href="{url("en")}"/>'
    urls = ''.join(f'\n\t<url>\n\t\t<loc>{url(code)}</loc>\n\t\t<lastmod>{today}</lastmod>{links}\n\t</url>' for code in langs)
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'
            f'{urls}\n</urlset>\n')


def main() -> None:
    extension = extension_strings()
    site = json.loads((SRC / 'site' / 'i18n.json').read_text(encoding='utf-8'))
    langs = list(extension)
    missing = [code for code in langs if code != 'en' and code not in site]
    if missing:
        raise SystemExit(f'build_site.py: src/site/i18n.json has no words for {missing}')
    src_html = (SRC / 'site' / 'index.html').read_text(encoding='utf-8')

    shutil.rmtree(SITE, ignore_errors=True)
    SITE.mkdir(parents=True)
    for name in FOLDERS:
        shutil.copytree(SRC / name, SITE / name, ignore=lambda folder, names: LEAVE_OUT & set(names))
    for name in AT_ROOT:
        shutil.copy2(SRC / name, SITE)
    for lang in langs:
        out = SITE / ('' if lang == 'en' else lang) / 'index.html'
        out.parent.mkdir(exist_ok=True)
        out.write_text(page(src_html, langs, {**extension[lang], **site.get(lang, {})}, lang), encoding='utf-8')
        print(f'dist/site/{"" if lang == "en" else lang + "/"}index.html  {lang}')
    (SITE / 'sitemap.xml').write_text(sitemap(langs), encoding='utf-8')
    print(f'dist/site/sitemap.xml  {len(langs)} addresses')


if __name__ == '__main__':
    main()
