"""Package the extension (src/extension/ and src/shared/) as a browser extension:
add the manifest and icons, then zip. src/index.html and src/site/ are the
website's own (koi-pond.chengmarc.com) and are not packaged.

    dist/koi-pond-chrome-<ver>.zip      Chrome Web Store + Edge Add-ons

The package is staged unpacked in build/chrome/ and kept there for "Load
unpacked" testing.

Run from anywhere:  python packaging/build.py
"""
import json
import shutil
import zipfile
from pathlib import Path

PACKAGING = Path(__file__).resolve().parent
ROOT = PACKAGING.parent
DIST = ROOT / 'dist'
BUILD = ROOT / 'build'


def stage(target: str, manifest: dict) -> Path:
    out = BUILD / target
    shutil.rmtree(out, ignore_errors=True)
    out.mkdir(parents=True)
    (out / 'src').mkdir()
    shutil.copytree(ROOT / 'src' / 'shared', out / 'src' / 'shared')
    shutil.copytree(ROOT / 'src' / 'extension', out / 'src' / 'extension')
    shutil.copytree(PACKAGING / 'icons', out / 'icons')
    (out / 'manifest.json').write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    return out


def pack(folder: Path, zip_path: Path) -> None:
    zip_path.unlink(missing_ok=True)
    with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as z:
        for f in sorted(folder.rglob('*')):
            if f.is_file():
                z.write(f, f.relative_to(folder).as_posix())


def main() -> None:
    shutil.rmtree(DIST, ignore_errors=True)
    DIST.mkdir()
    base = json.loads((PACKAGING / 'manifest.json').read_text(encoding='utf-8'))
    version = base['version']
    # Firefox would be a second target: its manifest needs background.scripts
    # in place of service_worker, and a gecko ID.
    targets = {'chrome': base}
    for target, manifest in targets.items():
        folder = stage(target, manifest)
        zip_path = DIST / f'koi-pond-{target}-{version}.zip'
        pack(folder, zip_path)
        files = sum(1 for f in folder.rglob('*') if f.is_file())
        print(f'{zip_path.relative_to(ROOT)}  {files} files, {zip_path.stat().st_size / 1024:.0f} KB')


if __name__ == '__main__':
    main()
