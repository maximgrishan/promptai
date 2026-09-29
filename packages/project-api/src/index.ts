import cors from 'cors'
import express from 'express'
import fs from 'fs-extra'
import { createReadStream } from 'node:fs'
import path from 'node:path'
import { streamProjectZip } from './archive.js'
import { config } from './config.js'
import { generateText, type ChatMessage } from './huggingface.js'
import { prepareProject, projectDir } from './prepare.js'
import { fetchProject, getAiConfig, hasSupabaseConfig, type DbProject } from './supabase.js'

function archiveFilename(project: DbProject): string {
  const base =
    project.data.DOMAIN?.trim() ||
    project.data.PROJECT_NAME?.trim() ||
    project.name ||
    'project'
  return `${base.replace(/[^\w.-]+/g, '_')}.zip`
}

const app = express()
app.use(cors())
app.use(express.json({ limit: '30mb' }))

function paramId(req: express.Request): string {
  const id = req.params.id
  return Array.isArray(id) ? id[0] : id
}

function auth(req: express.Request, res: express.Response, next: express.NextFunction) {
  if (!config.apiSecret) return next()
  const key = req.headers['x-api-key'] ?? req.query.apiKey
  if (key !== config.apiSecret) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }
  next()
}

app.get('/health', (_req, res) => {
  res.json({ ok: true })
})

app.get('/api/templates', auth, async (_req, res) => {
  try {
    const root = config.templatesRoot
    if (!(await fs.pathExists(root))) {
      res.json({ templates: [] })
      return
    }
    const entries = await fs.readdir(root, { withFileTypes: true })
    const templates = entries
      .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort()
    res.json({ templates })
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to list templates'
    res.status(500).json({ error: message })
  }
})

app.post('/api/projects/:id/prepare', auth, async (req, res) => {
  try {
    const clean = req.body?.clean === true
    const templateId = typeof req.body?.templateId === 'string' ? req.body.templateId : undefined
    const dest = await prepareProject(paramId(req), clean, templateId)
    res.json({ ok: true, path: dest })
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Prepare failed'
    res.status(500).json({ error: message })
  }
})

app.get('/api/projects/:id/status', auth, async (req, res) => {
  try {
    const id = paramId(req)
    const project = await fetchProject(id)
    const dir = projectDir(id)
    const exists = await fs.pathExists(dir)
    res.json({
      prepareStatus: project.data.PREPARE_STATUS ?? (exists ? 'prepared' : 'none'),
      path: exists ? dir : null,
    })
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Status failed'
    res.status(500).json({ error: message })
  }
})

app.get('/api/projects/:id/archive', auth, async (req, res) => {
  try {
    const id = paramId(req)
    const dir = projectDir(id)
    if (!(await fs.pathExists(dir))) {
      await prepareProject(id, false)
    }
    const project = await fetchProject(id)
    const filename = archiveFilename(project)
    res.setHeader('Content-Type', 'application/zip')
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
    await streamProjectZip(id, res)
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Archive failed'
    res.status(500).json({ error: message })
  }
})

app.post('/api/ai/generate', auth, async (req, res) => {
  req.setTimeout(600_000)
  res.setTimeout(600_000)
  try {
    const { messages, prompt, modelId } = req.body as {
      messages?: ChatMessage[]
      prompt?: string
      modelId?: string
    }
    if (!messages?.length && !prompt?.trim()) {
      res.status(400).json({ error: 'messages are required' })
      return
    }
    if (!modelId?.trim()) {
      res.status(400).json({ error: 'modelId is required' })
      return
    }
    const text = await generateText(messages, modelId.trim(), prompt)
    res.json({ text })
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Generate failed'
    res.status(500).json({ error: message })
  }
})

app.listen(config.port, () => {
  console.log(`project-api listening on :${config.port}`)
  console.log(`projects root: ${config.projectsRoot}`)
  console.log(`templates root: ${config.templatesRoot}`)
  console.log(`supabase: ${hasSupabaseConfig() ? 'configured' : 'missing URL or service role in .env'}`)
  void getAiConfig().then((c) => {
    console.log(
      `huggingface: ${c.huggingfaceApiKey ? 'key ok' : 'key missing (Settings → AI)'} · models ${c.huggingfaceModels.length}`,
    )
  })
})
