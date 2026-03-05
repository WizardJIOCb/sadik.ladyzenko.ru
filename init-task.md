# init-task.md — SDD/ТЗ для Qoder (v1.1)
## sadik.ladyzenko.ru — «План Сада → История → Прогресс → Сообщество → Умные советы + Погода»

Домен: **sadik.ladyzenko.ru**  
Цель: сделать web-приложение, где пользователи создают планы садовых участков (в метрах), ведут историю/прогресс по грядкам и культурам, публикуют планы, получают комментарии/рейтинги/топы, и получают **напоминания + автоматические рекомендации**, основанные на **погоде по координатам** и том, **что реально растёт** на участке.

> Важно: **подтверждение email при регистрации НЕ требуем** на старте. Регистрация по email+пароль должна работать сразу.

---

## 0) Ключевые принципы проекта

### 0.1 Главная фишка: «от простого к сложному»
1) План: быстро нарисовал участок и объекты  
2) Посадки: привязал культуры/сорта к грядкам  
3) События и таймлайн: ведёшь, что и когда делал  
4) Прогресс: видно “как растёт” на карте и в списках  
5) Версии/история изменений: откаты и сравнение “до/после”  
6) Социальная витрина: публичные сады, комменты, рейтинги, топы  
7) Умные советы + погода + уведомления: “что делать сегодня/завтра” и “что можно не делать”

### 0.2 MVP философия
- Сначала **удобная карта + карточки объектов + экспорт PNG**.
- Потом **посадки/события/таймлайн**.
- Потом **погода/напоминания/советы**.
- Потом социалка.

---

## 1) Роли, доступ, приватность

### 1.1 Роли
- Guest: смотрит public планы/сады
- User: создаёт/редактирует/публикует
- Admin/Moderator: модерация (позже)

### 1.2 Видимость садов/планов
- `private` — только владелец
- `unlisted` — доступ по ссылке
- `public` — виден в каталоге/топах/поиске

### 1.3 Приватность координат
Для каждого **Plan** хранить координаты (lat/lon/timezone), но публично:
- `privacyLocation = exact | approx | hidden`
- public отображение: только `locationLabel` (город/регион), без точной точки.

---

## 2) Авторизация, регистрация, привязка соц. аккаунтов

### 2.1 Обязательные способы входа
- Email + пароль (**без email-подтверждения на старте**)
- OAuth Google
- OAuth VK ID (включая mail.ru / vk ecosystem как у провайдера)

### 2.2 Требования к account linking (важно)
Нужно уметь:
- зарегистрировался email+пароль → потом подключил Google/VK
- зарегистрировался Google → потом подключил VK/email+пароль
- при входе через OAuth:
  - если `providerUserId` уже привязан → логин
  - иначе:
    - если email от провайдера совпал с существующим email пользователя → **предложить привязать** (safe-link)
    - если не совпал → создать нового пользователя

### 2.3 Настройки “Подключенные соцсети”
В настройках пользователя:
- список провайдеров: Google, VK ID
- статус: Connected/Not connected
- кнопки:
  - Connect (начать OAuth flow)
  - Disconnect (отвязать)
- важно: не дать пользователю “запереть себя”:
  - если у юзера нет пароля и он пытается отвязать последний OAuth → запретить и показать подсказку “сначала установите пароль”.

### 2.4 Безопасность
- rate limit: signup/login/oauth callbacks/comments/reminders
- пароль хранить bcrypt/argon2
- JWT access+refresh или session cookies — выбрать один подход и держать везде

---

## 3) Единицы измерения, карта, координаты

### 3.1 Единицы: **метры**
- Вся геометрия хранится в метрах.
- Оси:
  - `x_m` растёт вправо
  - `y_m` растёт вниз
- Оверлей сторон света (вкл/выкл):
  - left=East, top=South, right=West, bottom=North (как на вашем плане)

### 3.2 Редактор плана
- Отрисовка: **SVG** (пан/зум, клики, выделение)
- Сетка: `gridStepM` (0.25/0.5/1) и `snapToGrid`

---

## 4) Основной функционал (модули)

# 4.1 Редактор плана (ядро)

### 4.1.1 Типы объектов
- `bed` (грядка)
- `greenhouse` (теплица)
- `tree`
- `bush`
- `compost`
- `path`
- `building`
- `zone`
- `label`

CRUD:
- создать, переместить (drag), resize, (опц.) rotate
- style preset + ручные настройки
- delete с подтверждением

### 4.1.2 Карточка объекта
Клик на объект:
- имя, тип
- параметры (bed: rowsCount, hasTrellis, zone)
- посадки (plantings)
- прогресс/статус
- последние события
- кнопки: add event / add reminder / export card

### 4.1.3 Экспорт PNG (под Telegram)
Экспорт:
- карта целиком
- карточка объекта
Пресеты:
- 1080×1350 (пост)
- 1080×1920 (сторис)
- 1920×1080 (wide)
Водяной знак:
- `sadik.ladyzenko.ru` (+ опц. `t.me/anytin_sadik`)

Реализация:
- предпочтительно server-side Playwright export
- fallback client-side html-to-image

---

# 4.2 Посадки и культуры

Справочник культур `crop_kinds` + сорта `varieties` + размещения `plantings`.
Planting хранит:
- bedId, varietyId, kindId (можно денорм)
- count
- row (single/north/south)
- sectionFromPct/toPct
- даты startedAt/plantedAt/transplantedAt
- status + progress

---

# 4.3 События, прогресс, таймлайн

Events:
- sow, transplant, plant, water, feed, treat, prune, ventilate, bloom, fruit, harvest, note, photo

Таймлайн:
- выбор даты/ползунок
- режим “на дату” меняет отображение (состояния посадок/прогресса + события)

---

# 4.4 История изменений (версии)

- Change log (append-only): before/after (jsonb) + action/entityType/entityId
- Snapshots: по кнопке + авто раз в N изменений
- Просмотр: список изменений, состояние на момент
- Restore snapshot (владелец)

---

# 4.5 Социальный слой

- каталог public садов `/explore`
- комментарии к саду/плану/объекту (1 уровень вложенности)
- рейтинги (сад: 1..5; объекты: только bed/greenhouse)
- просмотры (daily unique + total)
- топы: rating/comments/views/trend (Bayes/Wilson)

---

# 4.6 Журнал (Journal)
- личные заметки по саду/объекту (private по умолчанию)
- plain text MVP, markdown позже

---

# 4.7 Напоминания + Погода + Авто-советы (ключевая фича)

## 4.7.1 Ручные напоминания
- по target (garden/plan/object/bed/planting)
- dueAt + repeatRule (RRULE-like)
- complete/snooze/edit
- канал: in-app + email (push позже)

## 4.7.2 Уведомления по культурам (то, что уже растёт)
Нужно UI:
- “Культуры на участке” (derived from plantings.kindId)
- для каждой культуры — набор переключателей уведомлений/советов:
  - Полив
  - Заморозки
  - Подкормка
  - Пасынкование (томат)
  - Проветривание теплицы (для greenhouse)
  - Окна обработок (ветер/дождь)
  - Окно урожая (по срокам культуры)
- эти переключатели управляют `rule_instances` (enable/disable + overrides)
- результат: генерятся `auto_advice` + (если включено) авто-напоминания

## 4.7.3 Погода
- Plan хранит lat/lon/timezone
- WeatherProvider интерфейс + реализация
- кеш `weather_cache`
- прогноз: минимум 7 дней + 48ч hourly

## 4.7.4 Rule Engine v1
- rule_templates (данные) + rule_instances (включение у пользователя/плана)
- генерация advice/notifications
- accept advice -> создать reminder
- mute/dismiss
- dedupeKey (не спамить)

## 4.7.5 Дайджесты
- daily “Сегодня по саду”
- weekly “На неделе”
- срочные погодные (заморозок и т.п.)
- тихие часы (settings)

---

## 5) Настройки пользователя (обязательный модуль)

### 5.1 Темы (цветовые схемы)
Нужно **несколько тем** и выбор в настройках.

Технически:
- использовать CSS variables (design tokens) + Tailwind (shadcn-friendly).
- хранить выбранную тему:
  - локально (localStorage) + в профиле на сервере (user_settings.themeId)
- UI: превью карточками, можно переключать без перезагрузки.

#### Темы (минимум 5)
1) **Anyutin Light (default)** — светлая, зелёные акценты
2) **Greenhouse Sky** — светлая, холодный синий+зелёный (теплица)
3) **Sunny Soil** — тёплая, беж/земля+зелёный
4) **Forest Night** — тёмная, лесные оттенки
5) **Telegram Clean** — нейтральная, чистая, контрастная

##### Формат токенов темы
Токены (примерный набор, можно расширять):
- `--bg`
- `--surface`
- `--surface2`
- `--text`
- `--mutedText`
- `--primary`
- `--primaryText`
- `--secondary`
- `--accent`
- `--border`
- `--success`
- `--warning`
- `--danger`

**Seed файл themes.json** (пример — использовать как источник истины):
```json
[
  {
    "id": "anyutin_light",
    "title": "Anyutin Light",
    "tokens": {
      "--bg": "#f6fbf5",
      "--surface": "#ffffff",
      "--surface2": "#edf7ed",
      "--text": "#102015",
      "--mutedText": "#3d5a46",
      "--primary": "#2f7d32",
      "--primaryText": "#ffffff",
      "--secondary": "#7cb342",
      "--accent": "#f4c430",
      "--border": "#d7e7d7",
      "--success": "#2e7d32",
      "--warning": "#ed6c02",
      "--danger": "#d32f2f"
    }
  },
  {
    "id": "greenhouse_sky",
    "title": "Greenhouse Sky",
    "tokens": {
      "--bg": "#f5fbff",
      "--surface": "#ffffff",
      "--surface2": "#e8f4ff",
      "--text": "#0f1a23",
      "--mutedText": "#2b4a5e",
      "--primary": "#1565c0",
      "--primaryText": "#ffffff",
      "--secondary": "#2f7d32",
      "--accent": "#26c6da",
      "--border": "#d6e8f6",
      "--success": "#2e7d32",
      "--warning": "#ef6c00",
      "--danger": "#d32f2f"
    }
  },
  {
    "id": "sunny_soil",
    "title": "Sunny Soil",
    "tokens": {
      "--bg": "#fffaf0",
      "--surface": "#ffffff",
      "--surface2": "#f9f0dd",
      "--text": "#241a10",
      "--mutedText": "#5f4b33",
      "--primary": "#4caf50",
      "--primaryText": "#ffffff",
      "--secondary": "#8d6e63",
      "--accent": "#ffb300",
      "--border": "#eadcc7",
      "--success": "#2e7d32",
      "--warning": "#ed6c02",
      "--danger": "#c62828"
    }
  },
  {
    "id": "forest_night",
    "title": "Forest Night",
    "tokens": {
      "--bg": "#0b1410",
      "--surface": "#0f1d16",
      "--surface2": "#13251c",
      "--text": "#e8f3ec",
      "--mutedText": "#a5c2b2",
      "--primary": "#66bb6a",
      "--primaryText": "#06110b",
      "--secondary": "#26a69a",
      "--accent": "#f4c430",
      "--border": "#1f3a2b",
      "--success": "#66bb6a",
      "--warning": "#ffa726",
      "--danger": "#ef5350"
    }
  },
  {
    "id": "telegram_clean",
    "title": "Telegram Clean",
    "tokens": {
      "--bg": "#f3f5f7",
      "--surface": "#ffffff",
      "--surface2": "#eef2f6",
      "--text": "#111827",
      "--mutedText": "#4b5563",
      "--primary": "#229ed9",
      "--primaryText": "#ffffff",
      "--secondary": "#10b981",
      "--accent": "#f59e0b",
      "--border": "#dde3ea",
      "--success": "#10b981",
      "--warning": "#f59e0b",
      "--danger": "#ef4444"
    }
  }
]
5.2 Подключенные соцсети

В Settings → “Аккаунт” показать:

Email (если есть) + кнопка “изменить пароль / установить пароль”

Connected providers:

Google (Connected/Not connected)

VK ID (Connected/Not connected)

Кнопки:

Connect → старт OAuth flow

Disconnect → отвязать

Правило безопасности:

нельзя отвязать последний метод входа (если нет пароля)

5.3 Настройки уведомлений

emailEnabled

pushEnabled (пока может быть disabled, но UI подготовить)

digestDailyEnabled, digestWeeklyEnabled

weatherAlertsEnabled

quietHours (22:00–08:00 по умолчанию)

timezone (по умолчанию плановый/браузерный)

6) База данных — таблицы (минимальный список)
users

id, email?, passwordHash?, name, avatarUrl, createdAt, updatedAt

без обязательного emailVerified (можно поле оставить nullable для будущего, но не использовать как требование)

oauth_accounts

id, userId, provider (google|vkid), providerUserId, createdAt

user_settings

userId

themeId

notification preferences (можно в отдельной таблице, но user_settings ок на MVP)

createdAt, updatedAt

gardens

id, ownerId, slug, title, description, visibility, coverImageUrl

aggregates: ratingAvg, ratingCount, commentCount, totalViews, views7d, views30d

plans

id, gardenId, slug, title, description

widthM, heightM, gridStepM, snapToGrid

lat, lon, timezone, locationLabel, privacyLocation, approxLat?, approxLon?

plan_objects

id, planId, type, name, xM,yM,wM,hM, rotationDeg?

styleJson, metaJson

beds

id, objectId, bedNumber?, zone, hasTrellis, rowsCount, notes

crop_kinds / varieties / plantings / events / attachments

(как в версии v1.0)

plan_change_log / plan_snapshots

(как в версии v1.0)

comments / ratings / view_stats

(как в версии v1.0)

reminders / notifications / weather_cache

(как в версии v1.0)

rules: rule_templates / rule_instances / auto_task_mutes

(как в версии v1.0)

7) API (черновик)

Auth:

POST /api/auth/signup (без email-confirm)

POST /api/auth/login

POST /api/auth/logout

GET /api/auth/oauth/:provider/start

GET /api/auth/oauth/:provider/callback

POST /api/auth/refresh

Account linking:

GET /api/app/account/connections

POST /api/app/account/connections/:provider/connect (редирект/старт)

POST /api/app/account/connections/:provider/disconnect

POST /api/app/account/password/set (если пароль не был задан)

User settings:

GET /api/app/settings

PATCH /api/app/settings (themeId, notification prefs, quiet hours)

Планы/сады/объекты/посадки/события/социалка/напоминания/погода/советы:

как в v1.0 (сохранить)

8) UI маршруты

Public:

/ landing

/explore

/g/:gardenSlug

/g/:gardenSlug/p/:planSlug

Auth:

/login, /signup

/auth/callback/:provider

App:

/app мои сады

/app/g/:id

/app/g/:id/plan/:planId (editor)

/app/g/:id/journal

/app/reminders

/app/notifications

/app/settings (themes + connected accounts + notifications)

9) WeatherProvider (реализация)

Сделать интерфейс WeatherProvider и одну реальную реализацию (вторая позже).

MVP вариант: провайдер без ключа, с нормальным прогнозом.

Open-Meteo (рекомендуется на старте)

Кеш:

weather_cache (payloadJson + validUntil)

refresh job 1-3 раза в день или каждые N часов (на активных планах)

10) Seeds (обязательные)

Qoder должен положить в repo seed/ и сделать npm run db:seed.

Обязательные seed-файлы:

seed/themes.json (как выше)

seed/crop_kinds.json (как ниже)

seed/plan_templates.json (как ниже)

seed/style_presets.json (как ниже)

seed/rule_templates.json (как ниже)

seed/demo_seed.json (как ниже)

10.1 crop_kinds.json (базовые культуры)

(использовать из предыдущей версии — оставить как есть, можно расширять)

[
  {
    "id": "tomato",
    "title": "Томат",
    "defaultParams": {
      "kindCategory": "vegetable",
      "water": { "need": "medium", "skipIfRainMm": 5, "hotDayTempC": 28 },
      "frostSensitive": true,
      "pasynkovanie": { "enabled": true, "startDaysAfterPlant": 10, "repeatDays": 7 },
      "ventilation": { "greenhouseOnly": true, "hotDayTempC": 26 },
      "fertilize": { "firstDaysAfterPlant": 14, "repeatDays": 14 },
      "daysToMaturity": 110
    }
  },
  {
    "id": "cucumber",
    "title": "Огурец",
    "defaultParams": {
      "kindCategory": "vegetable",
      "water": { "need": "high", "skipIfRainMm": 6, "hotDayTempC": 27 },
      "frostSensitive": true,
      "fertilize": { "firstDaysAfterPlant": 10, "repeatDays": 10 },
      "daysToMaturity": 55
    }
  },
  {
    "id": "pepper",
    "title": "Перец",
    "defaultParams": {
      "kindCategory": "vegetable",
      "water": { "need": "medium", "skipIfRainMm": 5, "hotDayTempC": 28 },
      "frostSensitive": true,
      "fertilize": { "firstDaysAfterPlant": 14, "repeatDays": 14 },
      "daysToMaturity": 120
    }
  },
  {
    "id": "potato",
    "title": "Картофель",
    "defaultParams": {
      "kindCategory": "vegetable",
      "water": { "need": "medium", "skipIfRainMm": 8, "hotDayTempC": 29 },
      "frostSensitive": false,
      "hilling": { "firstDaysAfterEmergence": 12, "repeatDays": 14 },
      "daysToMaturity": 95
    }
  },
  {
    "id": "strawberry",
    "title": "Клубника",
    "defaultParams": {
      "kindCategory": "berry",
      "water": { "need": "medium", "skipIfRainMm": 6, "hotDayTempC": 28 },
      "frostSensitive": true,
      "mulch": { "recommended": true }
    }
  },
  { "id": "onion", "title": "Лук", "defaultParams": { "kindCategory": "vegetable", "water": { "need": "low", "skipIfRainMm": 8, "hotDayTempC": 30 }, "daysToMaturity": 90 } },
  { "id": "carrot", "title": "Морковь", "defaultParams": { "kindCategory": "vegetable", "water": { "need": "medium", "skipIfRainMm": 7, "hotDayTempC": 30 }, "daysToMaturity": 90 } },
  { "id": "cabbage", "title": "Капуста", "defaultParams": { "kindCategory": "vegetable", "water": { "need": "high", "skipIfRainMm": 7, "hotDayTempC": 27 }, "daysToMaturity": 90 } }
]
10.2 plan_templates.json
[
  {
    "id": "template_basic_6beds",
    "title": "Базовый участок: 6 грядок",
    "description": "Простой старт: 6 грядок + компост + дорожка.",
    "canvas": { "widthM": 20, "heightM": 12, "gridStepM": 0.5, "snapToGrid": true },
    "objects": [
      { "type": "bed", "name": "Грядка 1", "xM": 2, "yM": 2, "wM": 6, "hM": 1.2, "stylePreset": "bed_default" },
      { "type": "bed", "name": "Грядка 2", "xM": 2, "yM": 3.6, "wM": 6, "hM": 1.2, "stylePreset": "bed_default" },
      { "type": "bed", "name": "Грядка 3", "xM": 2, "yM": 5.2, "wM": 6, "hM": 1.2, "stylePreset": "bed_default" },
      { "type": "bed", "name": "Грядка 4", "xM": 10, "yM": 2, "wM": 6, "hM": 1.2, "stylePreset": "bed_default" },
      { "type": "bed", "name": "Грядка 5", "xM": 10, "yM": 3.6, "wM": 6, "hM": 1.2, "stylePreset": "bed_default" },
      { "type": "bed", "name": "Грядка 6", "xM": 10, "yM": 5.2, "wM": 6, "hM": 1.2, "stylePreset": "bed_default" },
      { "type": "compost", "name": "Компост", "xM": 17, "yM": 9, "wM": 2, "hM": 2, "stylePreset": "compost_default" },
      { "type": "path", "name": "Дорожка", "xM": 0.5, "yM": 7.5, "wM": 19, "hM": 0.8, "stylePreset": "path_default" }
    ]
  },
  {
    "id": "template_greenhouse_4beds",
    "title": "Теплица: 4 грядки",
    "description": "Теплица + 4 грядки внутри, подходит под высокорослые культуры.",
    "canvas": { "widthM": 10, "heightM": 6, "gridStepM": 0.25, "snapToGrid": true },
    "objects": [
      { "type": "greenhouse", "name": "Теплица", "xM": 1, "yM": 1, "wM": 8, "hM": 4, "stylePreset": "greenhouse_default" },
      { "type": "bed", "name": "Грядка Т1", "xM": 1.5, "yM": 1.5, "wM": 3.5, "hM": 0.9, "stylePreset": "bed_greenhouse" },
      { "type": "bed", "name": "Грядка Т2", "xM": 1.5, "yM": 2.7, "wM": 3.5, "hM": 0.9, "stylePreset": "bed_greenhouse" },
      { "type": "bed", "name": "Грядка Т3", "xM": 5.0, "yM": 1.5, "wM": 3.5, "hM": 0.9, "stylePreset": "bed_greenhouse" },
      { "type": "bed", "name": "Грядка Т4", "xM": 5.0, "yM": 2.7, "wM": 3.5, "hM": 0.9, "stylePreset": "bed_greenhouse" }
    ]
  }
]
10.3 style_presets.json
[
  { "id": "bed_default", "style": { "fill": "#e7f5e7", "stroke": "#2f7d32", "strokeWidth": 2, "labelColor": "#1b5e20" } },
  { "id": "bed_greenhouse", "style": { "fill": "#e3f2fd", "stroke": "#1565c0", "strokeWidth": 2, "labelColor": "#0d47a1" } },
  { "id": "greenhouse_default", "style": { "fill": "rgba(200,230,255,0.35)", "stroke": "#1976d2", "strokeWidth": 2, "labelColor": "#0d47a1" } },
  { "id": "compost_default", "style": { "fill": "#f3e5ab", "stroke": "#8d6e63", "strokeWidth": 2, "labelColor": "#5d4037" } },
  { "id": "path_default", "style": { "fill": "#eeeeee", "stroke": "#9e9e9e", "strokeWidth": 1, "labelColor": "#616161" } }
]
10.4 rule_templates.json — первые 10 правил (как в v1.0)

(оставить ровно эти 10 шаблонов; реализовать интерпретатор условий под них)

[
  {
    "id": "water_skip_if_rain_24h",
    "title": "Полив: пропустить, если скоро дождь",
    "description": "Если в ближайшие 24 часа ожидаются осадки выше порога — советует перенести/пропустить полив.",
    "appliesToKinds": [],
    "targetTypes": ["plan", "bed", "planting", "kind"],
    "severityDefault": "info",
    "enabledByDefault": true,
    "defaultConfig": { "hoursAhead": 24, "rainMmThreshold": 5, "createReminderByDefault": false },
    "logic": {
      "when": "daily+weather_update",
      "conditions": [
        { "type": "weather.rain_sum_next_hours_gte", "hours": 24, "mm": 5 }
      ],
      "emit": {
        "type": "advice",
        "title": "Завтра/скоро дождь — полив можно перенести",
        "body": "По прогнозу ожидаются осадки. Если вы планировали полив, возможно его можно пропустить или перенести.",
        "severity": "info",
        "dedupeWindowHours": 24
      }
    }
  },
  {
    "id": "water_suggest_if_hot_and_dry",
    "title": "Полив: напомнить в жару без дождей",
    "description": "Если жарко и в ближайшие 24ч осадков почти нет — совет проверить влажность/полить.",
    "appliesToKinds": ["tomato", "cucumber", "pepper", "strawberry", "cabbage"],
    "targetTypes": ["kind", "bed", "planting"],
    "severityDefault": "warn",
    "enabledByDefault": true,
    "defaultConfig": { "hoursAhead": 24, "maxTempC": 28, "rainMmMax": 1, "createReminderByDefault": true },
    "logic": {
      "when": "daily+weather_update",
      "conditions": [
        { "type": "weather.max_temp_next_day_gte", "c": 28 },
        { "type": "weather.rain_sum_next_hours_lte", "hours": 24, "mm": 1 }
      ],
      "emit": {
        "type": "advice",
        "title": "Жарко и сухо — проверьте полив",
        "body": "Завтра ожидается жара без осадков. Проверьте влажность почвы и при необходимости полейте.",
        "severity": "warn",
        "dedupeWindowHours": 24,
        "autoReminder": { "offsetHours": 9, "title": "Проверить полив (жарко/сухо)" }
      }
    }
  },
  {
    "id": "frost_alert_night",
    "title": "Заморозки: предупредить ночью",
    "description": "Если прогнозируется низкая ночная температура — предупредить об укрытии/защите.",
    "appliesToKinds": ["tomato", "cucumber", "pepper", "strawberry"],
    "targetTypes": ["plan", "kind", "bed", "planting"],
    "severityDefault": "urgent",
    "enabledByDefault": true,
    "defaultConfig": { "minTempC": 2, "hoursAhead": 36, "createReminderByDefault": true },
    "logic": {
      "when": "daily+weather_update",
      "conditions": [
        { "type": "weather.min_temp_next_night_lte", "c": 2 }
      ],
      "emit": {
        "type": "advice",
        "title": "Риск заморозка/холода ночью",
        "body": "По прогнозу ночью холодно. Подумайте об укрытии, переносе рассады или защите теплицы.",
        "severity": "urgent",
        "dedupeWindowHours": 12,
        "autoReminder": { "offsetHours": 6, "title": "Укрыть/защитить от ночного холода" }
      }
    }
  },
  {
    "id": "greenhouse_ventilate_if_hot",
    "title": "Теплица: проветривание при жаре",
    "description": "Если в теплице выращиваются культуры и завтра жарко — напомнить проветрить.",
    "appliesToKinds": ["tomato", "cucumber", "pepper"],
    "targetTypes": ["object", "plan", "kind"],
    "severityDefault": "info",
    "enabledByDefault": true,
    "defaultConfig": { "maxTempC": 26, "createReminderByDefault": true },
    "logic": {
      "when": "daily+weather_update",
      "conditions": [
        { "type": "weather.max_temp_next_day_gte", "c": 26 },
        { "type": "plan.has_object_type", "objectType": "greenhouse" }
      ],
      "emit": {
        "type": "advice",
        "title": "Завтра жарко — проветрите теплицу",
        "body": "Чтобы избежать перегрева и влажности, проветрите теплицу утром/днём.",
        "severity": "info",
        "dedupeWindowHours": 24,
        "autoReminder": { "offsetHours": 8, "title": "Проветрить теплицу (жарко)" }
      }
    }
  },
  {
    "id": "spraying_avoid_if_windy_or_rain",
    "title": "Обработка: не делать при ветре/дожде",
    "description": "Если планируется обработка — предупредить, что ветер/дождь ухудшат результат.",
    "appliesToKinds": [],
    "targetTypes": ["plan", "kind", "bed", "planting"],
    "severityDefault": "warn",
    "enabledByDefault": true,
    "defaultConfig": { "windMps": 7, "rainMmThreshold": 2, "hoursAhead": 12 },
    "logic": {
      "when": "daily+weather_update",
      "conditions": [
        {
          "type": "any",
          "items": [
            { "type": "weather.wind_max_next_hours_gte", "hours": 12, "mps": 7 },
            { "type": "weather.rain_sum_next_hours_gte", "hours": 12, "mm": 2 }
          ]
        }
      ],
      "emit": {
        "type": "advice",
        "title": "Ветер/дождь — обработки лучше перенести",
        "body": "При ветре или дождях опрыскивание менее эффективно и может быть опасным.",
        "severity": "warn",
        "dedupeWindowHours": 12
      }
    }
  },
  {
    "id": "fertilize_after_planting_offset",
    "title": "Подкормка: первая через N дней после высадки",
    "description": "Авто-напоминание по культуре: первая подкормка через N дней после события 'plant'.",
    "appliesToKinds": ["tomato", "pepper", "cucumber", "cabbage"],
    "targetTypes": ["planting"],
    "severityDefault": "info",
    "enabledByDefault": true,
    "defaultConfig": { "daysAfterPlant": 14, "repeatDays": 14, "createReminderByDefault": true },
    "logic": {
      "when": "daily",
      "conditions": [
        { "type": "planting.has_date", "field": "plantedAt" },
        { "type": "planting.days_since", "field": "plantedAt", "gte": 14 }
      ],
      "emit": {
        "type": "advice",
        "title": "Пора подумать о подкормке",
        "body": "Прошло достаточно времени после высадки. Проверьте состояние растения и планируйте подкормку.",
        "severity": "info",
        "dedupeWindowHours": 72,
        "autoReminder": { "offsetHours": 10, "title": "Подкормка (по сроку после высадки)" }
      }
    }
  },
  {
    "id": "tomato_pasynkovanie_weekly",
    "title": "Томаты: пасынкование раз в неделю",
    "description": "Если томаты в стадии роста — напоминать раз в 7 дней о пасынковании (в теплице/ОГ).",
    "appliesToKinds": ["tomato"],
    "targetTypes": ["kind", "planting", "bed"],
    "severityDefault": "info",
    "enabledByDefault": true,
    "defaultConfig": { "startDaysAfterPlant": 10, "repeatDays": 7, "createReminderByDefault": true },
    "logic": {
      "when": "daily",
      "conditions": [
        { "type": "planting.kind_is", "kindId": "tomato" },
        { "type": "planting.has_date", "field": "plantedAt" },
        { "type": "planting.days_since", "field": "plantedAt", "gte": 10 },
        { "type": "planting.status_in", "items": ["growing", "flowering", "fruiting"] }
      ],
      "emit": {
        "type": "advice",
        "title": "Томаты: проверьте пасынки",
        "body": "Регулярное пасынкование помогает направить силы растения на урожай.",
        "severity": "info",
        "dedupeWindowHours": 168,
        "autoReminder": { "offsetHours": 18, "title": "Пасынкование томатов (еженедельно)" }
      }
    }
  },
  {
    "id": "potato_hilling_schedule",
    "title": "Картофель: окучивание по срокам",
    "description": "Напоминать об окучивании через N дней после появления всходов (если отмечено событием).",
    "appliesToKinds": ["potato"],
    "targetTypes": ["planting", "kind"],
    "severityDefault": "info",
    "enabledByDefault": true,
    "defaultConfig": { "firstDaysAfterEmergence": 12, "repeatDays": 14, "createReminderByDefault": true },
    "logic": {
      "when": "daily",
      "conditions": [
        { "type": "planting.kind_is", "kindId": "potato" },
        { "type": "planting.has_event", "eventType": "emergence" },
        { "type": "planting.days_since_event", "eventType": "emergence", "gte": 12 }
      ],
      "emit": {
        "type": "advice",
        "title": "Картофель: возможно пора окучивать",
        "body": "Окучивание повышает урожай и защищает клубни. Проверьте высоту ботвы.",
        "severity": "info",
        "dedupeWindowHours": 168,
        "autoReminder": { "offsetHours": 11, "title": "Окучивание картофеля" }
      }
    }
  },
  {
    "id": "harvest_window_by_days_to_maturity",
    "title": "Урожай: приближается срок сбора",
    "description": "На основе daysToMaturity и даты посадки/высадки предупреждать о приближении сбора.",
    "appliesToKinds": ["tomato", "cucumber", "potato", "onion", "carrot", "cabbage", "pepper"],
    "targetTypes": ["planting", "kind"],
    "severityDefault": "info",
    "enabledByDefault": true,
    "defaultConfig": { "notifyDaysBefore": 10, "createReminderByDefault": false },
    "logic": {
      "when": "daily",
      "conditions": [
        { "type": "planting.has_date", "field": "plantedAt" },
        { "type": "planting.days_to_maturity_lte", "basedOnKind": true, "days": 10 }
      ],
      "emit": {
        "type": "advice",
        "title": "Приближается окно урожая",
        "body": "По срокам культуры скоро может начаться сбор. Наблюдайте за зрелостью и планируйте работы.",
        "severity": "info",
        "dedupeWindowHours": 72
      }
    }
  },
  {
    "id": "rainy_period_disease_risk_hint",
    "title": "Риск болезней: затяжные дожди/сырость",
    "description": "Если несколько дней подряд дожди — подсказать профилактику (томаты/огурцы).",
    "appliesToKinds": ["tomato", "cucumber"],
    "targetTypes": ["kind", "plan", "bed", "planting"],
    "severityDefault": "warn",
    "enabledByDefault": true,
    "defaultConfig": { "daysWindow": 3, "rainMmPerDay": 5, "createReminderByDefault": false },
    "logic": {
      "when": "daily+weather_update",
      "conditions": [
        { "type": "weather.rain_days_in_row_gte", "days": 3, "mmPerDay": 5 }
      ],
      "emit": {
        "type": "advice",
        "title": "Сырость несколько дней — риск болезней выше",
        "body": "При затяжных дождях увеличивается риск грибковых заболеваний. Проверьте проветривание/профилактику.",
        "severity": "warn",
        "dedupeWindowHours": 48
      }
    }
  }
]
10.5 demo_seed.json
{
  "demoUser": { "email": "demo@sadik.ladyzenko.ru", "name": "Demo Sadik" },
  "garden": {
    "slug": "demo-anyutin-sadik",
    "title": "Анютин Садик — Демонстрация",
    "visibility": "public",
    "description": "Демо план: грядки + теплица + прогресс + советы."
  },
  "plan": {
    "slug": "season-2026",
    "title": "Сезон 2026",
    "widthM": 24,
    "heightM": 14,
    "gridStepM": 0.5,
    "snapToGrid": true,
    "locationLabel": "Пример локации",
    "privacyLocation": "hidden",
    "lat": 55.75,
    "lon": 37.62,
    "timezone": "Europe/Moscow"
  }
}
11) Реализационный план (фазы)

Phase 0 — Bootstrap

деплой на sadik.ladyzenko.ru

DB + Drizzle

auth (email+google; vkid можно в конце Phase 0)

user_settings (themeId)

settings screen skeleton

Phase 1 — Editor MVP

SVG карта, объекты CRUD

карточка объекта

экспорт PNG (карта + карточка)

Phase 2 — Plantings + Events + Timeline

crop_kinds + varieties + plantings

events

timeline “на дату”

Phase 2.5 — Weather + Reminders + Auto Advice

координаты плана + погода preview + cache + refresh job

reminders + notifications (in-app + email)

rule engine v1 (10 шаблонов)

UI “Культуры на участке” + тумблеры (rule_instances)

Phase 3 — History

change log + snapshots + restore

Phase 4 — Social

explore + топы

comments + ratings + views

12) Acceptance Criteria (минимум)

Phase 0:

signup/login без email-верификации

settings: выбор темы, список подключенных соцсетей (пока может быть только Google), корректно показывает Connected/Not connected

Phase 1:

создать сад+план, нарисовать объекты, экспортнуть PNG

Phase 2:

посадки/события/таймлайн на дату

Phase 2.5:

есть координаты плана, погода preview

reminders работают

включили уведомления для культуры tomato -> приходят советы/уведомления по правилам

connect/disconnect oauth работает безопасно (не запереть аккаунт)

13) Deliverables (что Qoder обязан выдать)

Репозиторий с фронтом/беком

Drizzle schema + migrations

Seed scripts + seed JSON (themes/crops/templates/styles/rules/demo)

Док в README: запуск локально + деплой

Минимальный “Demo сад” в public, чтобы сайт выглядел живым