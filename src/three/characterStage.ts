/**
 * Character stage — the three.js hero for a rigless GLB character.
 *
 * Owns: renderer, camera, HDR lighting ramp, cursor head look-at, hover-float,
 * glitch/scanline pass, a scroll-driven camera orbit, and a procedural
 * "repulsor" arm rig (shader-side shoulder rotation — the GLB has no bones).
 *
 * Drives page DOM through CSS custom properties on :root, so nothing here ever
 * causes a React re-render:
 *   --heroFade   0..1  landing text fade/push
 *   --aboutIn    0..1  about copy reveal
 *   --charExit   0..1  character leaves upward
 *   --charShift  0..1  character drifts right across the scroll
 *   --rimColor   hex   colour sampled from the character's own textures
 *   --fire       0..1  repulsor charge
 *
 * No React imports live in this directory (CLAUDE.md §2). The only entry point
 * is createCharacterStage(); everything it creates is destroyed by dispose().
 */
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  Box3,
  Clock,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  EquirectangularReflectionMapping,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PointLight,
  Scene,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
  type IUniform,
  type Material,
  type MeshStandardMaterial,
  type Object3D,
  type Texture,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Material.dispose() releases the program, never the textures hanging off it —
 * on a GLB this is most of the GPU memory. Walking the material's own slots is
 * the only way to reach them without hard-coding a list of map names.
 */
function disposeMaterial(mat: Material) {
  for (const value of Object.values(mat)) {
    if ((value as Texture | null)?.isTexture) (value as Texture).dispose();
  }
  mat.dispose();
}

/** Every property this module writes to :root, so cleanup can clear all of them. */
const DRIVEN_VARS = [
  "--heroFade",
  "--aboutIn",
  "--charExit",
  "--charShift",
  "--rimOn",
  "--rimColor",
  "--fire",
  "--glitch",
] as const;

export type CharacterStageOptions = {
  modelUrl: string;
  hdrUrl: string;
  /** Static framed pose: no orbit, no float, no glitch, no cursor tracking. */
  reducedMotion?: boolean;
  /** Page accent, used by the palm VFX (not the texture-sampled rim colour). */
  fxColor?: string;
  glitch?: boolean;
  fire?: boolean;
  float?: number;
  orbit?: number;
};

export function createCharacterStage(
  mount: HTMLElement,
  options: CharacterStageOptions,
): { dispose: () => void } {
  const {
    modelUrl,
    hdrUrl,
    reducedMotion = false,
    fxColor = "#c2a4ff",
    glitch: glitchOn = true,
    fire: fireOn = true,
    float: floatAmt = 1.1,
    orbit: orbitAmt = 1,
  } = options;

  let disposed = false;
  let raf = 0;
  const cleanups: Array<() => void> = [];

  const rootStyle = document.documentElement.style;

  boot().catch((err: unknown) => {
    console.error("[characterStage] failed", err);
    // The page must never depend on a model that will not arrive: hand the
    // sections back their static CSS defaults and leave the canvas empty.
    for (const name of DRIVEN_VARS) rootStyle.removeProperty(name);
  });

  async function boot() {
    const rect = mount.getBoundingClientRect();
    const size = {
      w: rect.width || window.innerWidth,
      h: rect.height || window.innerHeight,
    };
    const lowPower = window.innerWidth <= 900;

    const scene = new Scene();
    const renderer = new WebGLRenderer({
      alpha: true,
      antialias: window.devicePixelRatio < 2,
      powerPreference: "high-performance",
    });
    renderer.setSize(size.w, size.h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, lowPower ? 1.5 : 2));
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;

    const canvas = renderer.domElement;
    canvas.style.position = "relative";
    canvas.style.zIndex = "2";
    canvas.style.pointerEvents = "none";
    canvas.style.display = "block";
    mount.appendChild(canvas);

    cleanups.push(() => {
      renderer.dispose();
      canvas.remove();
    });

    // A lost context leaves a blank canvas behind — stop driving the page from
    // it, so the hero and About fall back to their static defaults.
    const onContextLost = (event: Event) => {
      event.preventDefault();
      cancelAnimationFrame(raf);
      for (const name of DRIVEN_VARS) rootStyle.removeProperty(name);
    };
    canvas.addEventListener("webglcontextlost", onContextLost);
    cleanups.push(() => canvas.removeEventListener("webglcontextlost", onContextLost));

    const camera = new PerspectiveCamera(22, size.w / size.h, 0.1, 100);

    const key = new DirectionalLight(0xc7a9ff, 0);
    key.position.set(-0.47, 0.9, 1.4);
    const rim = new PointLight(0xc2a4ff, 0, 26, 2);
    rim.position.set(-1.4, 1.5, -1.6);
    const fill = new DirectionalLight(0xffffff, 0);
    fill.position.set(1.6, 0.6, 0.9);
    scene.add(key, rim, fill);

    new RGBELoader().load(hdrUrl, (tex) => {
      if (disposed) {
        tex.dispose();
        return;
      }
      tex.mapping = EquirectangularReflectionMapping;
      scene.environment = tex;
      scene.environmentIntensity = 0;
      scene.environmentRotation.set(5.76, 85.85, 1);
      cleanups.push(() => tex.dispose());
    });

    // ---------- model ----------
    const gltf = await new GLTFLoader().loadAsync(modelUrl);
    if (disposed) return;
    const root = gltf.scene;

    const targetH = 1.75;
    const box = new Box3().setFromObject(root);
    const dim = box.getSize(new Vector3());
    root.scale.setScalar(targetH / (dim.y || 1));
    const box2 = new Box3().setFromObject(root);
    const c2 = box2.getCenter(new Vector3());
    root.position.x -= c2.x;
    root.position.z -= c2.z;
    root.position.y -= box2.min.y;
    // rigless A-pose: a 3/4 turn foreshortens the arms so the silhouette reads
    // as a portrait instead of a wide T, and keeps the hero copy clear
    root.rotation.y = -0.22;

    const group = new Group();
    group.add(root);
    scene.add(group);

    const meshes: Mesh[] = [];
    root.traverse((o: Object3D) => {
      if ((o as Mesh).isMesh) {
        const m = o as Mesh;
        m.frustumCulled = false;
        m.castShadow = m.receiveShadow = false;
        meshes.push(m);
      }
    });

    // ---------- head pivot: rotate the head around the neck, not its own origin
    const headNode =
      root.getObjectByName("new_head") ?? root.getObjectByName("head_1") ?? null;
    let headPivot: Group | null = null;
    if (headNode?.parent) {
      const hb = new Box3().setFromObject(headNode);
      const hc = hb.getCenter(new Vector3());
      const parent = headNode.parent;
      const neckLocal = parent.worldToLocal(new Vector3(hc.x, hb.min.y, hc.z));
      headPivot = new Group();
      headPivot.name = "headPivot";
      headPivot.position.copy(neckLocal);
      parent.add(headPivot);
      headPivot.add(headNode);
      headNode.position.sub(neckLocal);
    }

    const isUnderHead = (o: Object3D) => {
      let p: Object3D | null = o;
      while (p) {
        if (headNode && p === headNode) return true;
        p = p.parent;
      }
      return false;
    };
    const armMeshes = meshes.filter((m) => !isUnderHead(m));
    const armSet = new Set(armMeshes);

    // ---------- rim colour sampled from the character's own textures
    const sampled = sampleAccent(meshes);
    const accent = new Color(sampled ?? 0xc2a4ff);
    if (sampled) {
      rim.color.set(sampled);
      key.color.lerpColors(new Color(0xc7a9ff), accent, 0.35);
      rootStyle.setProperty("--rimColor", sampled);
    }

    // ---------- procedural shoulder rig, measured off the mesh itself ----------
    // All rig maths lives in ROOT-LOCAL space: there the model stands upright,
    // faces +z and spreads its arms along ±x, which is what the pose assumes.
    root.updateMatrixWorld(true);
    const rInv = new Matrix4().copy(root.matrixWorld).invert();
    const modelScale = root.scale.x || 1;
    const localH = dim.y || 1;
    const v = new Vector3();
    let maxX = 0;
    const meshToR = new Map<Mesh, Matrix4>();
    for (const m of armMeshes) {
      const toR = new Matrix4().multiplyMatrices(rInv, m.matrixWorld);
      meshToR.set(m, toR);
      const pos = m.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 5) {
        v.fromBufferAttribute(pos, i).applyMatrix4(toR);
        if (Math.abs(v.x) > maxX) maxX = Math.abs(v.x);
      }
    }
    let hy = 0;
    let hz = 0;
    let hn = 0;
    let minY = Infinity;
    for (const m of armMeshes) {
      const pos = m.geometry.attributes.position;
      const toR = meshToR.get(m);
      if (!toR) continue;
      for (let i = 0; i < pos.count; i += 5) {
        v.fromBufferAttribute(pos, i).applyMatrix4(toR);
        if (v.y < minY) minY = v.y;
        if (Math.abs(v.x) > maxX * 0.9) {
          hy += v.y;
          hz += v.z;
          hn++;
        }
      }
    }
    const footY = Number.isFinite(minY) ? minY : 0;
    const handY = hn ? hy / hn : footY + localH * 0.55;
    const handZ = hn ? hz / hn : 0;
    const shX = localH * 0.12;
    const shY = clamp(
      handY + (maxX - shX) * 0.85,
      footY + localH * 0.7,
      footY + localH * 0.9,
    );
    const armLen = Math.max(localH * 0.15, Math.hypot(maxX - shX, shY - handY));

    const rigSide = (sign: number) => {
      const shoulder = new Vector3(sign * shX, shY, handZ * 0.5);
      const hand = new Vector3(sign * maxX * 0.98, handY, handZ);
      const dir = hand.clone().sub(shoulder).normalize();
      // repulsor pose: forearm swings forward-outward, roughly shoulder height
      const target = new Vector3(sign * 0.72, 0.2, 0.7).normalize();
      const axis = new Vector3().crossVectors(dir, target).normalize();
      const angle = Math.acos(clamp(dir.dot(target), -1, 1)) * 0.88;
      return { shoulder, hand, dir, axis, angle };
    };
    const rigR = rigSide(1);
    const rigL = rigSide(-1);

    // ---------- material pass: scanline / glitch + the arm rig ----------
    const uniforms: Record<string, IUniform> = {
      uTime: { value: 0 },
      uGlitch: { value: 0 },
      uScan: { value: 1 },
      uFire: { value: 0 },
      uRecoil: { value: 0 },
    };
    const armUniforms: Record<string, IUniform> = {
      uShR: { value: rigR.shoulder },
      uDirR: { value: rigR.dir },
      uAxR: { value: rigR.axis },
      uAngR: { value: rigR.angle },
      uShL: { value: rigL.shoulder },
      uDirL: { value: rigL.dir },
      uAxL: { value: rigL.axis },
      uAngL: { value: rigL.angle },
      uArmLen: { value: armLen },
      uShX: { value: shX },
      uFootY: { value: footY },
    };

    const ROT_FN = `
      vec3 dcRot(vec3 p, vec3 axis, float a) {
        float c = cos(a), s = sin(a);
        return p * c + cross(axis, p) * s + axis * dot(axis, p) * (1.0 - c);
      }`;

    // Materials are cloned so the shader patch cannot leak into any other user
    // of the same source material — and so disposal here is unambiguous.
    const ownedMaterials: Material[] = [];
    const sourceMaterials: Material[] = [];

    for (const m of meshes) {
      const isArm = armSet.has(m);
      const source = Array.isArray(m.material) ? m.material : [m.material];
      sourceMaterials.push(...source);
      const mats = source.map((mat) => {
        const clone = mat.clone();
        (clone as MeshStandardMaterial).map = (mat as MeshStandardMaterial).map;
        return clone;
      });
      m.material = Array.isArray(m.material) ? mats : mats[0];
      ownedMaterials.push(...mats);

      const toR = meshToR.get(m);
      const fromR = toR ? new Matrix4().copy(toR).invert() : null;

      for (const mat of mats) {
        mat.onBeforeCompile = (shader) => {
          Object.assign(shader.uniforms, uniforms);
          shader.uniforms.uAccent = { value: accent };

          let vHead =
            "uniform float uGlitch;\nuniform float uTime;\nuniform float uFire;\nuniform float uRecoil;\n";
          let vBody = `
               float slice = floor(position.y * 22.0 + uTime * 0.5);
               float rnd = fract(sin(slice * 91.3) * 43758.5453);
               transformed.x += (rnd - 0.5) * uGlitch * 0.09;`;

          if (isArm && toR && fromR) {
            Object.assign(shader.uniforms, armUniforms);
            shader.uniforms.uToG = { value: toR };
            shader.uniforms.uFromG = { value: fromR };
            vHead +=
              "uniform vec3 uShR;uniform vec3 uDirR;uniform vec3 uAxR;uniform float uAngR;\n" +
              "uniform vec3 uShL;uniform vec3 uDirL;uniform vec3 uAxL;uniform float uAngL;\n" +
              "uniform float uArmLen;uniform float uShX;uniform float uFootY;uniform mat4 uToG;uniform mat4 uFromG;\n" +
              ROT_FN;
            vBody += `
               if (uFire > 0.002) {
                 vec3 pg = (uToG * vec4(transformed, 1.0)).xyz;
                 bool rightSide = pg.x >= 0.0;
                 vec3 sh  = rightSide ? uShR  : uShL;
                 vec3 dr  = rightSide ? uDirR : uDirL;
                 vec3 axs = rightSide ? uAxR  : uAxL;
                 float ang = rightSide ? uAngR : uAngL;
                 vec3 rel = pg - sh;
                 // Rigid-arm mask: everything lateral to the torso and away from the
                 // shoulder joint rotates by the SAME angle, so the arm swings like a
                 // bone instead of shearing (a per-vertex weight ramp smears the mesh).
                 float lat = smoothstep(0.95, 1.40, abs(pg.x) / uShX);
                 float dj = length(rel) / uArmLen;
                 float hN = (pg.y - uFootY) / max(0.0001, sh.y - uFootY);
                 float w = lat * smoothstep(0.12, 0.28, dj)
                         * smoothstep(0.58, 0.74, hN)
                         * (1.0 - smoothstep(1.04, 1.20, hN));
                 if (w > 0.002) {
                   vec3 rotated = sh + dcRot(rel, axs, ang * w * uFire);
                   rotated -= dr * (uRecoil * 0.06 * uArmLen * w);
                   transformed = (uFromG * vec4(rotated, 1.0)).xyz;
                 }
               }`;
          }

          shader.vertexShader = shader.vertexShader
            .replace("#include <common>", "#include <common>\n" + vHead)
            .replace("#include <begin_vertex>", "#include <begin_vertex>" + vBody);

          shader.fragmentShader = shader.fragmentShader
            .replace(
              "#include <common>",
              "#include <common>\nuniform float uTime;\nuniform float uGlitch;\nuniform float uScan;\nuniform float uFire;\nuniform vec3 uAccent;",
            )
            .replace(
              "#include <opaque_fragment>",
              `#include <opaque_fragment>
               float scan = sin(gl_FragCoord.y * 0.42 - uTime * 4.0) * 0.5 + 0.5;
               gl_FragColor.rgb += uAccent * uScan * (0.012 + 0.07 * uGlitch) * smoothstep(0.45, 1.0, scan);
               float bar = step(0.9, fract(gl_FragCoord.y * 0.0045 - uTime * 0.3));
               gl_FragColor.rgb += uAccent * bar * uGlitch * 0.28;`,
            );
        };
        mat.needsUpdate = true;
      }
    }
    cleanups.push(() => {
      // Clones share their textures with the originals, so both lists have to be
      // walked; Texture.dispose() is safe to hit twice.
      for (const mat of [...ownedMaterials, ...sourceMaterials]) disposeMaterial(mat);
      for (const m of meshes) m.geometry.dispose();
    });

    // ---------- repulsor VFX: palm core, light, beam ----------
    // deliberately NOT the sampled texture colour (that reads as muddy skin/fabric) —
    // the energy fx use the page accent, the sampled colour drives the CSS rim blob
    const fx = new Color(fxColor);
    const palmParts: Array<{ dispose: () => void }> = [];
    const mkPalm = () => {
      const g = new Group();
      const coreGeo = new SphereGeometry(0.05, 24, 18);
      const coreMat = new MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        blending: AdditiveBlending,
        depthWrite: false,
      });
      const core = new Mesh(coreGeo, coreMat);

      const haloGeo = new SphereGeometry(0.1, 20, 14);
      const haloMat = new MeshBasicMaterial({
        color: fx,
        transparent: true,
        opacity: 0,
        blending: AdditiveBlending,
        depthWrite: false,
      });
      const halo = new Mesh(haloGeo, haloMat);

      const beamGeo = new CylinderGeometry(0.012, 0.055, 0.5, 18, 1, true);
      const beamMat = new MeshBasicMaterial({
        color: fx,
        transparent: true,
        opacity: 0,
        blending: AdditiveBlending,
        depthWrite: false,
        side: DoubleSide,
      });
      const beam = new Mesh(beamGeo, beamMat);

      const light = new PointLight(fx.getHex(), 0, 2.4, 2);
      g.add(core, halo, beam, light);
      // palms live in root-local space (same space as the rig maths); undo the
      // model's fit scale so the VFX keep real-world size
      g.scale.setScalar(1 / modelScale);
      root.add(g);

      palmParts.push({
        dispose: () => {
          coreGeo.dispose();
          haloGeo.dispose();
          beamGeo.dispose();
          coreMat.dispose();
          haloMat.dispose();
          beamMat.dispose();
        },
      });
      return { g, core, halo, beam, light };
    };
    const palmR = mkPalm();
    const palmL = mkPalm();
    cleanups.push(() => palmParts.forEach((p) => p.dispose()));

    // ---------- camera framing: bust crop on the hero, full body by the About act
    const fitFor = (h: number) => h / 2 / Math.tan((camera.fov * Math.PI) / 360);
    const frame = {
      near: { dist: fitFor(targetH * 0.82), lookY: targetH * 0.8, camY: targetH * 0.84 },
      far: { dist: fitFor(targetH * 1.56), lookY: targetH * 0.52, camY: targetH * 0.56 },
    };
    camera.position.set(0, frame.near.camY, frame.near.dist);
    camera.lookAt(0, frame.near.lookY, 0);
    camera.updateProjectionMatrix();

    // ---------- input ----------
    const mouse = { x: 0, y: 0 };
    const onMouse = (e: MouseEvent) => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      mouse.x = (t.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(t.clientY / window.innerHeight) * 2 + 1;
    };
    if (!reducedMotion) {
      window.addEventListener("mousemove", onMouse, { passive: true });
      window.addEventListener("touchmove", onTouch, { passive: true });
      cleanups.push(() => {
        window.removeEventListener("mousemove", onMouse);
        window.removeEventListener("touchmove", onTouch);
      });
    }

    // One hoisted reference, so add/remove pair up (CLAUDE.md §6.4).
    const onResize = () => {
      const r = mount.getBoundingClientRect();
      if (!r.width || !r.height) return;
      renderer.setSize(r.width, r.height);
      camera.aspect = r.width / r.height;
      camera.updateProjectionMatrix();
    };
    window.addEventListener("resize", onResize);
    cleanups.push(() => window.removeEventListener("resize", onResize));

    await renderer.compileAsync(root, camera, scene);
    if (disposed) return;

    const ramp = { t: 0 };
    const targets = { env: 0.7, key: 1.1, fill: 0.32, rim: 1.5 };
    let nextGlitch = performance.now() + 2600;
    let burst: { start: number; len: number } | null = null;
    let fireV = 0;
    const clock = new Clock();
    let scrollP = 0;
    const tmp = new Vector3();
    const upAxis = new Vector3(0, 1, 0);

    type Palm = ReturnType<typeof mkPalm>;
    type Rig = ReturnType<typeof rigSide>;

    const placePalm = (palmObj: Palm, rig: Rig, fire: number, pulse: number) => {
      const relHand = tmp
        .copy(rig.hand)
        .sub(rig.shoulder)
        .applyAxisAngle(rig.axis, rig.angle * fire);
      const handPos = relHand.clone().add(rig.shoulder);
      const fireDir = relHand.clone().normalize();
      palmObj.g.position.copy(handPos);
      const glow = fire * (0.35 + 0.65 * pulse);
      palmObj.core.material.opacity = clamp(glow * 1.1, 0, 1);
      palmObj.halo.material.opacity = clamp(glow * 0.28, 0, 1);
      palmObj.light.intensity = glow * 2.2;
      palmObj.core.scale.setScalar(0.8 + pulse * 0.45);
      palmObj.halo.scale.setScalar(0.9 + pulse * 0.6);
      palmObj.beam.material.opacity = clamp((pulse - 0.4) * 0.75 * fire, 0, 0.5);
      palmObj.beam.scale.set(1, 0.6 + pulse * 0.8, 1);
      palmObj.beam.quaternion.setFromUnitVectors(upAxis, fireDir);
      palmObj.beam.position.copy(fireDir).multiplyScalar(0.26 + pulse * 0.14);
      palmObj.core.visible = palmObj.core.material.opacity > 0.004;
      palmObj.halo.visible = palmObj.halo.material.opacity > 0.004;
      palmObj.beam.visible = palmObj.beam.material.opacity > 0.004;
    };

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const now = performance.now();

      if (ramp.t < 1) {
        ramp.t = clamp(ramp.t + dt / (reducedMotion ? 0.001 : 2.2), 0, 1);
        const e = 1 - (1 - ramp.t) ** 3;
        scene.environmentIntensity = targets.env * e;
        key.intensity = targets.key * e;
        fill.intensity = targets.fill * e;
        rim.intensity = targets.rim * e;
        rootStyle.setProperty("--rimOn", e.toFixed(3));
      }

      // Reduced motion: a lit, framed still. No scrub, no orbit, no glitch —
      // the sections keep their static CSS defaults and never move.
      if (reducedMotion) {
        uniforms.uTime.value = 0;
        uniforms.uGlitch.value = 0;
        renderer.render(scene, camera);
        return;
      }

      const vh = window.innerHeight || 1;
      const raw = clamp(window.scrollY / (vh * 1.85), 0, 1);
      scrollP = lerp(scrollP, raw, 0.09);
      const p = scrollP;
      rootStyle.setProperty("--heroFade", clamp(p / 0.34, 0, 1).toFixed(4));
      rootStyle.setProperty("--aboutIn", clamp((p - 0.22) / 0.3, 0, 1).toFixed(4));
      rootStyle.setProperty("--charExit", clamp((p - 0.78) / 0.22, 0, 1).toFixed(4));
      // slow, steady drift to the right across the whole scroll
      rootStyle.setProperty("--charShift", p.toFixed(4));

      const az = p * 1.05 * orbitAmt;
      // pull back from the bust crop to the full figure as the About act arrives
      const k = clamp(p / 0.45, 0, 1);
      const ease = k * k * (3 - 2 * k);
      const d = lerp(frame.near.dist, frame.far.dist, ease);
      const camY = lerp(frame.near.camY, frame.far.camY, ease);
      const lookY = lerp(frame.near.lookY, frame.far.lookY, ease);
      camera.position.set(Math.sin(az) * d, camY, Math.cos(az) * d);
      camera.lookAt(0, lookY, 0);

      group.position.y = Math.sin(t * 0.85) * 0.028 * floatAmt + 0.012 * floatAmt;
      group.rotation.z = Math.sin(t * 0.47) * 0.008 * floatAmt;
      group.rotation.x = Math.sin(t * 0.31) * 0.006 * floatAmt;

      if (headPivot) {
        const max = Math.PI / 6;
        if (window.scrollY < 200) {
          headPivot.rotation.y = lerp(headPivot.rotation.y, mouse.x * max, 0.18);
          headPivot.rotation.x = lerp(
            headPivot.rotation.x,
            clamp(-mouse.y * 0.42, -0.3, 0.34),
            0.1,
          );
        } else {
          headPivot.rotation.y = lerp(
            headPivot.rotation.y,
            -0.18 + Math.sin(t * 0.4) * 0.05,
            0.03,
          );
          headPivot.rotation.x = lerp(headPivot.rotation.x, 0.04, 0.03);
        }
      }

      // ---- repulsor: arms come up as the page scrolls, then fire in bursts
      // capped short of the full pose: past ~0.7 the shoulder skin stretches visibly
      // (no bones to skin against), and this reads as the cleanest aiming pose
      const fireTarget = fireOn ? clamp((p - 0.03) / 0.24, 0, 1) * 0.7 : 0;
      fireV = lerp(fireV, fireTarget, 0.055);
      // idle: a little arm sway even at rest, so the hands are never dead still
      const idle = fireOn ? 0.045 + Math.sin(t * 0.9) * 0.025 : 0;
      uniforms.uFire.value = fireV + (1 - fireV) * idle;
      const pulse = fireV > 0.12 ? Math.max(0, Math.sin(t * 3.1)) ** 8 : 0;
      uniforms.uRecoil.value = pulse * fireV;
      placePalm(palmR, rigR, fireV, pulse);
      placePalm(palmL, rigL, fireV, pulse * 0.75);
      rootStyle.setProperty("--fire", fireV.toFixed(3));

      if (glitchOn) {
        if (!burst && now > nextGlitch) burst = { start: now, len: 260 + Math.random() * 200 };
        if (burst) {
          const g = (now - burst.start) / burst.len;
          if (g >= 1) {
            burst = null;
            uniforms.uGlitch.value = 0;
            nextGlitch = now + 2800 + Math.random() * 5200;
          } else {
            const stutter = Math.sin(g * Math.PI * 7) * 0.5 + 0.5;
            uniforms.uGlitch.value = Math.sin(g * Math.PI) * (0.45 + 0.55 * stutter);
          }
        }
      } else {
        uniforms.uGlitch.value = 0;
      }
      uniforms.uGlitch.value = Math.max(
        uniforms.uGlitch.value as number,
        pulse * fireV * 0.5,
      );
      rootStyle.setProperty("--glitch", (uniforms.uGlitch.value as number).toFixed(3));
      uniforms.uTime.value = t;

      renderer.render(scene, camera);
    };
    tick();
  }

  /** Average of the most saturated pixels in the character's base colour maps. */
  function sampleAccent(meshes: Mesh[]): string | null {
    try {
      const cvs = document.createElement("canvas");
      cvs.width = cvs.height = 24;
      const ctx = cvs.getContext("2d", { willReadFrequently: true });
      if (!ctx) return null;
      const picks: Array<{ r: number; g: number; b: number; sat: number; lum: number }> = [];

      for (const m of meshes) {
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) {
          const img = (mat as MeshStandardMaterial).map?.image as
            | CanvasImageSource
            | undefined;
          if (!img) continue;
          const w = (img as HTMLImageElement).width ?? 0;
          const h = (img as HTMLImageElement).height ?? 0;
          if (!w || !h) continue;
          ctx.clearRect(0, 0, 24, 24);
          ctx.drawImage(img, 0, 0, 24, 24);
          const d = ctx.getImageData(0, 0, 24, 24).data;
          for (let i = 0; i < d.length; i += 4) {
            const r = d[i];
            const g = d[i + 1];
            const b = d[i + 2];
            const mx = Math.max(r, g, b);
            const mn = Math.min(r, g, b);
            if (mx < 40) continue;
            picks.push({ r, g, b, sat: (mx - mn) / mx, lum: mx });
          }
        }
      }
      if (!picks.length) return null;

      picks.sort((a, b) => b.sat * b.lum - a.sat * a.lum);
      const top = picks.slice(0, Math.max(8, Math.floor(picks.length * 0.06)));
      let r = 0;
      let g = 0;
      let b = 0;
      for (const p of top) {
        r += p.r;
        g += p.g;
        b += p.b;
      }
      r /= top.length;
      g /= top.length;
      b /= top.length;
      const boost = 235 / (Math.max(r, g, b) || 1);
      return (
        "#" +
        [r, g, b]
          .map((c) => Math.round(clamp(c * boost, 0, 255)).toString(16).padStart(2, "0"))
          .join("")
      );
    } catch {
      return null;
    }
  }

  return {
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(raf);
      for (const fn of cleanups.reverse()) fn();
      cleanups.length = 0;
      for (const name of DRIVEN_VARS) rootStyle.removeProperty(name);
    },
  };
}
