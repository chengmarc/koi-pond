"""Package the extension (src/extension/ and src/shared/) as a browser extension:
add the manifest, its translations (_locales/) and icons, then zip. src/site/ is the
website's own (koi-pond.chengmarc.com) and is not packaged, nor is shared/app-icon.svg, which the icons are made from.

    dist/koi-pond-chrome-<ver>.zip      Chrome Web Store + Edge Add-ons
    dist/koi-pond-firefox-<ver>.zip     Firefox Add-ons (AMO)

Each package is staged unpacked in build/<target>/ and kept there for "Load
unpacked" / about:debugging testing.

Run from anywhere:  python packaging/build.py
"""
import json
import re
import shutil
import zipfile
from pathlib import Path

PACKAGING = Path(__file__).resolve().parent
ROOT = PACKAGING.parent
DIST = ROOT / 'dist'
BUILD = ROOT / 'build'
# The name, description and shortcut in each language src/extension/i18n.js has. The
# stores list a package's languages from this folder, not from i18n.js.
LOCALES = PACKAGING / '_locales'
LIMITS = {'appName': 75, 'appShortName': 12, 'appDescription': 132}   # Chrome's, which the stores enforce

# Firefox needs a stable add-on ID, which can never change once it's on AMO, and, for new
# listings, a declaration of what data leaves the browser: none does. 140 is the first
# version that reads the declaration.
GECKO = {
    'id': 'koi-pond@chengmarc.com',
    'strict_min_version': '140.0',
    'data_collection_permissions': {'required': ['none']},
}


def check_locales() -> None:
    """Every language in i18n.js has its _locales/ entry, with every message, each within its limit."""
    text = (ROOT / 'src' / 'extension' / 'i18n.js').read_text(encoding='utf-8')
    spoken = re.findall(r"^    '([\w-]+)': \{", text, re.M)
    have = {d.name for d in LOCALES.iterdir() if d.is_dir()}
    missing = [code for code in spoken if code.replace('-', '_') not in have]
    if missing:
        raise SystemExit(f'i18n.js speaks {missing} but packaging/_locales/ has no folder for them')
    keys = set(json.loads((LOCALES / 'en' / 'messages.json').read_text(encoding='utf-8')))
    for folder in sorted(LOCALES.iterdir()):
        messages = json.loads((folder / 'messages.json').read_text(encoding='utf-8'))
        if set(messages) != keys:
            raise SystemExit(f'_locales/{folder.name} has {sorted(set(messages))}, en has {sorted(keys)}')
        for key, limit in LIMITS.items():
            if len(messages[key]['message']) > limit:
                raise SystemExit(f'_locales/{folder.name}: {key} is over {limit} characters')


def firefox(base: dict) -> dict:
    """Firefox runs background.js on a hidden page, not in a service worker. That page plays the chime itself, so
    there's no offscreen permission, which Firefox doesn't have."""
    return {
        **base,
        'permissions': [p for p in base['permissions'] if p != 'offscreen'],
        'background': {'scripts': [base['background']['service_worker']]},
        'browser_specific_settings': {'gecko': GECKO},
    }


def stage(target: str, manifest: dict) -> Path:
    out = BUILD / target
    shutil.rmtree(out, ignore_errors=True)
    out.mkdir(parents=True)
    (out / 'src').mkdir()
    shutil.copytree(ROOT / 'src' / 'shared', out / 'src' / 'shared', ignore=shutil.ignore_patterns('app-icon.svg'))
    shutil.copytree(ROOT / 'src' / 'extension', out / 'src' / 'extension')
    shutil.copytree(PACKAGING / 'icons', out / 'icons')
    shutil.copytree(LOCALES, out / '_locales')
    (out / 'manifest.json').write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    return out


def pack(folder: Path, zip_path: Path) -> None:
    zip_path.unlink(missing_ok=True)
    with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as z:
        for f in sorted(folder.rglob('*')):
            if f.is_file():
                z.write(f, f.relative_to(folder).as_posix())


def main() -> None:
    # Only this script's own packages: dist/site/ is the website (build_site.py).
    DIST.mkdir(exist_ok=True)
    for old in DIST.glob('koi-pond-*.zip'):
        old.unlink()
    base = json.loads((PACKAGING / 'manifest.json').read_text(encoding='utf-8'))
    version = base['version']
    check_locales()
    targets = {'chrome': base, 'firefox': firefox(base)}
    for target, manifest in targets.items():
        folder = stage(target, manifest)
        zip_path = DIST / f'koi-pond-{target}-{version}.zip'
        pack(folder, zip_path)
        files = sum(1 for f in folder.rglob('*') if f.is_file())
        print(f'{zip_path.relative_to(ROOT)}  {files} files, {zip_path.stat().st_size / 1024:.0f} KB')


if __name__ == '__main__':
    main()
