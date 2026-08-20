import archiver from 'archiver'
import fs from 'fs-extra'
import path from 'node:path'
import { createReadStream, createWriteStream } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { projectDir } from './prepare.js'

export async function createProjectZip(projectId: string): Promise<string> {
  const dir = projectDir(projectId)
  if (!(await fs.pathExists(dir))) {
    throw new Error('Project not prepared. Run prepare first.')
  }

  const zipPath = path.join(dir, '..', `${projectId}.zip`)
  await fs.remove(zipPath)

  await new Promise<void>((resolve, reject) => {
    const output = createWriteStream(zipPath)
    const archive = archiver('zip', { zlib: { level: 9 } })
    output.on('close', () => resolve())
    archive.on('error', reject)
    archive.pipe(output)
    archive.directory(dir, false)
    archive.finalize()
  })

  return zipPath
}

export async function streamProjectZip(
  projectId: string,
  dest: NodeJS.WritableStream,
): Promise<void> {
  const zipPath = await createProjectZip(projectId)
  await pipeline(createReadStream(zipPath), dest)
  await fs.remove(zipPath)
}
