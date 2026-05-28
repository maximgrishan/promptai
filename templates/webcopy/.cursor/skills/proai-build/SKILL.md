---
name: proai-build
description: Build a marketing site from ProAIPrompt bundle data in this workspace.
---

# Build ProAI site

1. Read `.cursor/bundle.json` — `name`, `domain`, `sphere`, and `replicateModel` (Replicate model id for images).
2. Read `.cursor/design-system.md` and follow it for colors, typography, spacing, and components. Map rules to `src/styles/tokens.css` and page markup.
3. For each page you build, read its structure from `.cursor/structure-{page}.md` (e.g. `.cursor/structure-homepage.md` for the main page). Use the file whose slug matches the page.
4. Implement sections from that page's structure file in `index.html` / `src/` using semantic HTML and existing styles.
5. For each image slot in the structure, use Replicate MCP with the model from `bundle.json` → `replicateModel` (do not hardcode a model name). Save outputs to `public/images/` with descriptive filenames.
6. Wire image paths in the markup.
7. Run `npm install` then `npm run build` and fix any errors.
8. Do not delete ProAIPrompt files under `.cursor/` (`bundle.json`, `design-system.md`, `structure-*.md`) unless the user asks.
