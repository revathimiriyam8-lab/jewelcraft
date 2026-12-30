import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ArrowCounterClockwise, CaretDown, CaretUp } from '@phosphor-icons/react';
import type {
  DesignRecord,
  GemstoneCut,
  GemstoneSpec,
  MetalMaterial,
  SurfaceFinish,
} from '../types/jewelry';
import { adjustHex } from '../lib/geometry';

export interface Jewelry3DViewerHandle {
  capturePngDataUrl: () => string | null;
}

interface Jewelry3DViewerProps {
  design: DesignRecord;
  materials: MetalMaterial[];
  finishes: SurfaceFinish[];
  gemstones: GemstoneSpec[];
  backdrop?: 'ivory' | 'espresso';
  heightClass?: string;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createProceduralBumpTexture(
  pattern: SurfaceFinish['bumpPattern'],
  maxAniso: number
): THREE.CanvasTexture | null {
  if (pattern === 'smooth') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  if (pattern === 'brushed') {
    for (let i = 0; i < 650; i++) {
      const y = (i / 650) * size;
      const v = 108 + Math.sin(i * 1.7) * 26 + ((i * 37) % 18) - 9;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, size, 1);
    }
  } else if (pattern === 'hammered') {
    for (let i = 0; i < 120; i++) {
      const x = ((i * 73) % size);
      const y = ((i * 139) % size);
      const r = 12 + (i % 14);
      const grad = ctx.createRadialGradient(x, y, 1, x, y, r);
      grad.addColorStop(0, '#585858');
      grad.addColorStop(0.75, '#9d9d9d');
      grad.addColorStop(1, 'rgba(128,128,128,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'matte' || pattern === 'oxidized') {
    const img = ctx.getImageData(0, 0, size, size);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = 105 + (((i * 2654435761) >>> 24) % 48);
      img.data[i] = n;
      img.data[i + 1] = n;
      img.data[i + 2] = n;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  } else if (pattern === 'engraved') {
    ctx.strokeStyle = '#5a5a5a';
    ctx.lineWidth = 1;
    for (let i = -size; i < size * 2; i += 6) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i - size, size);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAniso;
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(30, 24, 20, 0.34)');
    g.addColorStop(0.5, 'rgba(30, 24, 20, 0.14)');
    g.addColorStop(1, 'rgba(30, 24, 20, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStoneShape(cut: GemstoneCut, rx: number, ry: number): THREE.Shape {
  const s = new THREE.Shape();
  if (cut === 'emerald') {
    const cx = rx * 0.65;
    const cy = ry * 0.65;
    s.moveTo(-cx, -ry);
    s.lineTo(cx, -ry);
    s.lineTo(rx, -cy);
    s.lineTo(rx, cy);
    s.lineTo(cx, ry);
    s.lineTo(-cx, ry);
    s.lineTo(-rx, cy);
    s.lineTo(-rx, -cy);
    s.closePath();
  } else if (cut === 'princess') {
    const c = Math.min(rx, ry) * 0.12;
    s.moveTo(-rx + c, -ry);
    s.lineTo(rx - c, -ry);
    s.lineTo(rx, -ry + c);
    s.lineTo(rx, ry - c);
    s.lineTo(rx - c, ry);
    s.lineTo(-rx + c, ry);
    s.lineTo(-rx, ry - c);
    s.lineTo(-rx, -ry + c);
    s.closePath();
  } else if (cut === 'pear') {
    s.moveTo(0, ry);
    s.bezierCurveTo(rx * 0.45, ry * 0.2, rx, -ry * 0.15, rx, -ry * 0.45);
    s.bezierCurveTo(rx, -ry * 0.9, rx * 0.52, -ry, 0, -ry);
    s.bezierCurveTo(-rx * 0.52, -ry, -rx, -ry * 0.9, -rx, -ry * 0.45);
    s.bezierCurveTo(-rx, -ry * 0.15, -rx * 0.45, ry * 0.2, 0, ry);
  } else if (cut === 'marquise') {
    s.moveTo(0, ry);
    s.quadraticCurveTo(rx * 1.15, 0, 0, -ry);
    s.quadraticCurveTo(-rx * 1.15, 0, 0, ry);
  } else {
    s.absellipse(0, 0, rx, ry, 0, Math.PI * 2, false, 0);
  }
  return s;
}

function buildFacetedStoneMesh(
  cut: GemstoneCut,
  sizeUnits: number,
  stoneMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const isElongated = cut === 'oval' || cut === 'pear' || cut === 'marquise' || cut === 'emerald';
  const rx = sizeUnits * (isElongated ? 0.42 : 0.48);
  const ry = sizeUnits * (isElongated ? 0.58 : 0.48);

  const shape = createStoneShape(cut, rx, ry);
  const crownGeo = new THREE.ExtrudeGeometry(shape, {
    depth: sizeUnits * 0.16,
    bevelEnabled: true,
    bevelThickness: sizeUnits * 0.14,
    bevelSize: sizeUnits * 0.11,
    bevelSegments: 2,
    curveSegments: 24,
  });
  crownGeo.center();
  const crown = new THREE.Mesh(crownGeo, stoneMat);
  crown.position.y = sizeUnits * 0.1;
  crown.rotation.x = Math.PI / 2;
  crown.castShadow = true;
  g.add(crown);

  // Pavilion cone underneath
  const pavGeo = new THREE.ConeGeometry(rx * 0.92, sizeUnits * 0.46, cut === 'emerald' || cut === 'princess' ? 8 : 16);
  const pav = new THREE.Mesh(pavGeo, stoneMat);
  pav.rotation.x = Math.PI;
  pav.position.y = -sizeUnits * 0.16;
  pav.scale.set(1, 1, ry / rx);
  g.add(pav);

  return g;
}

function disposeGroup(group: THREE.Group): void {
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material?.dispose();
      }
    }
  });
}

const CAMERA_PRESETS = {
  hero: { pos: new THREE.Vector3(3.1, 2.35, 3.8), target: new THREE.Vector3(0, 0.72, 0) },
  front: { pos: new THREE.Vector3(0, 1.1, 4.6), target: new THREE.Vector3(0, 0.78, 0) },
  top: { pos: new THREE.Vector3(0.01, 4.8, 0.25), target: new THREE.Vector3(0, 0.7, 0) },
  side: { pos: new THREE.Vector3(4.5, 1.0, 0.01), target: new THREE.Vector3(0, 0.78, 0) },
} as const;

export const Jewelry3DViewer = React.forwardRef<Jewelry3DViewerHandle, Jewelry3DViewerProps>(
  ({ design, materials, finishes, gemstones, backdrop = 'ivory', heightClass = 'h-[480px]' }, ref) => {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [dockOpen, setDockOpen] = useState(true);
    const [stageMode, setStageMode] = useState<'ivory' | 'espresso'>(backdrop);
    const [contextLost, setContextLost] = useState(false);

    const engineRef = useRef<{
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      renderer: THREE.WebGLRenderer;
      controls: OrbitControls;
      subjectGroup: THREE.Group;
      isSoftwareGl: boolean;
      maxAniso: number;
      currentBump: THREE.CanvasTexture | null;
      requestRender: () => void;
      targetCamPos: THREE.Vector3 | null;
      targetLookAt: THREE.Vector3 | null;
    } | null>(null);

    useImperativeHandle(ref, () => ({
      capturePngDataUrl: () => {
        const eng = engineRef.current;
        if (!eng) return null;
        eng.renderer.render(eng.scene, eng.camera);
        return eng.renderer.domElement.toDataURL('image/png');
      },
    }));

    // Mount WebGL scene once
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareWebGL();
      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.setSize(container.clientWidth || 640, container.clientHeight || 480);

      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const onLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const onRestored = () => {
        setContextLost(false);
        engineRef.current?.requestRender();
      };
      renderer.domElement.addEventListener('webglcontextlost', onLost);
      renderer.domElement.addEventListener('webglcontextrestored', onRestored);

      const scene = new THREE.Scene();
      const bgHex = stageMode === 'espresso' ? 0x1d1815 : 0xefe9dc;
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.Fog(bgHex, 8, 20);

      // Mandatory procedural studio environment map (RoomEnvironment)
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmrem.dispose();

      // Balanced 3-point warm/cool lighting rig
      const hemi = new THREE.HemisphereLight(0xf6f3ef, 0x6b5c4f, 0.72);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.2);
      keyLight.position.set(4.5, 6.2, 4.2);
      if (!isSoftwareGl) {
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.left = -3.5;
        keyLight.shadow.camera.right = 3.5;
        keyLight.shadow.camera.top = 3.5;
        keyLight.shadow.camera.bottom = -3.5;
        keyLight.shadow.bias = -0.0005;
        keyLight.shadow.normalBias = 0.02;
      }
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xdce6f2, 1.05);
      rimLight.position.set(-4.2, 3.6, -4.5);
      scene.add(rimLight);

      // Subtle grounded studio plinth shadow plane
      const shadowTex = createContactShadowTexture();
      const shadowGeo = new THREE.PlaneGeometry(4.2, 4.2);
      const shadowMat = new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.65,
      });
      const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = 0.01;
      scene.add(shadowPlane);

      const camera = new THREE.PerspectiveCamera(
        34,
        (container.clientWidth || 640) / (container.clientHeight || 480),
        0.1,
        50
      );
      camera.position.copy(CAMERA_PRESETS.hero.pos);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.target.copy(CAMERA_PRESETS.hero.target);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.08;
      controls.minDistance = 1.9;
      controls.maxDistance = 8.5;
      controls.maxPolarAngle = Math.PI * 0.49;
      controls.update();

      const subjectGroup = new THREE.Group();
      scene.add(subjectGroup);

      let frameId = 0;
      let renderBusy = false;
      let renderDirty = false;
      let disposed = false;

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (st === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      };

      const requestRender = () => {
        if (disposed) return;
        if (renderBusy) {
          renderDirty = true;
          return;
        }
        renderBusy = true;
        frameId = requestAnimationFrame(() => {
          if (disposed) return;
          renderDirty = false;
          const eng = engineRef.current;
          let stillAnimating = false;
          if (eng && eng.targetCamPos && eng.targetLookAt) {
            camera.position.lerp(eng.targetCamPos, isSoftwareGl ? 1 : 0.16);
            controls.target.lerp(eng.targetLookAt, isSoftwareGl ? 1 : 0.16);
            if (camera.position.distanceTo(eng.targetCamPos) < 0.02) {
              camera.position.copy(eng.targetCamPos);
              controls.target.copy(eng.targetLookAt);
              eng.targetCamPos = null;
              eng.targetLookAt = null;
            } else {
              stillAnimating = true;
            }
          }
          controls.update();
          renderer.render(scene, camera);
          const done = () => {
            renderBusy = false;
            if (renderDirty || stillAnimating) requestRender();
          };
          if (isSoftwareGl) afterDraw(done);
          else done();
        });
      };

      controls.addEventListener('start', () => {
        if (engineRef.current) {
          engineRef.current.targetCamPos = null;
          engineRef.current.targetLookAt = null;
        }
      });
      controls.addEventListener('change', requestRender);

      engineRef.current = {
        scene,
        camera,
        renderer,
        controls,
        subjectGroup,
        isSoftwareGl,
        maxAniso: renderer.capabilities.getMaxAnisotropy(),
        currentBump: null,
        requestRender,
        targetCamPos: null,
        targetLookAt: null,
      };

      const onResize = () => {
        if (!container || disposed) return;
        const w = container.clientWidth || 640;
        const h = container.clientHeight || 480;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      };
      const ro = new ResizeObserver(onResize);
      ro.observe(container);

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        ro.disconnect();
        renderer.domElement.removeEventListener('webglcontextlost', onLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
        controls.dispose();
        disposeGroup(subjectGroup);
        shadowGeo.dispose();
        shadowMat.dispose();
        shadowTex.dispose();
        envTex.dispose();
        engineRef.current?.currentBump?.dispose();
        renderer.dispose();
        engineRef.current = null;
      };
    }, []);

    // Update studio backdrop color dynamically
    useEffect(() => {
      const eng = engineRef.current;
      if (!eng) return;
      const bgHex = stageMode === 'espresso' ? 0x1d1815 : 0xefe9dc;
      eng.scene.background = new THREE.Color(bgHex);
      if (eng.scene.fog instanceof THREE.Fog) {
        eng.scene.fog.color.setHex(bgHex);
      }
      eng.requestRender();
    }, [stageMode]);

    // Rebuild procedural jewelry geometry whenever design properties change
    useEffect(() => {
      const eng = engineRef.current;
      if (!eng) return;

      disposeGroup(eng.subjectGroup);
      eng.subjectGroup.clear();
      if (eng.currentBump) {
        eng.currentBump.dispose();
        eng.currentBump = null;
      }

      const metal = materials.find((m) => m.id === design.metalId) || materials[0];
      const finish = finishes.find((f) => f.id === design.finishId) || finishes[0];
      const getStone = (id?: string) => gemstones.find((g) => g.id === id) || gemstones[0];

      const bump = createProceduralBumpTexture(finish.bumpPattern, eng.maxAniso);
      eng.currentBump = bump;

      const metalColor = adjustHex(metal.hex, design.metalTintShift || 0);
      const effectiveRoughness = Math.max(
        0.08,
        Math.min(0.85, metal.roughness + finish.roughnessDelta + (1 - design.glossOverride) * 0.28)
      );

      const metalMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(metalColor),
        metalness: metal.metalness,
        roughness: effectiveRoughness,
        anisotropy: finish.anisotropy,
        bumpMap: bump || undefined,
        bumpScale: finish.bumpPattern === 'hammered' ? 0.024 : 0.008,
        envMapIntensity: 1.1 * (design.highlightIntensity || 1),
      });

      const makeStoneMat = (spec: GemstoneSpec) =>
        new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(spec.colorHex),
          metalness: spec.id === 'gem-pearl' ? 0.08 : 0.05,
          roughness: spec.id === 'gem-pearl' ? 0.24 : 0.06,
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
          ior: Math.min(2.33, spec.ior),
          transmission: spec.id === 'gem-pearl' || eng.isSoftwareGl ? 0 : 0.78,
          thickness: 0.9,
          attenuationColor: new THREE.Color(spec.deepHex),
          transparent: true,
          opacity: spec.id === 'gem-pearl' ? 1 : eng.isSoftwareGl ? 0.88 : 0.96,
          envMapIntensity: 1.25,
        });

      const model = new THREE.Group();

      if (design.category === 'ring') {
        const r = design.params.ring;
        const radius = 0.88 + (r.ringSizeUs - 6.5) * 0.032;
        const tube = Math.max(0.085, r.bandWidthMm * 0.038);

        // Shank band (flattened court/flat proportions)
        const bandGeo = new THREE.TorusGeometry(radius, tube, 28, 84);
        const band = new THREE.Mesh(bandGeo, metalMat);
        band.scale.set(1, 1, Math.max(0.55, r.bandThicknessMm / Math.max(1.2, r.bandWidthMm) * 1.45));
        band.castShadow = true;
        band.receiveShadow = true;
        model.add(band);

        // Optional shoulder accent stones
        if (r.accentStones && r.accentCount > 0) {
          const meleeMat = makeStoneMat(getStone('gem-diamond'));
          const perSide = Math.min(5, Math.ceil(r.accentCount / 2));
          for (let i = 1; i <= perSide; i++) {
            const ang = Math.PI / 2 + 0.36 + i * 0.14;
            for (const dir of [1, -1]) {
              const a = dir === 1 ? ang : Math.PI - ang;
              const m = new THREE.Mesh(new THREE.OctahedronGeometry(tube * 0.42, 1), meleeMat);
              m.position.set(Math.cos(a) * (radius + tube * 0.8), Math.sin(a) * (radius + tube * 0.8), 0);
              model.add(m);
            }
          }
        }

        // Gallery head + setting
        const headY = radius + tube * 1.15;
        const stoneSpec = getStone(r.stoneId);
        const stoneSize = Math.max(0.38, r.stoneSizeMm * 0.078);

        if (r.settingType === 'bezel') {
          const bezel = new THREE.Mesh(
            new THREE.CylinderGeometry(stoneSize * 0.56, stoneSize * 0.48, stoneSize * 0.34, 32),
            metalMat
          );
          bezel.position.set(0, headY, 0);
          model.add(bezel);
        } else {
          const basket = new THREE.Mesh(
            new THREE.TorusGeometry(stoneSize * 0.38, 0.032, 12, 32),
            metalMat
          );
          basket.rotation.x = Math.PI / 2;
          basket.position.set(0, headY - stoneSize * 0.08, 0);
          model.add(basket);

          const pCount = r.prongCount || 4;
          for (let i = 0; i < pCount; i++) {
            const a = (i / pCount) * Math.PI * 2 + Math.PI / pCount;
            const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.034, stoneSize * 0.58, 10), metalMat);
            prong.position.set(
              Math.cos(a) * stoneSize * 0.44,
              headY + stoneSize * 0.08,
              Math.sin(a) * stoneSize * 0.44
            );
            prong.rotation.z = -Math.cos(a) * 0.14;
            prong.rotation.x = Math.sin(a) * 0.14;
            model.add(prong);
          }
        }

        if (r.settingType === 'halo') {
          const haloMat = makeStoneMat(getStone('gem-diamond'));
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            const hStone = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 1), haloMat);
            hStone.position.set(Math.cos(a) * stoneSize * 0.68, headY + stoneSize * 0.1, Math.sin(a) * stoneSize * 0.68);
            model.add(hStone);
          }
        }

        const mainStone = buildFacetedStoneMesh(r.stoneCut, stoneSize, makeStoneMat(stoneSpec));
        mainStone.position.set(0, headY + stoneSize * 0.16, 0);
        model.add(mainStone);

        // Ground bottom-center flush above studio shadow plane
        model.position.y = radius + tube + 0.06;
        model.rotation.y = 0.25;
      } else if (design.category === 'necklace') {
        const n = design.params.necklace;
        const chainCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-1.35, 1.85, -0.15),
          new THREE.Vector3(-0.95, 0.85, 0.1),
          new THREE.Vector3(0, 0.52, 0.22),
          new THREE.Vector3(0.95, 0.85, 0.1),
          new THREE.Vector3(1.35, 1.85, -0.15),
        ]);
        const chainGeo = new THREE.TubeGeometry(chainCurve, 64, Math.max(0.025, n.chainThicknessMm * 0.02), 14, false);
        const chain = new THREE.Mesh(chainGeo, metalMat);
        chain.castShadow = true;
        model.add(chain);

        const bail = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.028, 12, 24), metalMat);
        bail.position.set(0, 0.5, 0.23);
        model.add(bail);

        const frame = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.06, 16, 48), metalMat);
        frame.position.set(0, 0.08, 0.26);
        frame.scale.set(1, 1, 0.7);
        model.add(frame);

        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 40), metalMat);
        disc.rotation.x = Math.PI / 2;
        disc.position.set(0, 0.08, 0.24);
        model.add(disc);

        const pStone = buildFacetedStoneMesh(
          n.pendantCut,
          Math.max(0.36, n.pendantSizeMm * 0.055),
          makeStoneMat(getStone(n.pendantStoneId))
        );
        pStone.position.set(0, 0.08, 0.34);
        pStone.rotation.x = Math.PI / 2;
        model.add(pStone);

        model.position.y = 0.45;
      } else if (design.category === 'earring') {
        const e = design.params.earring;
        const stoneMat = makeStoneMat(getStone(e.stoneId));
        const offsets = e.mirrorPair ? [-0.72, 0.72] : [0];
        offsets.forEach((ox) => {
          const single = new THREE.Group();
          const stud = new THREE.Mesh(new THREE.SphereGeometry(0.14, 24, 16), metalMat);
          stud.position.set(0, 1.35, 0);
          single.add(stud);

          if (e.style === 'hoop' || e.style === 'huggie') {
            const hoopR = Math.min(0.62, e.hoopDiameterMm * 0.032);
            const hoop = new THREE.Mesh(new THREE.TorusGeometry(hoopR, Math.max(0.04, e.wireThicknessMm * 0.035), 16, 48), metalMat);
            hoop.position.set(0, 0.75, 0);
            single.add(hoop);
          } else {
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.55, 10), metalMat);
            stem.position.set(0, 1.0, 0);
            single.add(stem);

            const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 12, 32), metalMat);
            bezel.position.set(0, 0.55, 0);
            single.add(bezel);

            const dropStone = buildFacetedStoneMesh(e.stoneCut, Math.max(0.45, e.stoneSizeMm * 0.075), stoneMat);
            dropStone.position.set(0, 0.55, 0.05);
            dropStone.rotation.x = Math.PI / 2;
            single.add(dropStone);
          }
          single.position.x = ox;
          model.add(single);
        });
        model.position.y = 0.05;
      } else {
        // Bracelet or Custom composition
        const b = design.params.bracelet;
        const radius = 1.08;
        const isCuff = design.category === 'bracelet' && b.style === 'cuff';
        const bandGeo = new THREE.TorusGeometry(
          radius,
          Math.max(0.08, b.widthMm * 0.018),
          20,
          72,
          isCuff ? Math.PI * 1.65 : Math.PI * 2
        );
        const band = new THREE.Mesh(bandGeo, metalMat);
        band.rotation.x = Math.PI / 2;
        if (isCuff) band.rotation.z = -Math.PI * 0.32;
        band.castShadow = true;
        model.add(band);

        const stoneMat = makeStoneMat(getStone(b.stoneId));
        const stoneCount = isCuff ? 2 : 12;
        for (let i = 0; i < stoneCount; i++) {
          const ang = isCuff ? (i === 0 ? -Math.PI * 0.32 : Math.PI * 1.33) : (i / stoneCount) * Math.PI * 2;
          const gem = new THREE.Mesh(
            new THREE.SphereGeometry(isCuff ? 0.19 : 0.11, 20, 16),
            stoneMat
          );
          gem.position.set(Math.cos(ang) * radius, 0.06, Math.sin(ang) * radius);
          model.add(gem);
        }
        model.position.y = 0.38;
        model.rotation.x = 0.25;
      }

      eng.subjectGroup.add(model);
      eng.requestRender();
    }, [design, materials, finishes, gemstones]);

    const moveCamera = (preset: keyof typeof CAMERA_PRESETS) => {
      const eng = engineRef.current;
      if (!eng) return;
      eng.targetCamPos = CAMERA_PRESETS[preset].pos.clone();
      eng.targetLookAt = CAMERA_PRESETS[preset].target.clone();
      eng.requestRender();
    };

    return (
      <div
        className={[
          'relative w-full rounded-xl overflow-hidden border border-[var(--border-primary)]',
          heightClass,
        ].join(' ')}
        style={{ backgroundColor: stageMode === 'espresso' ? '#1d1815' : '#efe9dc' }}
      >
        {/* Dedicated isolated WebGL canvas mount */}
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {contextLost && (
          <div className="absolute inset-0 flex items-center justify-center bg-[var(--surface-primary)] p-6 text-center">
            <div>
              <p className="title-3 text-[var(--text-primary)]">Three dimensional context paused</p>
              <p className="caption-2 text-[var(--text-secondary)] mt-1">
                Reload the viewport to restore interactive rotation and reflections.
              </p>
            </div>
          </div>
        )}

        {/* Top-left quiet title indicator (no backdrop-filter over WebGL) */}
        <div
          className="absolute top-3 left-3 px-3 py-1.5 rounded-lg border border-[var(--border-primary)] pointer-events-none"
          style={{
            backgroundColor: stageMode === 'espresso' ? 'rgba(29,24,21,0.88)' : 'rgba(244,239,229,0.9)',
            color: stageMode === 'espresso' ? '#f4efe5' : '#302723',
          }}
        >
          <span className="caption-4">Interactive 3D study · Drag to orbit, scroll to zoom</span>
        </div>

        {/* Collapsible Unified Bottom Control Dock */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center max-w-[94%]">
          <button
            type="button"
            onClick={() => setDockOpen((p) => !p)}
            className="mb-1 inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg border border-[var(--border-primary)] caption-4 cursor-pointer"
            style={{
              backgroundColor: stageMode === 'espresso' ? 'rgba(29,24,21,0.92)' : 'rgba(250,247,241,0.94)',
              color: stageMode === 'espresso' ? '#f4efe5' : '#302723',
            }}
          >
            {dockOpen ? <CaretDown size={14} /> : <CaretUp size={14} />}
            <span>{dockOpen ? 'Hide controls' : 'Show controls'}</span>
          </button>

          {dockOpen && (
            <div
              className="flex flex-wrap items-center justify-center gap-2 px-3 py-2 rounded-xl border border-[var(--border-primary)]"
              style={{
                backgroundColor: stageMode === 'espresso' ? 'rgba(29,24,21,0.94)' : 'rgba(250,247,241,0.96)',
                color: stageMode === 'espresso' ? '#f4efe5' : '#302723',
              }}
            >
              {(['hero', 'front', 'top', 'side'] as const).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => moveCamera(preset)}
                  className="px-2.5 py-1.5 rounded-md caption-4 capitalize hover:opacity-80 cursor-pointer border border-[var(--border-subtle)]"
                >
                  {preset === 'hero' ? '3/4 View' : preset}
                </button>
              ))}
              <div className="w-px h-5 bg-[var(--border-primary)] mx-1" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setStageMode((m) => (m === 'ivory' ? 'espresso' : 'ivory'))}
                className="px-2.5 py-1.5 rounded-md caption-4 cursor-pointer border border-[var(--border-subtle)]"
              >
                {stageMode === 'ivory' ? 'Dark stage' : 'Ivory stage'}
              </button>
              <button
                type="button"
                onClick={() => moveCamera('hero')}
                aria-label="Reset camera"
                className="p-1.5 rounded-md cursor-pointer border border-[var(--border-subtle)]"
              >
                <ArrowCounterClockwise size={15} />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }
);

Jewelry3DViewer.displayName = 'Jewelry3DViewer';
