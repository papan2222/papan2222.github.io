"""Verify five consecutive lessons and export X JPEGs outside the site."""
import argparse
import json
import re
import shutil
import subprocess
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.request import urlopen
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
SITE = 'https://papan2222.github.io/'
BASE = ROOT / 'animalenglish'


def check(ok, detail):
    if not ok:
        raise ValueError(detail)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('start', type=int)
    parser.add_argument('output', type=Path)
    parser.add_argument('--live', action='store_true', help='compare published files')
    args = parser.parse_args()

    def verify(path):
        url = SITE + path.relative_to(ROOT).as_posix()
        if args.live:
            with urlopen(url, timeout=30) as response:
                check(response.read() == path.read_bytes(), 'Published file differs: ' + url)
        return url

    sitemap = ROOT / 'sitemap.xml'
    verify(sitemap)
    urls = [e.text for e in ET.parse(sitemap).iterfind('.//{*}loc')]
    index = BASE / 'index.html'
    verify(index)
    listing = index.read_text(encoding='utf8')
    lessons = json.loads((BASE / 'lessons.json').read_text(encoding='utf8'))
    images = []
    for n in range(args.start, args.start + 5):
        rows = [row for row in lessons if row['number'] == str(n)]
        check(len(rows) == 1, f'No.{n}: expected one lesson')
        row = rows[0]
        key = row['id']
        page = BASE / 'word' / (key + '.html')
        url = verify(page)
        body = page.read_text(encoding='utf8')
        word = re.search(r'<h2 lang="en">(.*?)</h2>', row['html'])[1]
        src = re.search(r'<img src="([^"]+)"', row['html'])[1]
        image = BASE / src
        image_url = verify(image)
        check(f'href="word/{page.name}"' in listing and urls.count(url) == 1, key + ': links')
        for tag in (f'<title>{word}', f'name="description" content="{word}',
                    f'rel="canonical" href="{url}"', f'property="og:url" content="{url}"',
                    f'property="og:image" content="{image_url}"', f'src="../{src}"',
                    'name="twitter:card" content="summary_large_image"'):
            check(tag in body, key + ': ' + tag)
        graphs = re.findall(r'<script type="application/ld\+json">(.*?)</script>', body, re.S)
        check(any(node.get('url') == url for g in graphs
                  for node in json.loads(g).get('@graph', [])), key + ': JSON-LD')
        for i in (1, 2):
            audio = f'audio/{key}-{i}.mp3'
            check(f'data-audio="../{audio}"' in body and
                  f'data-audio="{audio}"' in listing, audio)
            verify(BASE / audio)
            subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-xerror', '-i',
                            str(BASE / audio), '-map', '0:a:0', '-f', 'null', '-'], check=True)
        images.append((n, key, image))
        print(n, key, 'OK')

    args.output.mkdir(parents=True, exist_ok=True)
    files = []
    for n, key, image in images:
        dest = args.output / f'{n}-{key}.jpg'
        subprocess.run([shutil.which('magick') or 'convert', str(image), '-background',
                        'white', '-alpha', 'remove', '-colorspace', 'sRGB', '-strip',
                        '-sampling-factor', '4:4:4', '-quality', '95', str(dest)], check=True)
        check(0 < dest.stat().st_size < 5000000, dest)
        files.append(dest)
    with ZipFile(args.output / f'X-{args.start}-{args.start+4}.zip', 'w') as archive:
        for file in files:
            archive.write(file, file.name)


if __name__ == '__main__':
    main()
