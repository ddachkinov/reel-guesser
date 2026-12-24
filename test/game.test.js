import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { buildAtlas, measure, outlinePath, LAND } from '../src/game/atlas.js'
import { countryIndex, nextGlobePage, pageAt, pointsFor, reducer } from '../src/game/rules.js'

const file = new URL('../node_modules/world-atlas/countries-50m.json', import.meta.url)
const atlas = buildAtlas(JSON.parse(readFileSync(file)))
const source = readFileSync(new URL('../src/data/countries.js', import.meta.url), 'utf8')

test('feed runs cover, clues, globe, with a recap after five rounds', () => {
  assert.equal(pageAt(0).type, 'cover')
  assert.deepEqual(pageAt(1), { type: 'clues', round: 0 })
  assert.deepEqual(pageAt(10), { type: 'globe', round: 4 })
  assert.equal(pageAt(11).type, 'recap')
  assert.deepEqual(pageAt(12), { type: 'clues', round: 5 })
  assert.equal(nextGlobePage(11), 13)
})

test('all countries appear before repeats, and never back to back', () => {
  for (let seed = 0; seed < 300; seed++) {
    const order = Array.from({ length: 40 }, (_, r) => countryIndex(r, 10, seed))
    assert.equal(new Set(order.slice(10, 20)).size, 10)
    order.forEach((c, i) => assert.notEqual(c, order[i + 1]))
  }
})

test('clues cost points and going back costs nothing', () => {
  assert.equal(pointsFor(0, 1), 1000)
  assert.equal(pointsFor(0, 3), 700)
  assert.equal(pointsFor(2500, 1), 500)
  assert.equal(pointsFor(9000, 1), 0)
  let s = { rounds: {}, total: 0, games: 0, streak: 0, best: 0 }
  for (const clue of [1, 0, 1, 0]) s = reducer(s, { type: 'clue', round: 0, clue })
  assert.equal(s.rounds[0].seen, 2)
  s = reducer(s, { type: 'answer', round: 0, km: 0, guess: [0, 0] })
  assert.equal(s.total, 850)
  assert.equal(reducer(s, { type: 'answer', round: 0, km: 0, guess: [1, 1] }), s)
})

test('every country resolves in the atlas; inside is 0 km', () => {
  const ids = [...source.matchAll(/atlasId: '(\d+)'/g)].map((m) => m[1])
  assert.equal(ids.length, 10)
  for (const id of ids) assert.ok(outlinePath(atlas.find(id), 300).length > 100, id)
  assert.equal(measure(atlas.find('076'), [-60, -5]).km, 0)
  const london = measure(atlas.find('578'), [-0.1, 51.5]).km
  assert.ok(london > 700 && london < 1100, `London to Norway: ${london}`)
  // Khartoum to Egypt's straight southern border, 22N
  const sudan = measure(atlas.find('818'), [32.5, 15.5]).km
  assert.ok(Math.abs(sudan - 722) < 15, `Khartoum to Egypt: ${sudan}`)
  assert.ok(atlas.land.features.every((f) => LAND.includes(f.properties.color)))
})

test('no drawn country edge jumps across the date line', () => {
  for (const f of atlas.drawable.features)
    for (const ring of f.geometry.coordinates.flat())
      for (let i = 1; i < ring.length; i++)
        if (ring[i][1] > -89) assert.ok(Math.abs(ring[i][0] - ring[i - 1][0]) < 90, String(f.properties.atlasId))
})
