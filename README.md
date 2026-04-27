# ProAIPrompt v2

SaaS dashboard + builder для производства сайтов по алгоритмическим таймлайнам.
Хранилище: Supabase (anonymous auth). UI: React 19 + Mantine 8 + Tiptap.

## Sections

- **Projects** — карточки проектов, привязанные к Site Type, накопленные данные
- **Process** — раннер таймлайна выбранного проекта (с ветвлениями)
- **Prompts** — Tiptap-редактор промптов с инлайн-вставкой плейсхолдеров
- **Process Builder** — конструктор таймлайнов (prompt / instruction / data form / checklist / branch)
- **Settings** — Site Types, Placeholders, Countries, Checklist Templates

## Setup

1. Установка:
   ```bash
   npm install
   ```
2. Создай Supabase проект, включи **Anonymous Sign-Ins** в `Authentication → Providers`.
3. Скопируй `.env.example` → `.env`, подставь URL и anon key.
4. В Supabase SQL Editor выполни `supabase/schema.sql` (создаст таблицы, индексы, RLS).
5. Запусти dev:
   ```bash
   npm run dev
   ```

## Schema overview

- `site_types` — типы сайтов
- `projects` — проекты (data: JSONB накопленных значений, progress: JSONB)
- `prompts` — промпты с custom_placeholders (JSONB)
- `placeholders` — глобальные плейсхолдеры (project / prompt scope)
- `process_templates` — таймлайны (steps: nested JSONB tree, поддержка branch)
- `checklist_templates` — переиспользуемые чеклисты
- `countries` — справочник стран (телефон, ZIP, город)

## Placeholder syntax

В контенте промптов используй `**NAME**`. При выполнении шага значения подставляются из `project.data`.

## TODO

- [ ] Посмотреть нужен ли у Placeholder раздел Prompts-only