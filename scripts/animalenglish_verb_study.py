"""Enrich individual verb lessons while retaining their original illustrations and audio."""
import html
import json
import re

# Four examples in the order past, past participle, -ing form, third person singular.
EXAMPLES = {
    "date": [
        ("The swans dated last summer.", "ハクチョウたちは昨年の夏に付き合っていた。"),
        ("The swans have dated before.", "ハクチョウたちは以前に付き合ったことがある。"),
        ("The two swans are dating.", "2羽のハクチョウは付き合っている。"),
        ("The swan dates its longtime friend.", "そのハクチョウは長年の友達と付き合っている。"),
    ],
    "add": [
        ("The rabbit added some salt.", "ウサギは塩を少し加えた。"),
        ("The rabbit has added some salt.", "ウサギは塩を少し加えたところだ。"),
        ("The rabbit is adding some salt.", "ウサギは塩を少し加えている。"),
        ("The rabbit adds salt to the soup.", "ウサギはスープに塩を加える。"),
    ],
    "agree": [
        ("The fox agreed with the owl.", "キツネはフクロウに賛成した。"),
        ("The fox has agreed to help.", "キツネは手伝うことに同意した。"),
        ("The fox nodded, agreeing with the owl.", "キツネはフクロウに賛成してうなずいた。"),
        ("The fox agrees with the owl.", "キツネはフクロウに賛成している。"),
    ],
    "arrive": [
        ("The penguin arrived yesterday.", "ペンギンは昨日到着した。"),
        ("The penguin has arrived.", "ペンギンはもう到着している。"),
        ("The penguin is arriving now.", "ペンギンは今、到着するところだ。"),
        ("The penguin arrives at noon every day.", "ペンギンは毎日正午に到着する。"),
    ],
    "ask": [
        ("The squirrel asked a question.", "リスは質問した。"),
        ("The squirrel has asked a question.", "リスは質問したところだ。"),
        ("The squirrel is asking a question.", "リスは質問している。"),
        ("The squirrel often asks questions.", "リスはよく質問する。"),
    ],
    "be": [
        ("The dog was tired. The puppies were tired, too.", "イヌは疲れていた。子犬たちも疲れていた。"),
        ("The dog has been busy all day.", "イヌは一日中忙しくしている。"),
        ("The dog is being very quiet today.", "イヌは今日、とてもおとなしくしている。"),
        ("The dog is kind.", "イヌは優しい。"),
    ],
    "become": [
        ("The bear became a teacher.", "クマは先生になった。"),
        ("The bear has become a teacher.", "クマは先生になった。"),
        ("The bear is becoming more confident.", "クマはだんだん自信をつけてきている。"),
        ("The bear becomes sleepy after lunch.", "クマは昼食後に眠くなる。"),
    ],
    "begin": [
        ("The birds began to sing.", "鳥たちは歌い始めた。"),
        ("The birds have begun to sing.", "鳥たちはもう歌い始めている。"),
        ("The birds are beginning to sing.", "鳥たちは歌い始めている。"),
        ("The bird begins to sing at dawn.", "その鳥は夜明けに歌い始める。"),
    ],
    "believe": [
        ("The fox believed the story.", "キツネはその話を信じた。"),
        ("The fox has always believed the story.", "キツネはずっとその話を信じてきた。"),
        ("Believing the story was a mistake.", "その話を信じたのは間違いだった。"),
        ("The fox believes the story.", "キツネはその話を信じている。"),
    ],
    "break": [
        ("The raccoon broke the cup.", "アライグマはカップを割った。"),
        ("The raccoon has broken the cup.", "アライグマはカップを割ってしまった。"),
        ("The raccoon is breaking a stick.", "アライグマは棒を折っている。"),
        ("The raccoon breaks sticks for the fire.", "アライグマは火を起こすために棒を折る。"),
    ],
    "bring": [
        ("The otter brought a gift.", "ラッコは贈り物を持ってきた。"),
        ("The otter has brought a gift.", "ラッコは贈り物を持ってきた。"),
        ("The otter is bringing lunch.", "ラッコは昼食を持ってくる途中だ。"),
        ("The otter brings lunch every day.", "ラッコは毎日昼食を持ってくる。"),
    ],
    "build": [
        ("The beaver built a dam.", "ビーバーはダムを作った。"),
        ("The beaver has built a dam.", "ビーバーはダムを作り終えた。"),
        ("The beaver is building a dam.", "ビーバーはダムを作っている。"),
        ("The beaver builds dams.", "ビーバーはダムを作る。"),
    ],
    "buy": [
        ("The koala bought some bread.", "コアラはパンを買った。"),
        ("The koala has bought some bread.", "コアラはパンを買ったところだ。"),
        ("The koala is buying some bread.", "コアラはパンを買っている。"),
        ("The koala buys bread every morning.", "コアラは毎朝パンを買う。"),
    ],
    "call": [
        ("The panda called its friend.", "パンダは友達に電話した。"),
        ("The panda has called its friend.", "パンダは友達に電話したところだ。"),
        ("The panda is calling its friend.", "パンダは友達に電話をかけている。"),
        ("The panda calls its friend every Sunday.", "パンダは毎週日曜日に友達に電話する。"),
    ],
    "carry": [
        ("The elephant carried a basket.", "ゾウはかごを運んだ。"),
        ("The elephant has carried the basket home.", "ゾウはかごを家に運んだ。"),
        ("The elephant is carrying a basket.", "ゾウはかごを運んでいる。"),
        ("The elephant carries fruit every day.", "ゾウは毎日果物を運ぶ。"),
    ],
    "change": [
        ("The rabbit changed its clothes.", "ウサギは服を着替えた。"),
        ("The rabbit has changed its clothes.", "ウサギは着替え終えた。"),
        ("The rabbit is changing its clothes.", "ウサギは着替えている。"),
        ("The rabbit changes its clothes every morning.", "ウサギは毎朝着替える。"),
    ],
    "check": [
        ("The owl checked the answer.", "フクロウは答えを確認した。"),
        ("The owl has checked the answer.", "フクロウは答えを確認済みだ。"),
        ("The owl is checking the answer.", "フクロウは答えを確認している。"),
        ("The owl always checks its answers.", "フクロウはいつも答えを確認する。"),
    ],
    "choose": [
        ("The cat chose a red hat.", "ネコは赤い帽子を選んだ。"),
        ("The cat has chosen a red hat.", "ネコは赤い帽子を選んだところだ。"),
        ("The cat is choosing a hat.", "ネコは帽子を選んでいる。"),
        ("The cat always chooses red.", "ネコはいつも赤を選ぶ。"),
    ],
    "clean": [
        ("The hedgehog cleaned the room.", "ハリネズミは部屋を掃除した。"),
        ("The hedgehog has cleaned the room.", "ハリネズミは部屋を掃除し終えた。"),
        ("The hedgehog is cleaning the room.", "ハリネズミは部屋を掃除している。"),
        ("The hedgehog cleans the room every day.", "ハリネズミは毎日部屋を掃除する。"),
    ],
    "climb": [
        ("The monkey climbed a tree.", "サルは木に登った。"),
        ("The monkey has climbed the tree.", "サルはその木に登った。"),
        ("The monkey is climbing a tree.", "サルは木に登っている。"),
        ("The monkey climbs trees easily.", "サルは簡単に木に登る。"),
    ],
    "come": [
        ("The wombat came to the party.", "ウォンバットはパーティーに来た。"),
        ("The wombat has come to help.", "ウォンバットは手伝いに来た。"),
        ("The wombat is coming home.", "ウォンバットは家に帰る途中だ。"),
        ("The wombat comes here every week.", "ウォンバットは毎週ここに来る。"),
    ],
    "compare": [
        ("The meerkat compared two maps.", "ミーアキャットは2枚の地図を比較した。"),
        ("The meerkat has compared the maps.", "ミーアキャットは地図を比較し終えた。"),
        ("The meerkat is comparing two maps.", "ミーアキャットは2枚の地図を比較している。"),
        ("The meerkat compares prices before shopping.", "ミーアキャットは買い物前に値段を比較する。"),
    ],
    "complete": [
        ("The alpaca completed the puzzle.", "アルパカはパズルを完成させた。"),
        ("The alpaca has completed the puzzle.", "アルパカはパズルを完成させたところだ。"),
        ("The alpaca is completing the puzzle.", "アルパカはパズルを完成させつつある。"),
        ("The alpaca completes a puzzle every week.", "アルパカは毎週パズルを一つ完成させる。"),
    ],
    "cook": [
        ("The koala cooked dinner.", "コアラは夕食を作った。"),
        ("The koala has cooked dinner.", "コアラは夕食を作り終えた。"),
        ("The koala is cooking dinner.", "コアラは夕食を作っている。"),
        ("The koala cooks dinner every day.", "コアラは毎日夕食を作る。"),
    ],
    "correct": [
        ("The orangutan corrected a mistake.", "オランウータンは間違いを訂正した。"),
        ("The orangutan has corrected the mistake.", "オランウータンはその間違いを訂正済みだ。"),
        ("The orangutan is correcting a mistake.", "オランウータンは間違いを訂正している。"),
        ("The orangutan corrects mistakes patiently.", "オランウータンは根気よく間違いを訂正する。"),
    ],
    "cost": [
        ("The otter's lunch cost five dollars.", "ラッコの昼食は5ドルだった。"),
        ("The repair has cost the otter a lot of money.", "修理でラッコは多くのお金を使った。"),
        ("Running the shop is costing the otter a lot of money.", "店の運営でラッコは多くのお金を使っている。"),
        ("The otter's lunch costs five dollars.", "ラッコの昼食は5ドルだ。"),
    ],
    "lose": [
        ("The seal lost its hat.", "アザラシは帽子をなくした。"),
        ("The seal has lost its hat.", "アザラシは帽子をなくしてしまった。"),
        ("The seal is losing its balance.", "アザラシはバランスを崩しかけている。"),
        ("The seal often loses its keys.", "アザラシはよく鍵をなくす。"),
    ],
    "create": [
        ("The raccoon created a lamp.", "アライグマはランプを作った。"),
        ("The raccoon has created a lamp.", "アライグマはランプを作り上げた。"),
        ("The raccoon is creating a lamp.", "アライグマはランプを作っている。"),
        ("The raccoon creates new designs.", "アライグマは新しいデザインを生み出す。"),
    ],
    "cut": [
        ("The squirrel cut an apple in half.", "リスはリンゴを半分に切った。"),
        ("The squirrel has cut the apple in half.", "リスはリンゴを半分に切ったところだ。"),
        ("The squirrel is cutting an apple.", "リスはリンゴを切っている。"),
        ("The squirrel cuts apples every morning.", "リスは毎朝リンゴを切る。"),
    ],
    "dance": [
        ("The foxes danced last night.", "キツネたちは昨夜踊った。"),
        ("The foxes have danced together before.", "キツネたちは以前にも一緒に踊ったことがある。"),
        ("The foxes are dancing together.", "キツネたちは一緒に踊っている。"),
        ("The fox dances every evening.", "キツネは毎晩踊る。"),
    ],
}

NOTES = {
    "date": "名詞の date は「日付」「デート」。動詞では「付き合う、デートする」を意味します。ing形では語末の e を取って dating にします。",
    "agree": "賛成している状態を表すときは、通常、現在形を使います。agreeing は分詞などとしても使われます。",
    "be": "現在形は主語により am / are / is。過去形は was / were。being は一時的な振る舞いを表す進行形などで使います。",
    "believe": "信じているという状態を表すときは通常、進行形にしません。believing は動名詞・分詞として使えます。",
    "begin": "過去形 began と過去分詞 begun は異なります。ing形は n を重ねて beginning。",
    "carry": "子音字＋y で終わるので、過去形・三単現では y が i に変わります。ing形は carrying。",
    "choose": "過去形 chose と過去分詞 chosen を混同しないようにしましょう。",
    "come": "原形と過去分詞は同じ come。過去形は came。",
    "cost": "「費用がかかる」の意味での過去形と過去分詞は、原形と同じ cost です。",
    "cut": "原形・過去形・過去分詞がすべて cut。ing形は t を重ねて cutting。",
    "dance": "語末の e を取って ing を付けると dancing になります。",
}

CSS = '.verb-heading h3{font-size:16px;line-height:1.5;margin:0}.verb-study-examples{margin:12px 0 0;padding:12px 0 0;border-top:1px solid #e5ded3}.verb-study-examples h4{font-size:15px;margin:0 0 8px}.verb-study-examples ul{list-style:none;padding:0;margin:0}.verb-study-examples li+li{margin-top:10px;padding-top:8px;border-top:1px solid #e5ded3}.verb-study-examples .form-label{font-size:12px;color:#75634f;font-weight:700}.verb-study-examples p{margin:2px 0}.verb-study-examples [lang=en]{font-size:16px}.verb-forms .form-note{margin-top:9px;font-size:13px}'

def h(s):
    return html.escape(s, quote=True)

def enhance_verb_page(page, examples=None):
    """Only individual pages with existing, complete four-form tables are enriched."""
    if 'class="verb-study-examples"' in page or 'class="form-note"' in page:
        return page
    section = re.search(r'<section class="verb-forms">.*?</section>', page, re.S)
    if not section:
        return page
    forms = re.findall(r'<dd lang="en">([^<]+)</dd>', section[0])
    if len(forms) != 4:
        return page  # e.g. born and modal auxiliaries
    word = html.unescape(re.search(r'<h2 lang="en">([^<]+)</h2>', page)[1])
    meaning = html.unescape(re.search(r'<p class="meaning">([^<]*)</p>', page)[1])
    title = f'{word}：{meaning}｜過去形・過去分詞・ing形・三単現｜どうぶつ英単語'
    past, pp, ing, third = map(html.unescape, forms)
    desc = f'{word}（{meaning}）の活用：過去形 {past}、過去分詞 {pp}、ing形 {ing}、三単現 {third}。動物のイラストと例文、日本語訳で学習。'
    updated = section[0].replace('<strong>動詞の活用</strong>', f'<h3>{h(word)} の活用：過去形・過去分詞・ing形・三単現</h3>')
    updated = updated.replace('<dt>三単現</dt>', '<dt>三単現（3人称単数現在）</dt>')
    note = NOTES.get(word, '')
    extra = f'<p class="form-note">{h(note)}</p>' if note else ''
    if examples is None:
        examples = EXAMPLES.get(word)
    if examples:
        labels = ["過去形", "過去分詞（現在完了形）", "現在進行形（be動詞 ＋ ing形）", "三単現"]
        if word in ("agree", "believe"):
            labels[2] = "ing形（分詞）" if word == "agree" else "ing形（動名詞）"
        items = []
        for label, (en, ja) in zip(labels, examples):
            items.append(f'<li><span class="form-label">{h(label)}</span><p lang="en">{h(en)}</p><p>{h(ja)}</p></li>')
        extra += '<section class="verb-study-examples"><h4>活用別の例文</h4><ul>' + ''.join(items) + '</ul></section>'
    updated = updated.replace('</section>', extra + '</section>', 1)
    page = page[:section.start()] + updated + page[section.end():]
    page = re.sub(r'<title>.*?</title>', lambda _: f'<title>{h(title)}</title>', page, count=1)
    page = re.sub(r'<meta name="description" content="[^"]*">', lambda _: f'<meta name="description" content="{h(desc)}">', page, count=1)
    page = re.sub(r'<meta property="og:title" content="[^"]*">', lambda _: f'<meta property="og:title" content="{h(title)}">', page, count=1)
    page = page.replace('</style>', CSS+'</style>', 1)
    # Preserve existing structured-data block, updating its title and description.
    def update_json(m):
        data = json.loads(m[1])
        for node in data.get("@graph", []):
            if "LearningResource" in node.get("@type", []):
                node["name"] = title
                node["description"] = desc
        return '<script type="application/ld+json">' + json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c") + '</script>'
    page = re.sub(r'<script type="application/ld\+json">(.*?)</script>', update_json, page, count=1, flags=re.S)
    return page
