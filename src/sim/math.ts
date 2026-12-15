export const TAU = 2 * Math.PI
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const damp = (a: number, b: number, rate: number, dt: number) => mix(a, b, 1 - Math.exp(-rate * dt))
export const wrap = (v: number, length: number) => ((v % length) + length) % length
export const angle = (v: number) => v - TAU * Math.round(v / TAU)
export const hypot = (x: number, z: number) => Math.sqrt(x * x + z * z)
export const distance = (a: Point, b: Point) => hypot(a.x - b.x, a.z - b.z)
export type Point = { x: number, z: number }
export type XYZ = Point & { y: number }
export function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
const grid = (x: number, z: number) => {
  let h = Math.imul(1597334677, x) ^ Math.imul(3812015801, z)
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
  return ((h ^ h >>> 15) >>> 0) / 4294967295
}
export function noise(x: number, z: number) {
  const i = Math.floor(x), j = Math.floor(z)
  const u = smooth(0, 1, x - i), v = smooth(0, 1, z - j)
  return mix(mix(grid(i, j), grid(i + 1, j), u), mix(grid(i, j + 1), grid(i + 1, j + 1), u), v)
}
export function fbm(x: number, z: number) {
  return noise(x,z) * 0.52 + noise(z*2.1, x*2.1)*0.26 + noise(x*4.27,z*4.27)*0.14 + noise(z*8.8,x*8.8)*0.08
}
