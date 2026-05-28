# Webcopy site template

Prepared by ProAIPrompt server. In Cursor after `pull_project`:

1. Read `.cursor/bundle.json` (`name`, `domain`, `sphere`, `replicateModel`)
2. Read `.cursor/design-system.md` and apply to styles and UI
3. Read page structure from `.cursor/structure-{page}.md` (e.g. `structure-homepage.md`)
4. Build pages from the matching structure file
5. Generate images via Replicate MCP (`replicateModel` from bundle) into `public/images/`
6. Run `npm install && npm run build`
