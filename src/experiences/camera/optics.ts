export const apertureValues = [1.4, 2, 2.8, 4, 5.6, 8, 11, 16] as const

// Relative irradiance at fixed scene, focal length, shutter and ideal transmission.
export function relativeLight(fNumber: number): number {
  return Math.min(1, (1.4 / Math.max(1.4, fNumber)) ** 2)
}

export function apertureRadius(fNumber: number): number {
  return 0.47 * 1.4 / Math.max(1.4, fNumber)
}
