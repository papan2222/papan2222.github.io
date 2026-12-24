"""Register a batch from a JSON array. See animalenglish/AGENTS.md."""
import argparse
import json
import re
import shutil
import subprocess
import tempfile
from html import escape
from pathlib import Path

from animalenglish_learning import render
import build_animalenglish as build

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'animalenglish'
LABELS = ('過去形', '過去分詞', 'ing形', '三単現')


def require(ok, message):
    if not ok:
        raise ValueError(message)


def fields(values, count):
    require(isinstance(values, list) and len(values) == count, f'{count} items required')
    for value in values:
        require(isinstance(value, str) and value.strip() and len(value.splitlines()) == 1
                and '\n' not in value and '\r' not in value, 'Expected nonempty single line')
    return [s.strip() for s in values]


def unique_keys(pairs):
    require(len(dict(pairs)) == len(pairs), 'Duplicate JSON key')
    return dict(pairs)


def lesson(row, master, used):
    require(isinstance(row, dict), 'Each lesson must be an object')
    required = {'number', 'word', 'image', 'pos', 'ipa', 'meaning', 'en', 'ja'}
    supplied = set(row) - {'verb', 'learning'}
    require(supplied == required, f'Check fields: {supplied ^ required}')
    n = row['number']
    require(type(n) is int and n in master and n not in used, f'Invalid or used number: {n}')
    used.add(n)
    word = master[n]
    require(row['word'] == word, f'No.{n} should be {word}')
    slug = re.sub('[^a-z0-9]+', '-', word.lower()).strip('-')
    require(slug, 'Invalid word')
    key = slug + '-1'
    src = f'images/{n:04}_{slug}.webp'
    pos, ipa, meaning, en, ja = map(escape, fields(
        [row[k] for k in ('pos', 'ipa', 'meaning', 'en', 'ja')], 5))
    result = dict(id=key, number=str(n))
    if 'learning' in row:
        render(row['learning'])
        result['learning'] = row['learning']
    extra = ''
    verb = bool({'動詞', '自動詞', '他動詞'}.intersection(re.split('[・、/／ ]+', pos)))
    require(verb == ('verb' in row), f'{word}: check pos and verb')
    if verb:
        data = row['verb']
        kind = data['type']
        require(kind in ('規則動詞', '不規則動詞'), 'Invalid verb type')
        forms = fields(data['forms'], 4)
        pairs = data['examples']
        require(isinstance(pairs, list) and len(pairs) == 4, 'Need four verb examples')
        result['verb_examples'] = [fields(pair, 2) for pair in pairs]
        items = ''.join(f'<div><dt>{label}</dt><dd lang="en">{escape(form)}</dd></div>'
                        for label, form in zip(LABELS, forms))
        extra = ('<section class="verb-forms"><div class="verb-heading">'
                 f'<strong>動詞の活用</strong><span>{kind}</span></div><dl>{items}</dl></section>')
    w = escape(word)
    result['html'] = (
        f'<article id="{key}"><img src="{src}" alt="{w} の動物イラスト" loading="lazy">'
        f'<div class="copy"><span class="number">No.{n}</span><h2 lang="en">{w}</h2>'
        f'<p class="meaning">{meaning}</p><p class="word-meta">{pos} ／ [{ipa}]</p>'
        f'<p>{en}</p><p>{ja}</p>'
        f'<button type="button" class="speak" data-audio="audio/{key}-1.mp3" data-word="{w}">🔊 単語</button> '
        f'<button type="button" class="speak" data-audio="audio/{key}-2.mp3" data-word="{en}">🔊 例文</button>'
        f'{extra}</div></article>')
    return result, src


def convert(source, webp, jpg):
    from PIL import Image, ImageOps
    with Image.open(source, formats=['JPEG', 'PNG', 'WEBP']) as im:
        require(not getattr(im, 'is_animated', False), 'Still images only')
        rgba = ImageOps.exif_transpose(im).convert('RGBA')
        rgb = Image.new('RGB', rgba.size, 'white')
        rgb.paste(rgba, mask=rgba.getchannel('A'))
        rgb.save(webp, quality=92, method=6)
        for quality in (95, 90, 85, 80, 75):
            rgb.save(jpg, quality=quality, subsampling=0, optimize=True)
            if jpg.stat().st_size < 5_000_000:
                return
        raise ValueError(f'JPEG too large: {source}')


def publish(changes):
    # Save original bytes before replacing generated files. Never overwrite new paths.
    undo = []
    try:
        for source, target, original in changes:
            target.parent.mkdir(parents=True, exist_ok=True)
            if original is None:
                with target.open('xb') as out:
                    undo.append((target, None))
                    out.write(source.read_bytes())
            else:
                require(target.read_bytes() == original, f'Concurrent edit: {target}')
                undo.append((target, original))
                source.replace(target)
    except BaseException:
        for path, old in reversed(undo):
            if old is None:
                path.unlink(missing_ok=True)
            else:
                path.write_bytes(old)
        raise


def prepare(batch, temp):
    rows = json.loads(batch.read_text('utf-8-sig'), object_pairs_hook=unique_keys)
    require(isinstance(rows, list) and rows, 'Expected nonempty JSON array')
    def git(*args):
        return subprocess.check_output(['git', *args], cwd=ROOT, text=True)
    require(not git('status', '--porcelain', '--', 'animalenglish'), 'Commit animalenglish changes first')
    tracked = set(git('ls-files', 'animalenglish').splitlines())
    master = {int(n): w for n, w in (line.split('\t', 1) for line in
              (SITE/'master.tsv').read_text('utf-8-sig').splitlines() if line.strip())}
    base = temp / 'animalenglish'
    base.mkdir()
    (base/'images').mkdir()
    shutil.copytree(SITE/'word', base/'word')
    for name in ('master.tsv', 'template.html', 'lessons.json', 'index.html'):
        shutil.copy2(SITE/name, base/name)
    db = base/'lessons.json'
    raw = db.read_text('utf8')
    old = json.loads(raw, object_pairs_hook=unique_keys)
    originals = {p.relative_to(base): p.read_bytes() for p in
                 [db, base/'index.html', *(base/'word').glob('*.html')]}
    build.root = base
    build.main()
    require(all(originals.get(p.relative_to(base)) == p.read_bytes()
                for p in base.rglob('*.html') if p.name != 'template.html'),
            'Existing pages differ from build. Check checkout and generated files.')
    return rows, tracked, master, base, db, raw, old, originals


def register(batch, temp, dry):
    rows, tracked, master, base, db, raw, old, originals = prepare(batch, temp)
    used = {int(x['number'].split('-')[0]) for x in old}
    keys = {x['id'].lower() for x in old}
    words = {master[n].casefold() for n in used}
    additions, changes = [], []
    for row in rows:
        item, src = lesson(row, master, used)
        key = item['id']
        require(key not in keys, f'Duplicate id: {key}')
        keys.add(key)
        word = row['word'].casefold()
        require(word not in words, f'Duplicate word: {word}')
        words.add(word)
        for rel in (src, f'word/{key}.html', f'audio/{key}-1.mp3', f'audio/{key}-2.mp3'):
            require('animalenglish/'+rel not in tracked and not (SITE/rel).exists(), rel)
        image = Path(row['image'])
        require(image.name == row['image'], 'Use image filename only')
        jpg = temp / f"{item['number']}-{key}.jpg"
        target = batch.parent/'X'/jpg.name
        require(not target.exists(), str(target))
        convert(batch.parent/image, base/src, jpg)
        changes.extend([(jpg, target, None), (base/src, SITE/src, None)])
        additions.append(item)
    suffix = json.dumps(additions, ensure_ascii=False, indent=2)[1:]
    db.write_text(raw.rstrip()[:-1].rstrip() + ',' + suffix + '\n', encoding='utf8')
    require(json.loads(db.read_text('utf8')) == old + additions, 'Append failed')
    build.main()
    for p in [*(base/'word').glob('*.html'), base/'index.html', db]:
        rel = p.relative_to(base)
        before = originals.get(rel)
        if p.read_bytes() != before:
            changes.append((p, SITE/rel, before))
    if not dry:
        publish(changes)
    print('Preview' if dry else 'Registered', *(x['id'] for x in additions))


def cli(action, description):
    parser = argparse.ArgumentParser(description=description)
    parser.add_argument('batch', type=Path)
    parser.add_argument('--dry-run', action='store_true')
    args = parser.parse_args()
    try:
        with tempfile.TemporaryDirectory(dir=ROOT) as folder:
            action(args.batch.resolve(), Path(folder), args.dry_run)
    except (ValueError, KeyError, TypeError, OSError) as error:
        parser.error(str(error))


if __name__ == '__main__':
    cli(register, __doc__)
