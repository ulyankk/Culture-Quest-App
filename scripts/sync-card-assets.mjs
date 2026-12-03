import { readFile, writeFile, mkdir, copyFile, access } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dataFile = resolve(root, 'data/museums.json')
const data = JSON.parse(await readFile(dataFile, 'utf8'))
// Three filenames in the original folder describe different paintings.
const sources = {
  'tretyakov-epic-ivanov': 'tretyakov-legendary-vasnetsov',
  'tretyakov-legendary-surikov': 'tretyakov-epic-ivanov',
  'tretyakov-legendary-vasnetsov': 'tretyakov-legendary-surikov',
}
const files = data.museums.flatMap(museum => museum.cards.map(card => ({
  card,
  source: resolve(root, '..', dirname(museum.sourceDocument), 'Карточки', `${sources[card.slug] ?? card.slug}.png`),
  target: resolve(root, 'public/museum-art/cards', `${card.slug}.png`),
})))
// Check every source before changing any existing asset.
await Promise.all(files.map(file => access(file.source)))
await mkdir(resolve(root, 'public/museum-art/cards'), { recursive: true })
for (const { card, source, target } of files) {
  await copyFile(source, target)
  card.imageUrl = `/museum-art/cards/${card.slug}.png`
  card.imageIndex = 0
}
await writeFile(dataFile, JSON.stringify(data, null, 2) + '\n')
console.log(`Подключено отдельных изображений: ${files.length}`)
