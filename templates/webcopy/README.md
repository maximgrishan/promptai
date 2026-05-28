# Webcopy site template

Vite SPA · React · TypeScript · Tailwind CSS · PostCSS (Tailwind + Autoprefixer). Single JS + single CSS in `dist/assets/`.

Prepared by ProAIPrompt. In Cursor after `pull_project` (MCP) open the extracted project folder as workspace.

## Промпт в Cursor

В чате агента напиши, например:

```
Собери сайт по @proai-build
```

Skill читает `.cursor/build-rules.md` (если есть), `bundle.json`, `design-system.md`, `structure-homepage.md` и собирает проект по правилам.

## Что подготовлено в `.cursor/`

1. `build-rules.md` — когда задано в ProAIPrompt (Settings → Cursor build)
2. `bundle.json` — имя, домен, сфера, модель Replicate
3. `design-system.md` — стиль и UI
4. `structure-homepage.md` — секции главной

Картинки — в `public/assets/img/`.

## Структура кода

`src/pages/Home/`, `src/components/Header/`, `src/components/Footer/`, `src/components/sections/` — секции по одному компоненту. Tailwind: `src/styles/tailwind.css` (подключён в `main.tsx`).
