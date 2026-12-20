"""Import the current Stitch v3 export with the approved concept-01 identity."""
from pathlib import Path
from lxml import html
import re, json, hashlib, shutil
from demo import demo, fonts
fonts()

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'design/stitch-v3/stitch_white_transfer_visual_identity_concept'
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
    'overlay-states': ('faq', 'Панели условий, отзывов, FAQ и документов'),
    'mobile-contact-states': ('_12', 'Плавающая связь и клавиатура (Телефон)'),
    'mobile-first-screen': ('390_844', 'Главная — Телефон первый экран (390×844)'),
}

def sha(b): return hashlib.sha256(b).hexdigest()
def markup(e): return html.tostring(e, encoding='unicode', with_tail=False)
def tree(folder): return html.fromstring((SOURCE/folder/'code.html').read_text(encoding='utf-8'))

# Extract the exact standalone marks from concept 01 of the identity sheet.
identity = (SOURCE/'white_transfer_1/code.html').read_text(encoding='utf-8')
brand = PUBLIC/'assets/brand'
brand.mkdir(parents=True,exist_ok=True)
for color, label in [('light','WT знак на светлом'),('dark','WT знак на тёмном')]:
    svg = re.search(r'<svg\b[^>]*aria-label="'+label+r'".*?</svg>',identity,re.S)[0]
    svg = svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" role="img" ',1)
    (brand/f'logo-on-{color}.svg').write_text(svg,encoding='utf-8')
favicon = (brand/'logo-on-dark.svg').read_text(encoding='utf-8')
favicon = favicon.replace('aria-label="WT знак на тёмном"','aria-label="White Transfer"')
favicon = re.sub(r'(<svg[^>]*>)',r'\1<rect width="64" height="64" rx="12" fill="#1E2022"/>',favicon,count=1)
(brand/'favicon.svg').write_text(favicon,encoding='utf-8')

def transform(source, key):
    source = re.sub(r'<script src="https://cdn.tailwindcss.com[^>]*></script>', '<link rel="stylesheet" href="../assets/stitch.css?v=5">', source)
    source = re.sub(r'<script id="tailwind-config">.*?</script>', '', source, flags=re.S)
    # Replace the previous brand symbol, preserving dimensions and theme visibility.
    def logo(m):
        svg = m[0]
        if 'M9 19 L16 45' not in svg and 'M10 20 C10 14.477' not in svg: return svg
        w = re.search(r'width="(\d+)"', svg)[1]
        h = re.search(r'height="(\d+)"', svg)[1]
        color = 'dark' if '#F5F3EE' in svg or '#F7F7F2' in svg else 'light'
        classes = re.search(r'<svg[^>]*class="([^"]*)"',svg)
        attr = f' class="{classes[1]}"' if classes else ''
        return f'<img data-brand-logo="concept-01" src="../assets/brand/logo-on-{color}.svg?v=concept-01" width="{w}" height="{h}"{attr} alt="" aria-hidden="true">'
    source = re.sub(r'<svg\b.*?</svg>', logo, source, flags=re.S)
    # Use WebP derivatives keyed by the archived source hash (node scripts/media.mjs).
    for image in (SOURCE/SCREENS[key][0]/'images').glob('*'):
        dest = PUBLIC/'assets/media'/f'{sha(image.read_bytes())[:16]}.webp'
        dest.parent.mkdir(parents=True, exist_ok=True)
        if not dest.exists(): raise FileNotFoundError('Run node scripts/media.mjs first')
        source = source.replace('images/'+image.name, '../assets/media/'+dest.name)
    # Approved copy and navigation refinements, kept outside the archived source.
    for old,new in {
        '>Формат<':'>Маршрут<', '>От адреса<':'>Из города в город<',
        '>Назначение<':'>Подача<', '>К поезду и в отпуск<':'>Адрес согласуем заранее<',
        '>Согласование<':'>Расчёт<', '>С диспетчером<':'>Стоимость до поездки<',
        'Приоритетные направления':'Выберите маршрут',
        'Реквизиты [данные для замены]':'Реквизиты',
        'White Transfer • [год и правообладатель после подтверждения]':'White Transfer · Демонстрационная версия, 2026',
        '>Ближайший выезд<':'>Ближайший выезд — сегодня<',
    }.items():source=source.replace(old,new)
    if key.startswith('home-'):
        banner = '''<div class="wt-custom-route" data-route-banner>
          <div class="wt-route-icon" aria-hidden="true"><span class="material-symbols-outlined">alt_route</span></div>
          <div class="wt-route-description"><h3>Не нашли свой маршрут?</h3><p>Укажите откуда и куда поедем — подойдёт и небольшой населённый пункт.</p></div>
          <a href="#other-towns" class="wt-primary">Указать свой маршрут <span aria-hidden="true">→</span></a>
        </div>'''
        def routes(m):
            body=re.sub(r'<a\b[^>]*href="#other-towns".*?</a>','',m[2],flags=re.S)
            index=body.rfind('</div>') if '-desktop-' in key else len(body)
            return m[1]+body[:index]+banner+body[index:]+m[3]
        source=re.sub(r'(<section\b[^>]*id="routes"[^>]*>)(.*?)(</section>)',routes,source,flags=re.S)
    # Below-the-fold photos are deferred. The hero remains eager and visible.
    photo_index=0
    def photo(m):
        nonlocal photo_index
        tag=m[0]
        if '../assets/media/' not in tag:return tag
        attrs=' loading="eager" fetchpriority="high"' if photo_index==0 else ' loading="lazy"'
        photo_index+=1
        return tag[:-1]+attrs+' decoding="async">'
    source=re.sub(r'<img\b[^>]*>',photo,source)
    additions = '<meta name="robots" content="noindex,nofollow"><link rel="icon" href="../assets/brand/favicon.svg?v=concept-01"><link rel="stylesheet" href="../assets/interactions.css?v=5">'
    source = source.replace('</head>', additions+'</head>')
    source = source.replace('</body>', f'<script type="module" src="../assets/screen.mjs?v=5" data-screen="{key}"></script></body>')
    source=demo(source,key)
    return '\n'.join(line.rstrip() for line in source.splitlines())+'\n'

(PUBLIC/'screens').mkdir(exist_ok=True)
manifest = {'project': '9203023911380910135', 'version': 3, 'breakpoint': 767,
            'revision':5,'method': 'Stitch v3 with approved concept-01 branding, UX/copy refinements and interaction layer',
            'branding': {'concept':'01','node':'node_8158993208272685996'}, 'screens': {}}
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
overlays = tree('faq').xpath('//body/div/section')
for index,theme in enumerate(['Light','Dark']):
    pair = overlays[0].xpath('./div')[index].xpath('./div')[0].xpath('./div')
    components['contact'+theme] = markup(pair[1])
components['conditionsLight'] = markup(overlays[1].xpath('./div')[0])
components['reviewLight'] = markup(overlays[1].xpath('./div')[1])
components['faqDark'] = markup(overlays[2].xpath('./div')[0])
components['documentsLight'] = markup(overlays[2].xpath('./div')[1])
def recolor(markup,dark=True):
    if not dark:return markup.replace('dark-','')
    for color in ['surface-container-low','surface-container-high','surface-container','on-surface-variant','on-surface','outline-variant','outline','on-primary','primary','surface']:
        markup = re.sub(r'(?<![\w-])((?:bg|text|border|divide|ring)-)'+color+r'(?=[\s"/])', r'\1dark-'+color, markup)
    return markup
# Keep optional fields and the result summary available in both themes and channels.
optional = html.fromstring(components['phoneLight']).xpath('.//input[@placeholder="Багаж, кресло, адрес"]/../..')[0]
for key in ['phoneDark','telegramLight','telegramDark']:
    card = html.fromstring(components[key])
    fragment = recolor(markup(optional)) if key.endswith('Dark') else markup(optional)
    card.xpath('./button')[-1].addprevious(html.fromstring(fragment))
    components[key] = markup(card)
date_row = html.fromstring(components['successLight']).xpath('.//span[text()="Дата и пассажиры"]/..')[0]
result = html.fromstring(components['successDark'])
result.xpath('.//span[text()="Способ ответа"]/..')[0].addprevious(html.fromstring(recolor(markup(date_row))))
components['successDark']=markup(result)
for name in ['conditions','review','documents']:components[name+'Dark']=recolor(components[name+'Light'])
components['faqLight']=recolor(components['faqDark'],False)
components['routeComposer']=(PUBLIC/'assets/route-composer.html').read_text(encoding='utf-8')
components={k:demo(v,k) for k,v in components.items()}
(PUBLIC/'assets/components.json').write_text(json.dumps(components,ensure_ascii=False,indent=2),encoding='utf-8')
(ROOT/'design-source.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
(PUBLIC/'assets/screens.json').write_text(json.dumps(manifest['screens'],ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
shutil.copyfile(SOURCE/'white_transfer_2.md', ROOT/'docs/stitch-design-system.md')
(PUBLIC/'assets/design-system.md').write_text(demo((SOURCE/'white_transfer_2.md').read_text(encoding='utf-8'),'docs').replace('концепции 02 (связь двух точек)','концепции 01 (WT)'),encoding='utf-8')
print('Imported',len(SCREENS),'screens and',len(components),'components')
