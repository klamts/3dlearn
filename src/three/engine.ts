import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ScenarioId } from '../types/scenario';
import {
  BuiltScenarioScene,
  createSceneContext,
  disposeSceneContext,
  SceneBuildContext,
} from './helpers';
import { SCENE_REGISTRY } from './scenes/registry';
import { createProceduralTextures, ProceduralTexturePack } from './textures';

export interface EngineCallbacks {
  onObjectClick: (vocabId: string) => void;
  onObjectHover?: (vocabId: string | null) => void;
  onProgressTick?: (nextProgress: number) => void;
  onContextLost?: (lost: boolean) => void;
}

const _camTargetGoal = new THREE.Vector3();
const _camPosGoal = new THREE.Vector3();
const _pointer = new THREE.Vector2();
const _highlightColor = new THREE.Color('#f59e0b');
const _correctColor = new THREE.Color('#10b981');
const _savedEmissives = new WeakMap<THREE.MeshStandardMaterial, { hex: number; intensity: number }>();

function checkIsSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class SceneLinguaEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private textures: ProceduralTexturePack;
  private isSoftwareGl: boolean;
  private callbacks: EngineCallbacks;

  private activeCtx: SceneBuildContext | null = null;
  private activeScene: BuiltScenarioScene | null = null;
  private currentScenarioId: ScenarioId | null = null;

  private progress = 0.78;
  private isPlaying = false;
  private playDirection = 1;
  private playbackSpeed = 0.14; // progress per second (~7s full loop)
  private elapsed = 0;
  private lastTime = 0;

  private frameId = 0;
  private disposed = false;

  // Camera damping
  private cameraAnimating = false;

  // Raycasting / Hover
  private raycaster = new THREE.Raycaster();
  private hoveredVocabId: string | null = null;
  private selectedVocabId: string | null = null;
  private lastHoverCheck = 0;
  private pointerDownPos = { x: 0, y: 0 };

  // Pulse feedback ring when clicking right object
  private pulseMesh: THREE.Mesh;
  private pulseMat: THREE.MeshBasicMaterial;
  private pulseTimer = 0;

  private resizeObserver: ResizeObserver;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    // Create a single WebGL context with no probe/loseContext() calls so Chromium never blocks WebGL
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      failIfMajorPerformanceCaveat: false,
    });
    this.isSoftwareGl = checkIsSoftwareGl(this.renderer.getContext());

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();

    // Mandatory studio environment map via RoomEnvironment on all devices
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.2, 180);
    this.camera.position.set(10.8, 7.6, 12.6);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.05;
    this.controls.minDistance = 4.2;
    this.controls.maxDistance = 30;
    this.controls.enablePan = true;
    this.controls.target.set(0, 1.3, 0.2);

    this.controls.addEventListener('start', () => {
      this.cameraAnimating = false;
    });

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);

    // Subtle celebration ring mesh for correct 3D Object Hunt click
    const pGeo = new THREE.RingGeometry(0.55, 0.78, 28);
    pGeo.rotateX(-Math.PI / 2);
    this.pulseMat = new THREE.MeshBasicMaterial({
      color: _correctColor,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.pulseMesh = new THREE.Mesh(pGeo, this.pulseMat);
    this.pulseMesh.visible = false;
    this.pulseMesh.renderOrder = 20;
    this.scene.add(this.pulseMesh);

    this.bindEvents();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.lastTime = performance.now();
    this.tick();
  }

  private bindEvents() {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointermove', this.onPointerMove);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('webglcontextlost', this.onContextLost, false);
    dom.addEventListener('webglcontextrestored', this.onContextRestored, false);
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost?.(true);
  };

  private onContextRestored = () => {
    this.callbacks.onContextLost?.(false);
  };

  private handleResize() {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  private updatePointer(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos.x = e.clientX;
    this.pointerDownPos.y = e.clientY;
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.activeCtx) return;
    const now = performance.now();
    if (now - this.lastHoverCheck < 50) return;
    this.lastHoverCheck = now;

    this.updatePointer(e);
    this.raycaster.setFromCamera(_pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.activeCtx.interactiveMeshes, false);

    let nextVocab: string | null = null;
    for (const hit of hits) {
      if (hit.object.userData?.vocabId) {
        nextVocab = String(hit.object.userData.vocabId);
        break;
      }
    }

    if (nextVocab !== this.hoveredVocabId) {
      this.hoveredVocabId = nextVocab;
      this.renderer.domElement.style.cursor = nextVocab ? 'pointer' : 'grab';
      this.refreshHighlights();
      this.callbacks.onObjectHover?.(nextVocab);
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (!this.activeCtx) return;
    const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (dist > 6) return; // ignore orbit drag

    this.updatePointer(e);
    this.raycaster.setFromCamera(_pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.activeCtx.interactiveMeshes, false);

    for (const hit of hits) {
      const vocabId = hit.object.userData?.vocabId;
      if (vocabId) {
        this.callbacks.onObjectClick(String(vocabId));
        return;
      }
    }
  };

  private applyTintToVocab(vocabId: string, color: THREE.Color, intensity: number) {
    if (!this.activeCtx) return;
    const objs = this.activeCtx.vocabGroups.get(vocabId);
    if (!objs) return;
    for (const obj of objs) {
      obj.traverse((child) => {
        const mesh = child as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (!mat || !('emissive' in mat)) return;
        if (!_savedEmissives.has(mat)) {
          _savedEmissives.set(mat, {
            hex: mat.emissive.getHex(),
            intensity: mat.emissiveIntensity,
          });
        }
        mat.emissive.copy(color);
        mat.emissiveIntensity = intensity;
      });
    }
  }

  private clearAllTints() {
    if (!this.activeCtx) return;
    this.activeCtx.vocabGroups.forEach((objs) => {
      for (const obj of objs) {
        obj.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (!mesh.isMesh) return;
          const mat = mesh.material as THREE.MeshStandardMaterial;
          if (!mat || !('emissive' in mat)) return;
          const saved = _savedEmissives.get(mat);
          if (saved) {
            mat.emissive.setHex(saved.hex);
            mat.emissiveIntensity = saved.intensity;
          }
        });
      }
    });
  }

  private refreshHighlights() {
    this.clearAllTints();
    if (this.hoveredVocabId) {
      this.applyTintToVocab(this.hoveredVocabId, _highlightColor, 0.24);
    }
    if (this.selectedVocabId) {
      this.applyTintToVocab(this.selectedVocabId, _highlightColor, 0.34);
    }
  }

  public setSelectedVocab(vocabId: string | null) {
    this.selectedVocabId = vocabId;
    this.refreshHighlights();
  }

  public triggerSuccessPulse(vocabId: string) {
    if (!this.activeCtx) return;
    const objs = this.activeCtx.vocabGroups.get(vocabId);
    if (!objs || objs.length === 0) return;

    const box = new THREE.Box3();
    objs.forEach((o) => box.expandByObject(o));
    const center = new THREE.Vector3();
    box.getCenter(center);

    this.pulseMesh.position.set(center.x, Math.max(0.25, box.min.y + 0.15), center.z);
    this.pulseMesh.visible = true;
    this.pulseTimer = 1.0;
    this.applyTintToVocab(vocabId, _correctColor, 0.45);
  }

  public loadScenario(
    id: ScenarioId,
    defaultProgress: number,
    camPos: [number, number, number],
    camTarget: [number, number, number]
  ) {
    if (this.currentScenarioId === id) {
      this.focusCamera(camPos, camTarget);
      return;
    }

    if (this.activeScene) {
      this.activeScene.dispose();
      this.activeScene = null;
    }
    if (this.activeCtx) {
      disposeSceneContext(this.activeCtx);
      this.activeCtx = null;
    }

    this.currentScenarioId = id;
    this.hoveredVocabId = null;
    this.selectedVocabId = null;
    this.progress = defaultProgress;
    this.textures.waterNormalLike.offset.set(0, 0);

    const ctx = createSceneContext(this.scene, this.isSoftwareGl, this.textures);
    this.activeCtx = ctx;

    const factory = SCENE_REGISTRY[id];
    this.activeScene = factory(ctx);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.handleResize();
    this.activeScene.update(this.progress, this.elapsed, 0.016);

    // Jump straight on initial load, smoothly glide on subsequent switches
    if (this.elapsed < 0.1) {
      this.camera.position.set(...camPos);
      this.controls.target.set(...camTarget);
      this.controls.update();
    } else {
      this.focusCamera(camPos, camTarget);
    }
  }

  public setProgress(value: number) {
    this.progress = THREE.MathUtils.clamp(value, 0, 1);
  }

  public setPlaying(playing: boolean) {
    this.isPlaying = playing;
    if (playing && this.progress >= 0.99) {
      this.progress = 0;
      this.playDirection = 1;
    }
  }

  public focusCamera(pos: [number, number, number], target: [number, number, number]) {
    _camPosGoal.set(...pos);
    _camTargetGoal.set(...target);
    this.cameraAnimating = true;
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const delta = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += delta;

    // Auto-advance timeline when playing
    if (this.isPlaying) {
      let next = this.progress + delta * this.playbackSpeed * this.playDirection;
      if (next >= 1) {
        next = 1;
        this.isPlaying = false;
      } else if (next <= 0) {
        next = 0;
        this.playDirection = 1;
      }
      this.progress = next;
      this.callbacks.onProgressTick?.(next);
    }

    // Smooth camera preset transitions
    if (this.cameraAnimating) {
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camPosGoal.x, 5.2, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camPosGoal.y, 5.2, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camPosGoal.z, 5.2, delta);

      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, _camTargetGoal.x, 5.2, delta);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, _camTargetGoal.y, 5.2, delta);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, _camTargetGoal.z, 5.2, delta);

      if (
        this.camera.position.distanceToSquared(_camPosGoal) < 0.002 &&
        this.controls.target.distanceToSquared(_camTargetGoal) < 0.002
      ) {
        this.cameraAnimating = false;
      }
    }

    // Success pulse animation
    if (this.pulseTimer > 0) {
      this.pulseTimer = Math.max(0, this.pulseTimer - delta * 1.4);
      const t = 1 - this.pulseTimer;
      const sc = 0.8 + t * 2.8;
      this.pulseMesh.scale.set(sc, sc, 1);
      this.pulseMat.opacity = this.pulseTimer * 0.85;
      if (this.pulseTimer === 0) {
        this.pulseMesh.visible = false;
        this.refreshHighlights();
      }
    }

    this.controls.update();
    this.activeScene?.update(this.progress, this.elapsed, delta);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointermove', this.onPointerMove);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('webglcontextlost', this.onContextLost);
    dom.removeEventListener('webglcontextrestored', this.onContextRestored);

    this.activeScene?.dispose();
    if (this.activeCtx) disposeSceneContext(this.activeCtx);
    this.textures.dispose();
    this.pulseMesh.geometry.dispose();
    this.pulseMat.dispose();
    this.controls.dispose();
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
