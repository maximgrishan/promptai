import { access, cp, copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const apiDist = path.join(root, 'dist', 'api')
const envSrc = path.join(root, '.env')

const apiPkgSrc = path.join(root, 'packages', 'project-api', 'package.json')
const apiPkgDest = path.join(apiDist, 'package.json')
await copyFile(apiPkgSrc, apiPkgDest)

try {
  const raw = await readFile(apiPkgDest, 'utf8')
  const pkg = JSON.parse(raw)
  pkg.scripts = {
    ...(pkg.scripts ?? {}),
    start: 'node --disable-wasm-trap-handler index.js',
  }
  await writeFile(apiPkgDest, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8')
  console.log(
    'stage-api-dist: patched dist/api/package.json start → node --disable-wasm-trap-handler index.js',
  )
} catch {
  console.warn('stage-api-dist: failed to patch dist/api/package.json')
}

await rm(path.join(apiDist, 'templates'), { recursive: true, force: true })
await cp(path.join(root, 'templates'), path.join(apiDist, 'templates'), {
  recursive: true,
})
await mkdir(path.join(apiDist, 'data', 'projects'), { recursive: true })

try {
  await access(envSrc)
  await copyFile(envSrc, path.join(apiDist, '.env'))
  console.log('stage-api-dist: copied .env → dist/api/.env')
} catch {
  console.warn('stage-api-dist: no .env in repo root — add one or set env vars on the host')
}
