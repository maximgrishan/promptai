import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function loadEnv() {
  for (const envPath of [
    path.resolve(__dirname, '../../../.env'),
    path.resolve(__dirname, '../../../../.env'),
    path.resolve(process.cwd(), '.env'),
  ]) {
    dotenv.config({ path: envPath, override: false })
  }
}

function defaultPaths() {
  const bundledTemplates = path.resolve(__dirname, 'templates')
  const bundledProjects = path.resolve(__dirname, 'data', 'projects')
  if (fs.existsSync(bundledTemplates)) {
    return {
      projectsRoot: bundledProjects,
      templatesRoot: bundledTemplates,
    }
  }
  return {
    projectsRoot: path.resolve(__dirname, '../../../data/projects'),
    templatesRoot: path.resolve(__dirname, '../../../templates'),
  }
}

function readConfig() {
  loadEnv()
  const defaults = defaultPaths()
  return {
    port: Number(process.env.PORT ?? process.env.PROJECT_API_PORT ?? 3001),
    projectsRoot: process.env.PROJECTS_ROOT ?? defaults.projectsRoot,
    templatesRoot: process.env.TEMPLATES_ROOT ?? defaults.templatesRoot,
    supabaseUrl:
      process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? '',
    supabaseServiceKey:
      process.env.SUPABASE_SERVICE_ROLE_KEY ??
      process.env.VITE_SUPABASE_SERVICE_ROLE_KEY ??
      '',
    apiSecret:
      process.env.PROJECT_API_SECRET ??
      process.env.VITE_PROJECT_API_SECRET ??
      '',
  }
}

export function getRuntimeConfig() {
  return readConfig()
}

export const config = readConfig()
