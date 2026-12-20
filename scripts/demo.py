"""Shared transforms for the published site and reusable dialog fragments."""
from pathlib import Path
import re, shutil

ROOT = Path(__file__).resolve().parent.parent
MODULES = ROOT/'node_modules'
ICONS = MODULES/'@material-symbols/svg-400'
PHONE = '+7 (000) 000-00-00'
USER = '@white_transfer_demo'
HOURS = 'Ежедневно с 09:00 до 20:00 МСК'
CONTACT = f'Демо · {PHONE}<br>{USER}<br>{HOURS}'

def fonts():
    folder = ROOT/'public/assets/fonts'
    folder.mkdir(exist_ok=True)
    mulish = MODULES/'@fontsource-variable/mulish'
    brand = MODULES/'@fontsource/instrument-sans'
    for family, package in [('mulish', mulish), ('instrument',brand), ('symbols',ICONS)]:
        shutil.copyfile(package/'LICENSE', folder/(family+'-license.txt'))
    for lang in ['latin','cyrillic']:
        shutil.copyfile(mulish/f'files/mulish-{lang}-wght-normal.woff2',folder/f'mulish-{lang}.woff2')
    shutil.copyfile(brand/'files/instrument-sans-latin-700-normal.woff2',folder/'instrument.woff2')

def symbol(m):
    name = m[2].replace('chat_bubble_outline','chat_bubble').replace('expand_more','keyboard_arrow_down')
    svg = (ICONS/f'outlined/{name}.svg').read_text(encoding='utf-8')
    path = svg[svg.index('<path'):svg.index('</svg>')]
    return f'<svg class="{m[1]}" aria-hidden="true" focusable="false" fill="currentColor" viewBox="0 -960 960 960">{path}</svg>'

def switch(theme):
    group = '<div role="group" aria-label="Цветовая схема" class="wt-switch">'
    for key,label in [('light','Светлая'),('dark','Тёмная')]:
        group += f'<button type="button" aria-pressed="{str(key==theme).lower()}" data-theme-choice="{key}"><span class="material-symbols-outlined">{key}_mode</span>{label}</button>'
    return group+'</div>'

def demo(source, key):
    theme = 'dark' if key.endswith('-dark') else 'light'
    source = re.sub(r'<link [^>]*fonts\.googleapis\.com[^>]*>', '', source)
    source = re.sub(r'<button [^>]*aria-label="Оформление".*?</button>',switch(theme),source,flags=re.S)
    source = re.sub(r'<div role="group" aria-label="Цветовая схема" class="grid [^>]*>.*?</div>',switch(theme),source,flags=re.S)
    if key=='overlay-states':
        choices = iter(['light','dark'])
        source = re.sub(r'<div [^>]*role="menu" aria-label="Оформление">.*?</button>\s*</div>',lambda m:switch(next(choices)),source,flags=re.S)
    if key.startswith(('home-', 'route-')):
        choices = ''.join(f'<option>{label}</option>' for label in ('1 пассажир','2 пассажира','3 пассажира','4 пассажира','5 и более'))
        source = re.sub(r'(<select\b[^>]*>).*?</select>',r'\g<1>'+choices+'</select>',source,flags=re.S)
    if key.startswith('contact') or key=='overlay-states':
        source = source.replace('<a href="tel:',f'<p class="wt-demo-contact">{CONTACT}</p><a href="tel:')
    for old,new in {
        'Поповер «Как на устройстве / Светлая / Тёмная» (OverlaysAndModals)':'Две кнопки с активной темой',
        'Кнопка «Оформление» (ПК шапка)':'Переключатель темы в шапке',
        'ОФОРМЛЕНИЕ':'ТЕМА','Оформление':'Тема сайта','3-позиционным':'двухпозиционным','3 режима':'2 режима','светлой, тёмной и системной схемой':'светлой и тёмной темой',
        'Поповеры шапки и связи':'Тема и связь',
        'href="tel:+70000000000"':'href="#demo-phone"',
        'Контакты и часы ответа: [данные для подстановки]':CONTACT,
        '[данные для подстановки]':CONTACT,
        '>Связаться<':'>Связаться · демо<',
        '[действующий номер для замены]':PHONE,'[адрес для замены]':USER,
        'Часы ответа: [после подтверждения бизнесом]':HOURS,
        'Материал для замены':'Демо-фото', 'Перейти в чат':'Открыть демо-чат',
        'Демонстрационные отзывы — заменим реальными перед запуском':'Примеры отзывов для демонстрации',
        'Демонстрационные условия — требуют подтверждения':'Пример условий поездки',
        '+7 (900) 000-00-00':PHONE,
        'Позвонить мне (+7 900 …)':f'Позвонить мне ({PHONE})',
        'Регион: уточняется по справочнику (пример)':'Ростовская область · пример',
        'Демонстрационные шаблоны документов — перед публикацией подставьте актуальные реквизиты и юридический текст.':'Примеры документов сервиса. В демоверсии оплата и отправка заявок отключены.',
    }.items():source=source.replace(old,new)
    capacities=iter(['3 пассажира · 2 чемодана','3 пассажира · 3 чемодана','6 пассажиров · 4 чемодана'])
    source=re.sub(r'Пассажиры и багаж: \[подтверждается парком\]',lambda m:'Пример · '+next(capacities),source)
    return re.sub(r'<span [^>]*class="(material-symbols-outlined[^"]*)"[^>]*>\s*(\w+)\s*</span>',symbol,source)
