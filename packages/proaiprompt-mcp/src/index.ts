#!/usr/bin/env node
// @ts-nocheck — MCP SDK + Zod causes TS2589 deep instantiation on tool schemas
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { createClient } from '@supabase/supabase-js'
import fs from 'fs-extra'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { z } from 'zod'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)
const moduleDir = path.dirname(fileURLToPath(import.meta.url))

const supabaseUrl = process.env.SUPABASE_URL ?? ''
const supabaseKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_ANON_KEY ?? ''
const projectApiUrl = (process.env.PROJECT_API_URL ?? 'http://127.0.0.1:3001').replace(
  /\/$/,
  '',
)
const apiSecret = process.env.PROJECT_API_SECRET ?? ''
const proaiRoot = process.env.PROAIPROMPT_ROOT ?? path.resolve(moduleDir, '../../..')

function supabase() {
  if (!supabaseUrl || !supabaseKey) {
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or ANON) required')
  }
  return createClient(supabaseUrl, supabaseKey)
}

async function apiFetch(pathname: string, init?: RequestInit) {
  const headers: Record<string, string> = {
    ...(init?.headers as Record<string, string>),
  }
  if (apiSecret) headers['x-api-key'] = apiSecret
  const res = await fetch(`${projectApiUrl}${pathname}`, { ...init, headers })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error((body as { error?: string }).error ?? res.statusText)
  }
  return body
}

const server = new McpServer({
  name: 'proaiprompt',
  version: '0.1.0',
})

server.tool(
  'list_projects',
  'List active projects from Supabase',
  {},
  async () => {
    const { data, error } = await supabase()
      .from('projects')
      .select('id, name, status, data, site_type_id')
      .eq('status', 'active')
      .order('updated_at', { ascending: false })
    if (error) throw error
    const lines = (data ?? []).map(
      (p) =>
        `- ${p.name} (${p.id}) prepare=${(p.data as Record<string, string>)?.PREPARE_STATUS ?? 'none'}`,
    )
    return {
      content: [
        {
          type: 'text',
          text: lines.length ? lines.join('\n') : 'No active projects.',
        },
      ],
    }
  },
)

server.tool(
  'get_project_data',
  'Get project.data and metadata',
  { projectId: z.string() },
  async ({ projectId }) => {
    const { data, error } = await supabase()
      .from('projects')
      .select('*')
      .eq('id', projectId)
      .single()
    if (error) throw error
    return {
      content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
    }
  },
)

server.tool(
  'prepare_project',
  'Scaffold template + bundle on server (project-api)',
  {
    projectId: z.string(),
    clean: z.boolean().optional(),
  },
  async ({ projectId, clean }) => {
    const result = await apiFetch(`/api/projects/${projectId}/prepare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clean: clean ?? false }),
    })
    return {
      content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
    }
  },
)

server.tool(
  'pull_project',
  'Prepare on server, download zip, extract into target directory',
  {
    projectId: z.string(),
    targetPath: z
      .string()
      .describe('Absolute path to extract the full project (e.g. workspace folder)'),
  },
  async ({ projectId, targetPath }) => {
    await apiFetch(`/api/projects/${projectId}/prepare`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clean: true }),
    })

    const headers: Record<string, string> = {}
    if (apiSecret) headers['x-api-key'] = apiSecret
    const res = await fetch(`${projectApiUrl}/api/projects/${projectId}/archive`, {
      headers,
    })
    if (!res.ok) {
      const t = await res.text()
      throw new Error(t || res.statusText)
    }

    const zipPath = path.join(proaiRoot, 'data', 'tmp', `${projectId}-pull.zip`)
    await fs.ensureDir(path.dirname(zipPath))
    const buf = Buffer.from(await res.arrayBuffer())
    await fs.writeFile(zipPath, buf)

    await fs.ensureDir(targetPath)
    await fs.emptyDir(targetPath)

    if (process.platform === 'win32') {
      await execFileAsync(
        'powershell',
        [
          '-NoProfile',
          '-Command',
          `Expand-Archive -Path '${zipPath.replace(/'/g, "''")}' -DestinationPath '${targetPath.replace(/'/g, "''")}' -Force`,
        ],
        { maxBuffer: 20 * 1024 * 1024 },
      )
    } else {
      await execFileAsync('unzip', ['-o', zipPath, '-d', targetPath], {
        maxBuffer: 20 * 1024 * 1024,
      })
    }

    await fs.remove(zipPath)

    return {
      content: [
        {
          type: 'text',
          text: `Project extracted to ${targetPath}. Open this folder in Cursor and run the proai-build skill.`,
        },
      ],
    }
  },
)

async function main() {
  const transport = new StdioServerTransport()
  await server.connect(transport)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
