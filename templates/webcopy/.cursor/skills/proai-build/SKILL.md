---
name: proai-build
description: Build a marketing site from ProAIPrompt bundle data in this workspace.
---

# Build ProAI site

1. Read `.cursor/build-rules.md` when present and follow it (task, stack, pages, legal, generation requirements). Apply `@frontend-design` when referenced there.
2. Read `.cursor/bundle.json` — `name`, `domain`, `sphere`, and `replicateModel` (Replicate model id for images).
3. Read `.cursor/design-system.md` and follow it for colors, typography, spacing, and components. Map tokens to Tailwind (`src/styles/tailwind.css` `@theme` and utility classes in JSX).
4. For each page you build, read its structure from `.cursor/structure-{page}.md` (e.g. `.cursor/structure-homepage.md` for the main page). Use the file whose slug matches the page.
5. Each homepage section is a separate component under `src/components/sections/<SectionName>/<SectionName>.tsx`. `src/pages/Home/Home.tsx` only composes Header, sections, and Footer.
6. Style with Tailwind utility classes in `className` only. Do not add new rules to CSS files except optional `@theme` in `src/styles/tailwind.css`.
7. For each image slot in the structure, use Replicate MCP with the model from `bundle.json` → `replicateModel`. Save outputs to `public/assets/img/`.
8. Wire image paths in the markup.
9. Run `npm install` then `npm run build` and fix any errors. Build must output one `index.html`, one `/assets/index-*.css`, and one `/assets/index-*.js`.
10. Do not delete ProAIPrompt files under `.cursor/` unless the user asks.
