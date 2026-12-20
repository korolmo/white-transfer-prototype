---
name: "White Transfer"
description: "Спокойная, собранная и понятная дизайн-система для сервиса междугородних пассажирских поездок White Transfer со светлой и тёмной схемами, готовая к реализации на WordPress."
---

## Overview

**White Transfer** — сервис междугородних пассажирских поездок (из города в город, домой, в отпуск, к поезду и по личным делам). Интерфейс строится вокруг спокойной уверенности, прозрачности условий и быстрого первого шага: пользователь за несколько секунд указывает маршрут, дату и удобный способ ответа без регистрации и лишнего визуального шума.

Система поддерживает **две цветовые схемы** — светлую (тёплый белый фон `#F7F7F2`, графитовый текст `#18201E`) и тёмную (глубокий графитовый фон `#121615`, различимые поверхности карточек `#1B2220` / `#232B29`, светлые тексты `#F7F7F2`) с единым жёлтым акцентом `#F3D84C` и переключателем темы в шапке и мобильном меню.

### Do's and Don'ts
- **Do:** Использовать тёплую светлую основу `#F7F7F2` в светлой схеме, глубокий графит `#121615` с различимыми карточками `#1B2220` в тёмной схеме и единый жёлтый акцент `#F3D84C` (`on-accent: #18201E`) для ключевого действия.
- **Do:** Сохранять размер шрифта в полях ввода не менее `16px`, а зоны нажатия на мобильных — от `44px`.
- **Do:** Обозначать все демонстрационные фотографии автомобилей как «Демо-фото».
- **Do:** Поддерживать `prefers-reduced-motion: reduce` и полную доступность контента без анимаций.
- **Don't:** Не использовать тяжёлые градиенты, стеклянные панели (`backdrop-blur`), фоновое видео, автокарусели, мигающие баннеры и крупные всплывающие окна.
- **Don't:** Не показывать числовые тарифы, скидки, автоматический расчёт стоимости, выдуманные отзывы, рейтинги, стаж или случайные контакты.
- **Don't:** Не называть отправленный запрос подтверждённой бронью и не обещать фиксированное время ответа диспетчера.

## Colors

Единая система цветовых ролей для светлой и тёмной тем. В тёмной схеме поверхности разведены по уровням (`dark-surface` → `dark-surface-container` → `dark-surface-container-low`) и дополнены чёткими границами `dark-outline-variant`, чтобы карточки и поля ввода не сливались с фоном.

```yaml
colors:
  primary: "#18201E"
  on-primary: "#F7F7F2"
  primary-container: "#2A3230"
  on-primary-container: "#F7F7F2"
  accent: "#F3D84C"
  on-accent: "#18201E"
  accent-container: "#FFF1B9"
  on-accent-container: "#211B00"
  surface: "#F7F7F2"
  surface-container-low: "#F1F1EC"
  surface-container: "#FFFFFF"
  surface-container-high: "#E2E3DE"
  on-surface: "#18201E"
  on-surface-variant: "#58605E"
  outline: "#737876"
  outline-variant: "#E2E3DE"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  error-container: "#FFDAD5"
  on-error-container: "#410002"
  success: "#1E6B47"
  on-success: "#FFFFFF"
  success-container: "#EAF3EF"
  on-success-container: "#151D1B"
  dark:
    surface: "#121615"
    surface-container-low: "#171C1B"
    surface-container: "#1B2220"
    surface-container-high: "#232B29"
    on-surface: "#F7F7F2"
    on-surface-variant: "#B8C0BD"
    outline: "#7D8683"
    outline-variant: "#2F3835"
    primary: "#F7F7F2"
    on-primary: "#18201E"
    error: "#FFB4AB"
    on-error: "#690004"
    error-container: "#930009"
    on-error-container: "#FFDAD5"
    success: "#7FD4A6"
    on-success: "#0D2B1C"
    success-container: "#173D2B"
    on-success-container: "#D3F4E1"
```

## Typography

Написание бренда **White Transfer** выполняется шрифтом **Instrument Sans** в сочетании с утверждённым знаком концепции 01 (WT). Основной интерфейсный шрифт — **Mulish** с полноценной кириллицей, геометрически чистыми формами и высокой читаемостью в заголовках, формах и пояснениях. Для номеров обращений, меток масштаба и технических обозначений используется **Spline Sans Mono**. Размеры полей ввода на всех устройствах не опускаются ниже `16px`.

```yaml
typography:
  display-lg:
    fontFamily: "Mulish"
    fontSize: 48px
    fontWeight: 800
    lineHeight: 54px
    letterSpacing: -0.96px
  display-lg-mobile:
    fontFamily: "Mulish"
    fontSize: 32px
    fontWeight: 800
    lineHeight: 38px
    letterSpacing: -0.48px
  headline-lg:
    fontFamily: "Mulish"
    fontSize: 34px
    fontWeight: 800
    lineHeight: 40px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Mulish"
    fontSize: 26px
    fontWeight: 800
    lineHeight: 32px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Mulish"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.25px
  title-lg:
    fontFamily: "Mulish"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: -0.15px
  title-md:
    fontFamily: "Mulish"
    fontSize: 17px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Mulish"
    fontSize: 18px
    fontWeight: 500
    lineHeight: 28px
    letterSpacing: 0px
  body-md:
    fontFamily: "Mulish"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Mulish"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Mulish"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Mulish"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.3px
```

## Layout & Spacing

Настольная версия строится на центрированной 12-колоночной сетке с максимальной шириной контейнера `1280px` (отступы по краям от `24px` до `48px` в рамках макета `1440px`). Мобильная версия (`390px` и адаптация к `360px`) перестраивается в одну колонку с полями `16px` и минимальной высотой интерактивных элементов `44px`. Базовый шаг ритма — `8px`.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 64px
  section-sm: 40px
  page-margin: 16px
```

## Elevation & Depth

Иерархия поверхностей строится за счёт тональных слоёв (`surface` → `surface-container-low` → `surface-container`, а в тёмной схеме `dark-surface` → `dark-surface-container` → `dark-surface-container-high`) и тонких границ `outline-variant` / `dark-outline-variant`. Тени применяются деликатно только в светлой схеме.

## Shapes

Скругления умеренные и последовательные: карточки и форма используют радиус `16px`, поля ввода и кнопки — `10px–12px`, компактные бейджи — `8px` или `full`.

```yaml
rounded:
  sm: 8px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Движение сдержанное, без автопрокрутки, непрерывной пульсации и фонового видео, полностью совместимое со стандартной сборкой WordPress. При включённом `prefers-reduced-motion: reduce` все переходы и появления отключаются, а контент остаётся полностью доступным без эффектов.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  step-transition:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  theme-switch:
    duration: 180ms
    delay: 0ms
    timingFunction: ease-out
```

## Voice & Content Strategy

- **Тон:** Спокойный, уважительный, деловой и понятный, без навязчивых обещаний и рекламных штампов.
- **Формулировки действий:** Глагольные и конкретные — «Узнать стоимость», «Выбрать направление», «Написать в Telegram», «Позвонить мне», «Отправить запрос».
- **Терминология:** Запрос на расчёт не называется подтверждённой бронью. Демонстрационные изображения маркируются как «Демо-фото».
- **Форматы:** Названия бренда — строго латиницей `White Transfer`; весь остальной интерфейс — на русском языке.

## Components

The Component Kit provides canonical markup for all reusable UI elements:

- `components/button.html` — Button
- `components/input-field.html` — Input Field
- `components/card.html` — Card
- `components/accordion.html` — Accordion
- `components/alert.html` — Alert
