// Country shapes, colours and distances, from the bundled 1:50m atlas.
import { feature, mesh, neighbors } from 'topojson-client'
import { geoArea, geoAzimuthalEqualArea, geoCentroid, geoContains, geoDistance, geoInterpolate, geoPath } from 'd3-geo'

const EARTH_KM = 6371
export const LAND = ['#ffc94d', '#ff8f7d', '#7fcf9a', '#f7e6b5', '#e6a3d0']

export function buildAtlas(topology) {
  const object = topology.objects.countries
  const near = neighbors(object.geometries)
  const tint = []
  object.geometries.forEach((_, i) => {
    const taken = new Set(near[i].map((j) => tint[j]))
    const free = LAND.map((_, c) => c).filter((c) => !taken.has(c))
    tint[i] = free.length ? free[i % free.length] : 0
  })
  const land = feature(topology, object)
  land.features = land.features.map((f, i) => ({
    type: 'Feature',
    id: i,
    properties: { atlasId: f.id ?? '', color: LAND[tint[i]] },
    geometry: f.geometry,
  }))
  return {
    land, // spherical, for d3
    drawable: { ...land, features: land.features.map(unwrapped) }, // planar, for MapLibre
    borders: mesh(topology, object, (a, b) => a !== b),
    find: (atlasId) => land.features.find((f) => f.properties.atlasId === atlasId),
  }
}

const polygonsOf = ({ geometry }) =>
  geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates

// Rings that cross the date line jump from 180 to -180, which a flat renderer
// draws as a streak around the world. Let longitudes run past 180 instead.
function unwrapped(country) {
  const coordinates = polygonsOf(country).map((polygon) => {
    let anchor
    return polygon.map((ring) => {
      const out = [ring[0].slice()]
      for (let i = 1; i < ring.length; i++) {
        let [lng, lat] = ring[i]
        const previous = out[i - 1][0]
        lng += Math.round((previous - lng) / 360) * 360
        out.push([lng, lat])
      }
      anchor ??= out[0][0]
      const shift = Math.round((anchor - out[0][0]) / 360) * 360
      if (shift) out.forEach((pt) => { pt[0] += shift })
      // Antarctica circles the pole, so close it along the bottom edge.
      if (Math.abs(out.at(-1)[0] - out[0][0]) > 180) {
        out.push([out.at(-1)[0], -90], [out[0][0], -90], out[0].slice())
      }
      return out
    })
  })
  return { ...country, geometry: { type: 'MultiPolygon', coordinates } }
}

// Drops far-flung specks so outlines and framing follow the main landmass.
export function mainland(country) {
  const parts = polygonsOf(country).map((coordinates) => {
    const shape = { type: 'Polygon', coordinates }
    return { coordinates, area: geoArea(shape) }
  })
  const largest = Math.max(...parts.map((p) => p.area))
  return {
    type: 'Feature',
    properties: country.properties,
    geometry: {
      type: 'MultiPolygon',
      coordinates: parts.filter((p) => p.area > largest * 0.01).map((p) => p.coordinates),
    },
  }
}

export function frameOf(country) {
  const shape = mainland(country)
  const center = geoCentroid(shape)
  const radius = Math.max(...shape.geometry.coordinates.flatMap((p) => p[0]).map((pt) => geoDistance(center, pt)))
  return { center, radius }
}

// Distance from a tap to the country: 0 inside, otherwise to the nearest border.
export function measure(country, point) {
  if (geoContains(country, point)) return { km: 0, nearest: point }
  let best = Infinity
  let nearest = point
  const check = (pt) => {
    const d = geoDistance(point, pt)
    if (d < best) {
      best = d
      nearest = pt
    }
  }
  for (const polygon of polygonsOf(country)) {
    const ring = polygon[0]
    for (let i = 1; i < ring.length; i++) {
      check(ring[i])
      // Long straight borders have few vertices, so sample along them.
      const length = geoDistance(ring[i - 1], ring[i])
      const steps = Math.floor(length / 0.005)
      if (steps > 0) {
        const at = geoInterpolate(ring[i - 1], ring[i])
        for (let s = 1; s <= steps; s++) check(at(s / (steps + 1)))
      }
    }
  }
  return { km: Math.round(best * EARTH_KM), nearest }
}

export function outlinePath(country, size) {
  const shape = mainland(country)
  const [lng, lat] = geoCentroid(shape)
  const projection = geoAzimuthalEqualArea().rotate([-lng, -lat]).fitExtent([[4, 4], [size - 4, size - 4]], shape)
  return geoPath(projection).digits(1)(shape)
}
