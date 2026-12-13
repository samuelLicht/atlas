import { Stars, useTexture } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Suspense, useMemo, useRef } from 'react'
import * as THREE from 'three'

const EARTH_RADIUS = 2
const TEXTURES = [
  '/textures/earth-day.jpg',
  '/textures/earth-bump.jpg',
  '/textures/earth-water.jpg',
  '/textures/earth-clouds.jpg',
]

const AXIAL_TILT = THREE.MathUtils.degToRad(23.4)

const atmosphereVertex = /* glsl */ `
  varying vec3 vNormal;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const atmosphereFragment = /* glsl */ `
  varying vec3 vNormal;
  uniform vec3 glowColor;
  void main() {
    float intensity = pow(0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 3.0);
    gl_FragColor = vec4(glowColor, 1.0) * intensity;
  }
`

interface EarthProps {
  rotate: boolean
}

function Earth({ rotate }: EarthProps) {
  const [day, bump, water, clouds] = useTexture(TEXTURES, (loaded) => {
    const dayTexture = Array.isArray(loaded) ? loaded[0] : loaded
    dayTexture.colorSpace = THREE.SRGBColorSpace
    dayTexture.anisotropy = 8
  })

  const earthRef = useRef<THREE.Mesh>(null)
  const cloudsRef = useRef<THREE.Mesh>(null)

  const atmosphereMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: atmosphereVertex,
        fragmentShader: atmosphereFragment,
        uniforms: { glowColor: { value: new THREE.Color('#4fc3f7') } },
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
      }),
    [],
  )

  useFrame((_, delta) => {
    if (!rotate) return
    if (earthRef.current) earthRef.current.rotation.y += delta * 0.035
    if (cloudsRef.current) cloudsRef.current.rotation.y += delta * 0.045
  })

  return (
    <group rotation={[0, 0, AXIAL_TILT]}>
      <mesh ref={earthRef} rotation={[0, -1.9, 0]}>
        <sphereGeometry args={[EARTH_RADIUS, 128, 128]} />
        <meshPhongMaterial
          map={day}
          bumpMap={bump}
          bumpScale={0.04}
          specularMap={water}
          specular={new THREE.Color('#355a7a')}
          shininess={14}
        />
      </mesh>
      <mesh ref={cloudsRef} rotation={[0, -1.9, 0]}>
        <sphereGeometry args={[EARTH_RADIUS * 1.008, 96, 96]} />
        <meshPhongMaterial alphaMap={clouds} transparent opacity={0.85} depthWrite={false} color="#ffffff" />
      </mesh>
      <mesh scale={1.17} material={atmosphereMaterial}>
        <sphereGeometry args={[EARTH_RADIUS, 64, 64]} />
      </mesh>
    </group>
  )
}

interface CameraRigProps {
  zooming: boolean
  onZoomComplete?: () => void
}

/** Moves the camera from the hero framing toward the planet when the user starts exploring. */
function CameraRig({ zooming, onZoomComplete }: CameraRigProps) {
  const { camera } = useThree()
  const done = useRef(false)
  const start = useMemo(() => new THREE.Vector3(0, 0.2, 6.4), [])
  const end = useMemo(() => new THREE.Vector3(0, -0.25, 1.05), [])

  useFrame((_, delta) => {
    const target = zooming ? end : start
    camera.position.lerp(target, Math.min(1, delta * (zooming ? 2.2 : 4)))
    camera.lookAt(0, zooming ? -1.6 : -1.1, 0)
    if (zooming && !done.current && camera.position.distanceTo(end) < 0.08) {
      done.current = true
      onZoomComplete?.()
    }
  })

  return null
}

export interface EarthSceneProps {
  rotate?: boolean
  zooming?: boolean
  onZoomComplete?: () => void
}

export default function EarthScene({ rotate = true, zooming = false, onZoomComplete }: EarthSceneProps) {
  return (
    <Canvas
      className="earth-canvas"
      camera={{ position: [0, 0.2, 6.4], fov: 45, near: 0.1, far: 200 }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
    >
      <ambientLight intensity={0.18} />
      <directionalLight position={[-6, 3, 5]} intensity={2.4} color="#fff6e8" />
      <Stars radius={90} depth={40} count={4500} factor={3.2} saturation={0} fade speed={rotate ? 0.4 : 0} />
      <Suspense fallback={null}>
        <group position={[0, -2.55, 0]}>
          <Earth rotate={rotate} />
        </group>
      </Suspense>
      <CameraRig zooming={zooming} onZoomComplete={onZoomComplete} />
    </Canvas>
  )
}
