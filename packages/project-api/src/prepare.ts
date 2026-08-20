import fs from 'fs-extra'
import path from 'node:path'
import { config } from './config.js'
import {
  buildRulesPlaceholderValues,
  substitutePlaceholders,
} from './placeholders.js'
import {
  fetchCursorBuildRules,
  fetchProject,
  fetchSiteTemplateId,
  getReplicateModelHint,
  updateProjectData,
} from './supabase.js'

const DESIGN_SYSTEM_KEYS = [
  'DESIGN_SYSTEM_MD',
  'DESIGN_SYSTEM',
  'DESIGN_SYSTEM_JSON',
] as const

function normalizeDesignSystemMd(raw: string | undefined): string {
  if (!raw?.trim()) return ''
  let text = raw.trim()
  const fenced = text.match(/^```(?:markdown|md)?\s*\n([\s\S]*?)```\s*$/i)
  if (fenced) text = fenced[1].trim()
  return text
}

function pickDesignSystemMd(data: Record<string, string>): string {
  for (const key of DESIGN_SYSTEM_KEYS) {
    const md = normalizeDesignSystemMd(data[key])
    if (md) return md
  }
  return ''
}

const TEMPLATE_COPY_SKIP_DIRS = new Set(['node_modules', 'dist', 'dist-ssr', '.git'])

function shouldCopyTemplateFile(src: string, templatePath: string): boolean {
  const rel = path.relative(templatePath, src)
  if (!rel) return true
  const parts = rel.split(path.sep)
  if (parts.some((p) => TEMPLATE_COPY_SKIP_DIRS.has(p))) return false
  if (parts.some((p) => p.endsWith('.tsbuildinfo'))) return false
  return true
}

export async function prepareProject(projectId: string, clean = false): Promise<string> {
  const project = await fetchProject(projectId)
  const templateId = await fetchSiteTemplateId(project.site_type_id)
  const templatePath = path.join(config.templatesRoot, templateId)
  const dest = path.join(config.projectsRoot, projectId)

  if (!(await fs.pathExists(templatePath))) {
    throw new Error(`Template not found: ${templateId}`)
  }

  if (clean && (await fs.pathExists(dest))) {
    await fs.remove(dest)
  }

  await fs.ensureDir(config.projectsRoot)
  await fs.copy(templatePath, dest, {
    overwrite: true,
    filter: (src) => shouldCopyTemplateFile(src, templatePath),
  })

  const designMd = pickDesignSystemMd(project.data)
  const replicateModel = await getReplicateModelHint()

  const bundle = {
    name: project.data.PROJECT_NAME?.trim() || project.name,
    domain: project.data.DOMAIN?.trim() ?? '',
    sphere: project.data.SPHERE?.trim() ?? '',
    replicateModel,
  }

  const structurePages: Array<{ slug: string; dataKey: string }> = [
    { slug: 'homepage', dataKey: 'STRUCTURE_RESULT' },
  ]

  const cursorDir = path.join(dest, '.cursor')
  await fs.ensureDir(cursorDir)

  const legacyDesignImages = path.join(cursorDir, 'design-images')
  if (await fs.pathExists(legacyDesignImages)) {
    await fs.remove(legacyDesignImages)
  }

  for (const legacyFile of [
    path.join(dest, 'design-tokens.json'),
    path.join(cursorDir, 'design-tokens.json'),
  ]) {
    if (await fs.pathExists(legacyFile)) {
      await fs.remove(legacyFile)
    }
  }

  const legacyContentDir = path.join(dest, 'content')
  if (await fs.pathExists(legacyContentDir)) {
    for (const entry of await fs.readdir(legacyContentDir)) {
      if (entry.startsWith('structure-') && entry.endsWith('.md')) {
        await fs.remove(path.join(legacyContentDir, entry))
      }
    }
    const legacyStructure = path.join(legacyContentDir, 'structure.md')
    if (await fs.pathExists(legacyStructure)) {
      await fs.remove(legacyStructure)
    }
  }
  for (const entry of await fs.readdir(cursorDir)) {
    if (entry.startsWith('structure-') && entry.endsWith('.md')) {
      await fs.remove(path.join(cursorDir, entry))
    }
  }

  await fs.writeJson(path.join(cursorDir, 'bundle.json'), bundle, { spaces: 2 })

  if (designMd) {
    await fs.writeFile(path.join(cursorDir, 'design-system.md'), designMd, 'utf8')
  }

  for (const { slug, dataKey } of structurePages) {
    const text = project.data[dataKey]?.trim() ?? ''
    if (text) {
      await fs.writeFile(path.join(cursorDir, `structure-${slug}.md`), text, 'utf8')
    }
  }

  const rulesByTemplate = await fetchCursorBuildRules()
  const buildRulesTemplate = rulesByTemplate[templateId]?.trim() ?? ''
  const buildRulesPath = path.join(cursorDir, 'build-rules.md')
  if (buildRulesTemplate) {
    const placeholderValues = buildRulesPlaceholderValues(project.data, bundle)
    const buildRules = substitutePlaceholders(buildRulesTemplate, placeholderValues)
    await fs.writeFile(buildRulesPath, buildRules, 'utf8')
  } else if (await fs.pathExists(buildRulesPath)) {
    await fs.remove(buildRulesPath)
  }

  await updateProjectData(projectId, {
    PREPARE_STATUS: 'prepared',
    PREPARE_PATH: dest,
    PREPARED_AT: new Date().toISOString(),
  })

  return dest
}

export function projectDir(projectId: string): string {
  return path.join(config.projectsRoot, projectId)
}
