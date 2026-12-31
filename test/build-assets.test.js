import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync, readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join, dirname} from 'node:path'

// The portable build inlines the entry script into index.html and deletes the
// chunk. Vite writes each recording as new URL("<file>", import.meta.url),
// which is relative to the chunk in assets/; once that chunk is gone the URL
// is resolved against the page itself and every clip asks for /<file> at the
// site root. All of them 404, and the game is silent while the tests stay
// green, because under Node import.meta.glob does not exist.
//
// This check reads the built page and resolves each URL the way the browser
// does. It only runs when a build is present: dist/ is not committed, and CI
// may run the suite before a build.
const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const page = join(root, 'dist', 'index.html')

test('every recording referenced by the portable build resolves to a file', {skip: !existsSync(page)}, () => {
  const html = readFileSync(page, 'utf8')
  const urls = [...html.matchAll(/new URL\("([^"]+\.mp3)",import\.meta\.url\)/g)].map(m => m[1])
  assert.ok(urls.length > 0, 'expected the build to reference recordings')
  const broken = urls.filter(url => !existsSync(join(root, 'dist', url)))
  assert.deepEqual(broken.slice(0, 5), [], `${broken.length} recordings would 404`)
})
