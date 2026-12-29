# Firefox Add-ons

## Upload

### Package

`dist/koi-pond-firefox-<version>.zip`, listed on this site, for Firefox on desktop only (leave Android unticked).

### Do you use a minifier, bundler or other code generator?

No. The code in the package is the code in the repository.

## Describe Add-on

### Add-on URL

koi-pond (addons.mozilla.org/firefox/addon/koi-pond/)

### Name and summary

`appName` and `appDescription` in `packaging/_locales/<language>/messages.json`, each language into its own listing. A new
version doesn't change them here (seen with 1.1.1). `python3 promo/firefox_listing.py` shows what would change in the
name, summary, description and captions, in every language; with `--send` it fills them in.

### Description

[description.md](description.md), each language into its own listing.

### Category

Games & Entertainment

### Website

https://koi-pond.chengmarc.com/

### License

All Rights Reserved

### Privacy policy

https://github.com/chengmarc/koi-pond/blob/main/promo/listing/PRIVACY.md

### Notes to reviewer

```text
No account or setup is needed. Open any ordinary web page: seven koi swim in. Click an empty spot to feed them, switch tabs and the same fish follow. The toolbar button sets how many and how big, and turns them off.

Access to all sites is needed because the fish are drawn over whichever page is in front and follow the user from tab to tab. The page is never read or changed, and the extension makes no network requests. `offscreen` appears in background.js for Chrome only; in Firefox that branch never runs. The code is the same as in the public repository: https://github.com/chengmarc/koi-pond
```

## Images

### Screenshots (1280x800)

```text
promo/out/store/en/screenshot-1-en.png
promo/out/store/en/screenshot-2-en.png
```

One set for every language: Firefox can't localize the pictures, only their captions.

### Screenshot captions

In the order of the screenshots, in each language.

#### English

```text
Click to feed them. Click an empty spot to drop a pinch of food, and they come for it.
Choose how many and how big. From 3 fish to 20, and from very small to very big.
```

#### Español

```text
Un clic y a comer. Haz clic en un espacio vacío, y los koi vienen enseguida.
Tú decides cuántos y de qué tamaño. De 3 a 20 peces, de muy pequeños a muy grandes.
```

#### Français

```text
Un clic, et à table ! Cliquez dans un espace vide, et les carpes accourent.
Leur nombre, leur taille : à vous de choisir. De 3 à 20 poissons, de très petits à très grands.
```

#### Português

```text
Um clique e é hora de comer. Clique num espaço vazio, e as carpas logo aparecem.
Você escolhe quantas e de que tamanho. De 3 a 20 peixes, de muito pequenos a muito grandes.
```

#### Deutsch

```text
Ein Klick, und es gibt Futter. Klick auf eine freie Stelle, und schon kommen sie angeschwommen.
So viele und so groß, wie du magst. 3 bis 20 Fische, von sehr klein bis sehr groß.
```

#### Русский

```text
Один щелчок — и время обеда. Щёлкните по пустому месту, и рыбы тут же приплывут.
Сколько и каких — решать вам. От 3 до 20 рыб, от очень маленьких до очень больших.
```

#### 简体中文

```text
点一下，喂喂鱼。在网页空白的地方撒点鱼食，它们很快就围过来。
养几条、养多大，都随你。少则 3 条，多则 20 条，个头从很小到很大。
```

#### 日本語

```text
クリックで、えさやり。余白をクリックしてえさをまくと、鯉たちが集まってきます。
数も大きさも、お好みで。3 匹から 20 匹まで。大きさは 5 段階。
```

## Additional Details

### Home page

https://koi-pond.chengmarc.com/
