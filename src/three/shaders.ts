import * as THREE from 'three';

export interface PrintShaderUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uBuildProgress: THREE.IUniform<number>;
  uLayerStriation: THREE.IUniform<number>;
  uColorMix: THREE.IUniform<number>;
  uBaseMono: THREE.IUniform<THREE.Color>;
  uTargetColor: THREE.IUniform<THREE.Color>;
  uOpacity: THREE.IUniform<number>;
  uTime: THREE.IUniform<number>;
}

const commonVertexShader = /* glsl */ `
  varying vec3 vLocalPos;
  varying vec3 vWorldPos;
  varying vec3 vNormalWorld;
  varying vec3 vLocalNormal;
  varying vec2 vUv;

  void main() {
    vLocalPos = position;
    vLocalNormal = normal;
    vUv = uv;
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const cubieFragmentShader = /* glsl */ `
  uniform float uBuildProgress;
  uniform float uLayerStriation;
  uniform float uColorMix;
  uniform vec3 uBaseMono;
  uniform vec3 uTargetColor;
  uniform float uOpacity;
  uniform float uTime;

  varying vec3 vLocalPos;
  varying vec3 vWorldPos;
  varying vec3 vNormalWorld;
  varying vec3 vLocalNormal;
  varying vec2 vUv;

  void main() {
    if (uBuildProgress <= 0.001) {
      discard;
    }

    // World Y range during Section 2 exploded build is roughly [-2.1, +2.1]
    float minY = -2.15;
    float maxY = 2.15;
    float normY = clamp((vWorldPos.y - minY) / (maxY - minY), 0.0, 1.0);

    // Layer-by-layer back-and-forth nozzle raster sweep at the active printing front
    float layerCount = 36.0;
    float activeY = uBuildProgress;
    float bandHeight = 1.0 / layerCount;

    if (uBuildProgress < 0.998) {
      if (normY > activeY + bandHeight) {
        discard;
      }
      // Inside the active nozzle layer band: sweep horizontally left->right on even layers, right->left on odd layers
      if (normY > activeY - bandHeight * 0.35) {
        float layerIndex = floor(activeY * layerCount);
        float subProgress = fract(activeY * layerCount);
        float normX = clamp((vWorldPos.x + 2.2) / 4.4, 0.0, 1.0);
        float sweepCoord = mod(layerIndex, 2.0) < 0.5 ? normX : (1.0 - normX);
        if (sweepCoord > subProgress) {
          discard;
        }
      }
    }

    // Architectural directional lighting (clean drafting studio illumination)
    vec3 lightDir1 = normalize(vec3(0.45, 0.82, 0.55));
    vec3 lightDir2 = normalize(vec3(-0.5, 0.25, -0.4));
    float diff1 = max(dot(vNormalWorld, lightDir1), 0.0);
    float diff2 = max(dot(vNormalWorld, lightDir2), 0.0);
    float shade = 0.76 + 0.20 * diff1 + 0.06 * diff2;

    // 3D printed FDM horizontal layer ridges (0.12mm striations along local axes)
    // Driven by uLayerStriation: 1.0 = raw 3D printed ridges, 0.05 = hand-sanded smooth
    float layerCoord = (vLocalPos.y + vLocalPos.x * 0.04) * 145.0;
    float ridgeWave = sin(layerCoord);
    float striation = ridgeWave * 0.075 * uLayerStriation;

    // Subtle 45-degree rectilinear nozzle infill hatch visible near active print front or raw state
    float hatch = sin((vWorldPos.x + vWorldPos.z) * 95.0) * sin((vWorldPos.x - vWorldPos.z) * 95.0);
    float frontDist = clamp(1.0 - abs(normY - activeY) * 18.0, 0.0, 1.0);
    float activeFrontLine = (uBuildProgress < 0.995 && uBuildProgress > 0.01) ? frontDist : 0.0;

    // Base monochrome paper/drafting tone vs selective Rubik's Cube face color
    vec3 surfaceColor = mix(uBaseMono, uTargetColor, clamp(uColorMix, 0.0, 1.0));
    vec3 litColor = surfaceColor * shade + vec3(striation);

    // Subtle raster hatch texture on raw printed surfaces
    litColor -= vec3(0.035 * uLayerStriation * step(0.25, hatch));

    // Dark ink nozzle deposition trace right at the active printing layer edge
    vec3 inkColor = vec3(0.07, 0.07, 0.07);
    litColor = mix(litColor, inkColor, activeFrontLine * 0.72);

    gl_FragColor = vec4(clamp(litColor, 0.0, 1.0), uOpacity);
  }
`;

export function createCubieBodyMaterial(): THREE.ShaderMaterial {
  const uniforms: PrintShaderUniforms = {
    uBuildProgress: { value: 1.0 },
    uLayerStriation: { value: 0.9 },
    uColorMix: { value: 0.0 },
    // In monochrome mode: warm drafting paper #F5F5F3; when colored cube assembled: crisp architectural charcoal-graphite bevel #222222
    uBaseMono: { value: new THREE.Color('#F4F4F2') },
    uTargetColor: { value: new THREE.Color('#1F1F1F') },
    uOpacity: { value: 1.0 },
    uTime: { value: 0.0 },
  };

  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: commonVertexShader,
    fragmentShader: cubieFragmentShader,
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
}

export function createStickerMaterial(rubikHex: string): THREE.ShaderMaterial {
  const uniforms: PrintShaderUniforms = {
    uBuildProgress: { value: 1.0 },
    uLayerStriation: { value: 1.0 },
    uColorMix: { value: 0.0 },
    // Pure monochrome paper white in Sections 1 & 2, selective Rubik's color in Sections 3-5
    uBaseMono: { value: new THREE.Color('#FAFAFA') },
    uTargetColor: { value: new THREE.Color(rubikHex) },
    uOpacity: { value: 1.0 },
    uTime: { value: 0.0 },
  };

  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: commonVertexShader,
    fragmentShader: cubieFragmentShader,
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
}

/**
 * Infinite-feeling overlapping architectural perspective grid plane shader
 * (zero harsh outer box borders, crisp 0.5px-1px drafting hairlines)
 */
export function createDraftingGridMaterial(
  lineHex = '#CFCFCF',
  majorHex = '#9E9E9E',
  fadeRadius = 11.5
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uLineColor: { value: new THREE.Color(lineHex) },
      uMajorColor: { value: new THREE.Color(majorHex) },
      uFadeRadius: { value: fadeRadius },
      uOpacity: { value: 0.85 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uLineColor;
      uniform vec3 uMajorColor;
      uniform float uFadeRadius;
      uniform float uOpacity;
      varying vec3 vPos;

      float gridLine(vec2 coord, float scale, float thickness) {
        vec2 gp = coord / scale;
        vec2 grid = abs(fract(gp - 0.5) - 0.5) / fwidth(gp);
        float line = min(grid.x, grid.y);
        return 1.0 - min(line / thickness, 1.0);
      }

      void main() {
        vec2 planeCoord = vPos.xy;
        float dist = length(planeCoord);
        float radialFade = 1.0 - smoothstep(uFadeRadius * 0.35, uFadeRadius, dist);
        if (radialFade <= 0.005) discard;

        float minor = gridLine(planeCoord, 0.55, 0.85);
        float major = gridLine(planeCoord, 2.20, 1.15);

        vec3 col = mix(uLineColor, uMajorColor, major);
        float alpha = max(minor * 0.48, major * 0.82) * radialFade * uOpacity;

        if (alpha <= 0.005) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * Soft physical contact shadow + ambient occlusion beneath the 3D stage object
 */
export function createContactShadowMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uIntensity: { value: 0.18 },
      uSharpness: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uIntensity;
      uniform float uSharpness;
      varying vec2 vUv;

      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        // Rounded square / isometric cube contact shadow footprint
        vec2 q = abs(p);
        float boxDist = max(q.x, q.y) * 0.65 + length(p) * 0.35;
        float core = 1.0 - smoothstep(0.15, mix(0.95, 0.62, uSharpness), boxDist);
        float alpha = pow(core, 1.65) * uIntensity;
        if (alpha <= 0.002) discard;
        gl_FragColor = vec4(vec3(0.07, 0.07, 0.07), alpha);
      }
    `,
  });
}
