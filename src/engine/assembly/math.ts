export type Vec3 = [number, number, number]

export function assemblyPosition(base: Vec3, offset: Vec3, progress: number): Vec3 {
  const p = Math.max(0, Math.min(1, progress))
  return [base[0] + offset[0] * p, base[1] + offset[1] * p, base[2] + offset[2] * p]
}
