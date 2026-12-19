"""Import the original downloaded Stitch v2 export. Python/lxml needed only to re-import."""
from pathlib import Path
from lxml import html
import re, json, hashlib, shutil

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'design/stitch-v2/stitch_white_transfer_visual_identity_concept'
PUBLIC = ROOT / 'public'
SCREENS = {
    'home-desktop-light': ('1440_px', 'Главная — Компьютер (1440 px)'),
    'home-mobile-light': ('390_px', 'Главная — Телефон (390 px)'),
    'home-desktop-dark': ('_7', 'Главная — Компьютер (Тёмная схема)'),
    'home-mobile-dark': ('_8', 'Главная — Телефон (Тёмная схема)'),
    'route-desktop-light': ('_4', 'Направление Ростов-на-Дону ↔ Донецк (ПК)'),
    'route-mobile-light': ('_5', 'Направление Ростов-на-Дону ↔ Донецк (Телефон)'),
    'route-desktop-dark': ('_9', 'Направление Ростов-на-Дону ↔ Донецк (Тёмная схема, ПК)'),
    'route-mobile-dark': ('_10', 'Направление Ростов-на-Дону ↔ Донецк (Тёмная схема, Телефон)'),
    'menu-light': ('_6', 'Мобильное меню'),
    'menu-dark': ('_11', 'Мобильное меню (Тёмная схема)'),
    'form-states': ('_1', 'Двухшаговая форма и состояния'),
    'request-states': ('_2', 'Запрос принят и ошибки'),
    'geography': ('_3', 'Поиск географии'),
    'motion-spec': ('wordpress', 'Спецификация движения и адаптации (WordPress)'),
}

def sha(b): return hashlib.sha256(b).hexdigest()
def markup(e): return html.tostring(e, encoding='unicode', with_tail=False)
def tree(folder): return html.fromstring((SOURCE/folder/'code.html').read_text(encoding='utf-8'))

def transform(source, key):
    source = re.sub(r'<script src="https://cdn.tailwindcss.com[^>]*></script>', '<link rel="stylesheet" href="../assets/stitch.css">', source)
    source = re.sub(r'<script id="tailwind-config">.*?</script>', '', source, flags=re.S)
    # Replace only the old WT monogram, preserving its allocated width and height.
    def logo(m):
        svg = m[0]
        if 'M9 19 L16 45' not in svg: return svg
        w = re.search(r'width="(\d+)"', svg)[1]
        h = re.search(r'height="(\d+)"', svg)[1]
        color = 'dark' if key.endswith('-dark') else 'light'
        return f'<img data-brand-logo="concept-02" src="../assets/brand/logo-on-{color}.svg" width="{w}" height="{h}" alt="" aria-hidden="true">'
    source = re.sub(r'<svg\b.*?</svg>', logo, source, flags=re.S)
    # Retain exact image bytes. Shared photos are deduplicated by content hash.
    for image in (SOURCE/SCREENS[key][0]/'images').glob('*'):
        dest = PUBLIC/'assets/media'/f'{sha(image.read_bytes())[:16]}{image.suffix}'
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(image, dest)
        source = source.replace('images/'+image.name, '../assets/media/'+dest.name)
    additions = '<meta name="robots" content="noindex,nofollow"><link rel="icon" href="../assets/brand/favicon.svg"><link rel="stylesheet" href="../assets/interactions.css">'
    additions += '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@700&amp;display=swap">'
    source = source.replace('</head>', additions+'</head>')
    source = source.replace('</body>', f'<script type="module" src="../assets/screen.mjs" data-screen="{key}"></script></body>')
    return source

(PUBLIC/'screens').mkdir(exist_ok=True)
manifest = {'project': '9203023911380910135', 'version': 2, 'breakpoint': 767,
            'method': 'Original Stitch v2 HTML, local compiled CSS and photos, approved concept-02 logo, interaction bridge',
            'branding': {'concept':'02','node':'node_8158993208272685996'}, 'screens': {}}
for key, (folder, title) in SCREENS.items():
    original = (SOURCE/folder/'code.html').read_bytes()
    published = transform(original.decode('utf-8'), key).encode('utf-8')
    (PUBLIC/'screens'/f'{key}.html').write_bytes(published)
    manifest['screens'][key] = {'title':title, 'source':str((SOURCE/folder/'code.html').relative_to(ROOT)).replace('\\','/'),
        'sha256':sha(original),'publishedSha256':sha(published), 'publishedBytes':len(published)}

form = tree('_1')
sections = form.xpath('//body/div/section')
components = {
    'phoneLight': markup(sections[0].xpath('./div')[0]),
    'telegramLight': markup(sections[0].xpath('./div')[1]),
    'phoneDark': markup(sections[2].xpath('./div')[1].xpath('./div')[0]),
    'fieldErrorLight': markup(sections[1].xpath('./div')[0].xpath('.//span[@role="alert"]')[0]),
    'fieldErrorDark': markup(sections[2].xpath('.//span[@role="alert"]')[0]),
    'networkErrorLight': markup(sections[1].xpath('.//div[@role="alert"]')[0]),
    'networkErrorDark': markup(sections[2].xpath('.//div[@role="alert"]')[0]),
    'loadingLight': markup(sections[1].xpath('.//button[@disabled]')[0]),
    'loadingDark': markup(sections[2].xpath('.//button[@disabled]')[0]),
}
success = tree('_2').xpath('//main/section')
components['successLight'] = markup(success[0])
components['successDark'] = markup(success[1].xpath('./div')[1])
# The dark Telegram variant is not drawn separately in Stitch. Use the same
# component with the exact published dark palette, keeping this derivation explicit.
dark = components['telegramLight']
for color in ['surface-container-low','surface-container-high','surface-container','on-surface-variant','on-surface','outline-variant','outline','on-primary','primary','surface']:
    dark = re.sub(r'(?<![\w-])((?:bg|text|border|divide|ring)-)'+color+r'(?=[\s"/])', r'\1dark-'+color, dark)
components['telegramDark'] = dark
(PUBLIC/'assets/components.json').write_text(json.dumps(components,ensure_ascii=False,indent=2),encoding='utf-8')
(ROOT/'design-source.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
(PUBLIC/'assets/screens.json').write_text(json.dumps(manifest['screens'],ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
shutil.copyfile(SOURCE/'white_transfer_2.md', ROOT/'docs/stitch-design-system.md')
shutil.copyfile(SOURCE/'white_transfer_2.md', PUBLIC/'assets/design-system.md')
print('Imported',len(SCREENS),'screens and',len(components),'components')
