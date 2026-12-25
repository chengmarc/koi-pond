# Koi Pond's store listings

One listing for every store: the same description, the same pictures, in the same words. Each store's own fields
follow it.

The name and summary aren't fields to fill in: the stores take them, in each language, from packaging/_locales/
(`appName` and `appDescription`), which packaging/manifest.json points to. That folder is also how the stores know
which languages the extension supports.

# Every store

## Description

The Chrome Web Store's Description; Edge Add-ons' Description, under Store listings; Firefox Add-ons' Description. Paste each language into its own
listing. Edge wants at least 250 characters in each, so Chinese and Japanese, which say the same in fewer, say a little more.

#### English

• Koi fish swim over the page you have open.
• Click an empty spot to feed them.
• Switch tabs or open a link and the same fish come with you.
• Choose how many fish, from 3 to 20, and how big, from very small to very big. If you have a cat, try very big.
• No account, no ads. The fish are only a layer on top: Koi Pond doesn't read the pages you visit.

#### 简体中文

• 锦鲤在你打开的网页上游动，像一方安静的日式锦鲤池。安装后打开任意普通网页，它们就会游出来。
• 点一下空白处，给它们喂食，鱼儿会游过来抢着吃。
• 切换标签页或打开链接，同一群鱼会跟着你走。
• 选择鱼的数量，从 3 条到 20 条；选择大小，从很小到很大。家里有猫的话，试试很大。
• 不妨碍浏览：鱼在网页上方游动，链接和按钮照常可以点击。
• 想专心的时候，按 Alt+Shift+K 就能让它们离开，再按一次又会回来。也可以点击工具栏上的图标来开关。
• 不用账号，没有广告。鱼只是浮在上面的一层：Koi Pond 不读取你访问的网页，也不向任何地方发送任何数据。

#### Español

• Peces koi nadan sobre la página que tienes abierta.
• Haz clic en un hueco vacío para darles de comer.
• Cambia de pestaña o abre un enlace y los mismos peces vienen contigo.
• Elige cuántos peces, de 3 a 20, y de qué tamaño, de muy pequeños a muy grandes. Si tienes gato, prueba con muy grandes.
• Sin cuenta ni anuncios. Los peces son solo una capa por encima: Koi Pond no lee las páginas que visitas.

#### 日本語

• 開いているページの上を鯉が泳ぎます。
• 何もないところをクリックすると、えさをあげられます。
• タブを切り替えても、リンクを開いても、同じ鯉がついてきます。
• ページの操作はそのまま。鯉が泳いでいても、リンクやボタンはいつもどおりクリックできます。
• Alt+Shift+K を押すと鯉は去り、もう一度押すと戻ってきます。
• 鯉の数は 3 匹から 20 匹まで、大きさはとても小さいからとても大きいまで選べます。猫を飼っているなら、とても大きいをどうぞ。
• アカウントも広告もありません。鯉はページの上に重なっているだけで、Koi Pond は閲覧中のページを読み取りません。

#### Deutsch

• Kois schwimmen über die Seite, die du gerade offen hast.
• Klick auf eine leere Stelle, um sie zu füttern.
• Wechsle den Tab oder öffne einen Link, und dieselben Fische kommen mit.
• Wähle, wie viele Fische, von 3 bis 20, und wie groß, von sehr klein bis sehr groß. Wenn du eine Katze hast, versuch sehr groß.
• Kein Konto, keine Werbung. Die Fische liegen nur als Ebene darüber: Koi Pond liest die Seiten nicht, die du besuchst.

#### Français

• Des koïs nagent sur la page que vous avez ouverte.
• Cliquez sur un espace vide pour les nourrir.
• Changez d’onglet ou ouvrez un lien, et les mêmes poissons vous suivent.
• Choisissez combien de poissons, de 3 à 20, et leur taille, de très petits à très grands. Si vous avez un chat, essayez très grands.
• Pas de compte, pas de publicité. Les poissons ne sont qu’une couche par-dessus : Koi Pond ne lit pas les pages que vous visitez.

#### Português

• Carpas koi nadam sobre a página que você tem aberta.
• Clique num espaço vazio para alimentá-las.
• Troque de aba ou abra um link, e as mesmas carpas vão junto com você.
• Escolha quantos peixes, de 3 a 20, e de que tamanho, de muito pequenos a muito grandes. Se você tem gato, experimente muito grandes.
• Sem conta, sem anúncios. Os peixes são só uma camada por cima: o Koi Pond não lê as páginas que você visita.

#### Русский

• Карпы кои плавают поверх открытой страницы.
• Нажмите на пустое место, чтобы покормить их.
• Переключите вкладку или откройте ссылку — те же рыбы поплывут за вами.
• Выберите, сколько рыб, от 3 до 20, и какого размера, от очень маленьких до очень больших. Если у вас есть кошка, попробуйте очень больших.
• Без аккаунта и рекламы. Рыбы — лишь слой поверх страницы: Koi Pond не читает страницы, которые вы открываете.

## Pictures

One set, from `python promo/generator/render.py`: the koi on a page of our own, with no browser around it, as Edge
Add-ons asks, and Chrome's store takes the same.

### Screenshots (1280x800)

promo/out/store/screenshot-1-feed.png
promo/out/store/screenshot-2-pond.png
promo/out/store/screenshot-3-tune.png

### Small tile (440x280)

promo/out/store/promo-440x280.png

### Large tile (1400x560): Chrome's Marquee promo tile, Edge's Large promotional tile

promo/out/store/promo-1400x560.png

## Promo video

Chrome's Global promo video; Edge's YouTube video URL, under Store listings. From `python promo/generator/video.py`.

https://www.youtube.com/watch?v=BfvEPJHBFoA

## Single purpose description

Shows animated koi swimming over the web pages the user visits.

## Website

https://koi-pond.chengmarc.com/

## Support

https://github.com/chengmarc/koi-pond/issues

## Privacy policy URL

https://github.com/chengmarc/koi-pond/blob/main/promo/listing/PRIVACY.md

# Chrome Web Store only

## Category

Just for Fun

## Language

English (the listing's default; the package's other languages come from packaging/_locales/)

## Store icon (128x128)

packaging/icons/icon-128.png

## Official URL

koi-pond.chengmarc.com

## Permission justification

`activeTab` — puts the koi on the page where the user opens Koi Pond, also when the user has limited its site access in Chrome's settings.
`scripting` — adds the script that draws the koi to the page, and hands the fish from tab to tab.
`offscreen` — plays a short chime when a rare koi appears; a page can't play sound before it has been clicked.
`storage` — remembers the number and size of the fish, whether they're on, and where they are between tabs.
Access to all sites — so the same fish can follow the user to other tabs and pages, and be drawn over whatever page is in front. The page's content is never read or changed. If the user limits it in Chrome's settings, the koi stay in the tab where they were opened.

# Edge Add-ons only

## Category

Entertainment

## Extension logo (300x300)

promo/out/store/logo-300x300.png, from `python packaging/render_icons.py`

## Search terms

Each language has its own, in its store listing: at most 7 terms, 30 characters each, 21 words in all.

#### English

fish · koi · koi pond · aquarium · virtual pet · fish for cats · desktop pet

#### 简体中文

锦鲤 · 鱼 · 养鱼 · 鱼缸 · 水族馆 · 桌面宠物 · 给猫看的鱼

#### Español

peces · koi · pez koi · estanque koi · acuario · mascota virtual · peces para gatos

#### 日本語

鯉 · 錦鯉 · 鯉の池 · 魚 · アクアリウム · デスクトップペット · 猫が見る魚

#### Deutsch

Fische · Koi · Koiteich · Aquarium · virtuelles Haustier · Desktop-Haustier · Fische für Katzen

#### Français

poissons · koï · carpe koï · bassin koï · aquarium · animal virtuel · poissons pour chat

#### Português

peixes · koi · carpa koi · lago de carpas · aquário · bichinho virtual · peixes para gatos

#### Русский

рыбки · кои · карпы кои · пруд с кои · аквариум · виртуальный питомец · рыбки для кошек

# Firefox Add-ons only

## Package

dist/koi-pond-firefox-<version>.zip, listed on this site, for Firefox on desktop only (leave Android unticked).

## Add-on URL

koi-pond (addons.mozilla.org/firefox/addon/koi-pond/)

## Category

Games & Entertainment

## License

All Rights Reserved

## Do you use a minifier, bundler or other code generator?

No. The code in the package is the code in the repository.

## Notes to reviewer

No account or setup is needed. Open any ordinary web page: seven koi swim in. Click an empty spot to feed them, switch tabs and the same fish follow. The toolbar button sets how many and how big, and turns them off.

Access to all sites is needed because the fish are drawn over whichever page is in front and follow the user from tab to tab. The page is never read or changed, and the extension makes no network requests. `offscreen` appears in background.js for Chrome only; in Firefox that branch never runs. The code is the same as in the public repository: https://github.com/chengmarc/koi-pond
