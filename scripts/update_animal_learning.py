"""Update only specified study notes. See animalenglish/AGENTS.md."""
import json
from pathlib import Path

from animalenglish_learning import add_notes, render
from register_animal import SITE, build, cli, prepare, publish, require


def update(batch, temp, dry):
    rows, _, _, base, db, _, lessons, originals = prepare(batch, temp)
    seen = set()
    expected = {}
    for row in rows:
        require(isinstance(row, dict) and set(row) in ({'id', 'learning'}, {'number', 'learning'}),
                'Specify learning and exactly one of number or id')
        key = 'id' if 'id' in row else 'number'
        matches = [x for x in lessons if x[key] == str(row[key])]
        require(len(matches) == 1, f'Unknown or ambiguous {key}: {row[key]}')
        lesson = matches[0]
        ident = lesson['id']
        require(ident not in seen, f'Duplicate target: {ident}')
        seen.add(ident)
        patch = row['learning']
        render(patch)
        old = lesson.get('learning', {})
        changed = [k for k in patch if patch[k] != old.get(k)]
        if not changed:
            continue
        lesson['learning'] = {**old, **patch}
        rel = Path('word') / (ident + '.html')
        page = (base/rel).read_text('utf8')
        if old:
            block = render(old)
            require(page.count(block) == 1, f'Unexpected learning block: {ident}')
            page = page.replace(block, render(lesson['learning']), 1)
        else:
            page = add_notes(page, lesson)
        (base/rel).write_text(page, encoding='utf8')
        expected[rel] = (base/rel).read_bytes()
        print('Preview' if dry else 'Updating', ident, *changed)
    if not expected:
        print('No changes')
        return
    db.write_text(json.dumps(lessons, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    expected[db.relative_to(base)] = db.read_bytes()
    build.main()
    for rel, before in originals.items():
        require((base/rel).read_bytes() == expected.get(rel, before), f'Unexpected build diff: {rel}')
    if not dry:
        publish([(base/rel, SITE/rel, originals[rel]) for rel in expected])


if __name__ == '__main__':
    cli(update, __doc__)
