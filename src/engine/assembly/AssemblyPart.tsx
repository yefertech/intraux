import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { Group, Mesh, MeshStandardMaterial, MathUtils } from 'three'
import { assemblyPosition } from './math'
import type { Vec3 } from './math'

interface Props {
  id: string
  base: Vec3
  offset: Vec3
  progress: number
  selected: boolean
  onSelect?: (id: string) => void
  children: ReactNode
}

export function AssemblyPart({ id, base, offset, progress, selected, onSelect, children }: Props) {
  const ref = useRef<Group>(null)
  useEffect(() => {
    ref.current?.traverse(object => {
      if (!(object instanceof Mesh)) return
      const materials = Array.isArray(object.material) ? object.material : [object.material]
      for (const material of materials) {
        if (material instanceof MeshStandardMaterial) {
          material.emissive.set(selected ? '#b8e785' : '#000000')
          material.emissiveIntensity = selected ? 0.16 : 0
        }
      }
    })
  }, [selected])
  useFrame((_, dt) => {
    if (!ref.current) return
    const [x, y, z] = assemblyPosition(base, offset, progress)
    ref.current.position.set(
      MathUtils.damp(ref.current.position.x, x, 7, dt),
      MathUtils.damp(ref.current.position.y, y, 7, dt),
      MathUtils.damp(ref.current.position.z, z, 7, dt),
    )
  })
  return <group ref={ref} position={assemblyPosition(base, offset, progress)}
    onClick={onSelect ? event => { event.stopPropagation(); onSelect(id) } : undefined}>
    {children}
  </group>
}
