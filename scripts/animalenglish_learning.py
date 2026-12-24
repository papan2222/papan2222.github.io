"""Optional study notes shared by registration and individual pages."""
from html import escape

LABELS = {'tip': 'Learning TIP', 'expressions': 'よく使う表現',
          'synonyms': '類義語との違い', 'related': '関連語・派生語（反意語を含む）'}
CSS = ('.learning{margin-top:12px;padding:16px;background:white;border-radius:12px;'
       'box-shadow:0 2px 8px #0001;overflow-wrap:anywhere}'
       '.learning h3{font-size:16px;color:#75634f;margin:0 0 6px}'
       '.learning p{margin:0;white-space:pre-line}'
       '.learning section+section{margin-top:16px;padding-top:12px;border-top:1px solid #e5ded3}'
       '.learning dl,.learning dd{margin:0}.learning dt{font-weight:700}'
       '.learning dd+dt{margin-top:10px}')


def render(data):
    if not isinstance(data, dict) or not data or data.keys() - LABELS.keys():
        raise ValueError('Expected learning fields: ' + ', '.join(LABELS))
    sections = []
    for key, title in LABELS.items():
        if key not in data:
            continue
        value = data[key]
        if key == 'expressions':
            if not isinstance(value, list) or not 1 <= len(value) <= 5:
                raise ValueError('Expected 1–5 expressions')
            seen = set()
            items = []
            for pair in value:
                if not (isinstance(pair, list) and len(pair) == 2 and
                        all(isinstance(s, str) and s.strip() for s in pair)):
                    raise ValueError('Expected [English, Japanese]')
                en, ja = pair
                norm = ' '.join(en.casefold().split())
                if norm in seen:
                    raise ValueError(f'Duplicate expression: {en}')
                seen.add(norm)
                items.append(f'<dt lang="en">{escape(en)}</dt><dd>{escape(ja)}</dd>')
            body = '<dl>' + ''.join(items) + '</dl>'
        else:
            if not isinstance(value, str) or not value.strip():
                raise ValueError(f'Expected text for {key}')
            body = f'<p>{escape(value)}</p>'
        sections.append(f'<section><h3>{title}</h3>{body}</section>')
    return '<div class="learning">' + ''.join(sections) + '</div>'


def add_notes(page, lesson):
    if 'learning' not in lesson:
        return page
    marker = '</div><nav class="lesson-nav"'
    if page.count(marker) != 1:
        raise ValueError('Cannot locate end of gallery')
    return page.replace('</style>', CSS + '</style>', 1).replace(
        marker, '</div>' + render(lesson['learning']) + '<nav class="lesson-nav"', 1)
