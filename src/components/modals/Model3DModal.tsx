import { usePreferences } from '../../context/Preferences';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Box,
  Calendar,
  Grid,
  Loader2,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  Sun,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import type { Model3DItem } from '../../types/portfolio';
import { resolveAssetUrl } from '../../utils/assetUrl';

interface Model3DModalProps {
  model: Model3DItem | null;
  onClose: () => void;
}

type LightPreset = 'studio' | 'warm' | 'dramatic';

export function Model3DModal({ model, onClose }: Model3DModalProps) {
  const { t } = usePreferences();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const loadedRootRef = useRef<THREE.Object3D | null>(null);
  const gridRef = useRef<THREE.GridHelper | null>(null);
  const lightsRef = useRef<{
    key: THREE.DirectionalLight;
    rim: THREE.DirectionalLight;
    ambient: THREE.AmbientLight;
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
  } | null>(null);

  const defaultCamPosRef = useRef<THREE.Vector3>(new THREE.Vector3(2.8, 2.0, 3.2));

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [lightPreset, setLightPreset] = useState<LightPreset>('studio');

  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;

  useEffect(() => {
    if (!model) return;
    setLightPreset(model.backgroundHint ?? 'studio');
    setAutoRotate(true);
    setWireframe(false);
    setShowGrid(true);
  }, [model]);

  // Esc key close
  useEffect(() => {
    if (!model) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [model, onClose]);

  // Setup Three.js scene
  useEffect(() => {
    if (!model || !containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 480;

    setLoading(true);
    setErrorMsg(null);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090D16');

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 200);
    camera.position.copy(defaultCamPosRef.current);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableRotate = true;
    controls.enableZoom = true;
    controls.enablePan = true;
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 0.7;
    controls.maxDistance = 18;
    controls.autoRotate = autoRotateRef.current;
    controls.autoRotateSpeed = 1.6;
    controlsRef.current = controls;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.55);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(4, 6, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x818cf8, 0.95);
    rimLight.position.set(-4, 3, -4);
    scene.add(rimLight);

    lightsRef.current = {
      key: keyLight,
      rim: rimLight,
      ambient: ambientLight,
      renderer,
      scene,
    };

    const grid = new THREE.GridHelper(8, 16, 0x334155, 0x1e293b);
    grid.position.y = -1.2;
    scene.add(grid);
    gridRef.current = grid;

    let disposed = false;

    const centerAndFitObject = (object: THREE.Object3D) => {
      if (model.defaultScale && model.defaultScale !== 1) {
        object.scale.multiplyScalar(model.defaultScale);
      }

      const box = new THREE.Box3().setFromObject(object);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());

      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const targetSpan = 2.2;
      const normScale = targetSpan / maxDim;

      object.scale.multiplyScalar(normScale);
      object.position.sub(center.multiplyScalar(normScale));

      const fittedBox = new THREE.Box3().setFromObject(object);
      if (gridRef.current) {
        gridRef.current.position.y = fittedBox.min.y - 0.04;
      }

      const camDist = 3.25;
      const camPos = new THREE.Vector3(camDist * 0.85, camDist * 0.52, camDist);
      defaultCamPosRef.current.copy(camPos);
      camera.position.copy(camPos);
      controls.target.set(0, 0, 0);
      controls.update();
    };

    const resolvedUrl = resolveAssetUrl(model.modelUrl);
    const isObj = resolvedUrl.toLowerCase().endsWith('.obj');

    const onLoadSuccess = (root: THREE.Object3D) => {
      if (disposed) return;
      loadedRootRef.current = root;
      centerAndFitObject(root);
      scene.add(root);
      setLoading(false);
    };

    const onLoadError = () => {
      if (disposed) return;
      setLoading(false);
      setErrorMsg(
        'Gagal memuat berkas model 3D. Pastikan file .glb/.gltf/.obj tersedia dan dapat diakses.'
      );
    };

    if (isObj) {
      const objLoader = new OBJLoader();
      objLoader.load(resolvedUrl, onLoadSuccess, undefined, onLoadError);
    } else {
      const gltfLoader = new GLTFLoader();
      gltfLoader.load(
        resolvedUrl,
        (gltf) => onLoadSuccess(gltf.scene),
        undefined,
        onLoadError
      );
    }

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      controls.autoRotate = autoRotateRef.current;
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.dispose();
      envTexture.dispose();
      pmrem.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m?.dispose());
        }
      });

      renderer.dispose();
      loadedRootRef.current = null;
      controlsRef.current = null;
      lightsRef.current = null;
    };
  }, [model]);

  // Apply wireframe toggle
  useEffect(() => {
    const root = loadedRootRef.current;
    if (!root) return;
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m && 'wireframe' in m) {
            (m as THREE.MeshStandardMaterial).wireframe = wireframe;
          }
        });
      }
    });
  }, [wireframe, loading]);

  // Apply grid visibility
  useEffect(() => {
    if (gridRef.current) {
      gridRef.current.visible = showGrid;
    }
  }, [showGrid]);

  // Apply lighting preset
  useEffect(() => {
    const bundle = lightsRef.current;
    if (!bundle) return;
    if (lightPreset === 'studio') {
      bundle.scene.background = new THREE.Color('#090D16');
      bundle.key.color.setHex(0xffffff);
      bundle.key.intensity = 1.8;
      bundle.rim.color.setHex(0x818cf8);
      bundle.rim.intensity = 0.95;
      bundle.ambient.intensity = 0.55;
      bundle.renderer.toneMappingExposure = 1.15;
    } else if (lightPreset === 'warm') {
      bundle.scene.background = new THREE.Color('#120D0A');
      bundle.key.color.setHex(0xfde68a);
      bundle.key.intensity = 2.0;
      bundle.rim.color.setHex(0xf97316);
      bundle.rim.intensity = 1.05;
      bundle.ambient.intensity = 0.5;
      bundle.renderer.toneMappingExposure = 1.2;
    } else {
      bundle.scene.background = new THREE.Color('#05070C');
      bundle.key.color.setHex(0x38bdf8);
      bundle.key.intensity = 2.1;
      bundle.rim.color.setHex(0xf59e0b);
      bundle.rim.intensity = 1.4;
      bundle.ambient.intensity = 0.25;
      bundle.renderer.toneMappingExposure = 1.25;
    }
  }, [lightPreset]);

  const handleResetCamera = () => {
    if (!cameraRef.current || !controlsRef.current) return;
    cameraRef.current.position.copy(defaultCamPosRef.current);
    controlsRef.current.target.set(0, 0, 0);
    controlsRef.current.update();
  };

  if (!model) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-5 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`Viewer 3D ${model.name}`}
      onClick={onClose}
    >
      <div
        className="animate-modal-in relative flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-inset shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
              <Box className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-display text-base font-bold text-white sm:text-lg">
                {model.name}
              </h3>
              <p className="text-xs text-slate-400">
                {t('Inspektor 3D Interaktif • Rotasi, Zoom, & Geser', '3D viewer • Rotate, zoom and pan')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('Tutup modal 3D', 'Close 3D viewer')}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition-colors hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Split */}
        <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-12">
          {/* 3D Viewport */}
          <div className="relative flex flex-col border-b border-white/10 bg-inset lg:col-span-8 lg:border-r lg:border-b-0">
            <div className="relative h-[360px] w-full sm:h-[460px] lg:h-[540px]">
              <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

              {loading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-inset/90">
                  <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
                  <p className="text-sm font-medium text-slate-300">
                    {t('Memuat render model 3D...', 'Loading 3D model…')}
                  </p>
                </div>
              )}

              {errorMsg && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-inset/95">
                  <p className="max-w-md text-sm text-rose-300">{errorMsg}</p>
                </div>
              )}

              {/* Hint badge */}
              <div className="pointer-events-none absolute top-3 left-3 rounded-lg border border-white/10 bg-inset/80 px-3 py-1.5 text-[11px] text-slate-300 backdrop-blur-md">
                {t('Seret Kiri: Rotasi • Scroll/Cubit: Zoom • Seret Kanan / Shift+Seret: Geser', 'Drag to rotate • Scroll or pinch to zoom • Shift and drag to pan')}
              </div>
            </div>

            {/* Viewport Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-inset px-4 py-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleResetCamera}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-cyan-400" />
                  {t('Reset Kamera', 'Reset camera')}
                </button>
                <button
                  type="button"
                  onClick={() => setAutoRotate((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                    autoRotate
                      ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                      : 'border-white/10 bg-white/5 text-slate-300'
                  }`}
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  {t('Auto-Putar', 'Auto-rotate')}
                </button>
                <button
                  type="button"
                  onClick={() => setWireframe((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                    wireframe
                      ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                      : 'border-white/10 bg-white/5 text-slate-300'
                  }`}
                >
                  Wireframe
                </button>
                <button
                  type="button"
                  onClick={() => setShowGrid((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                    showGrid
                      ? 'border-indigo-400/50 bg-indigo-500/15 text-indigo-200'
                      : 'border-white/10 bg-white/5 text-slate-300'
                  }`}
                >
                  <Grid className="h-3.5 w-3.5" />
                  Grid
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <Sun className="h-3.5 w-3.5 text-amber-400" />
                {(['studio', 'warm', 'dramatic'] as LightPreset[]).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setLightPreset(preset)}
                    className={`rounded-md px-2 py-1 text-[11px] font-semibold capitalize cursor-pointer ${
                      lightPreset === preset
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {preset === 'warm'
                      ? 'Hangat'
                      : preset === 'dramatic'
                        ? 'Dramatis'
                        : 'Studio'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Detail Metadata Panel */}
          <aside className="flex flex-col p-6 lg:col-span-4">
            <div className="space-y-5">
              <div>
                <span className="text-[11px] font-bold tracking-widest text-cyan-400 uppercase">
                  {t('Detail Model 3D', 'Model details')}
                </span>
                <h4 className="font-display mt-1 text-xl font-bold text-white">
                  {model.name}
                </h4>
              </div>

              <dl className="space-y-4">
                <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-inset p-3.5">
                  <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <div>
                    <dt className="text-xs font-medium text-slate-400">
                      {t('Tanggal Dibuat', 'Created')}
                    </dt>
                    <dd className="mt-0.5 text-sm font-semibold text-white">
                      {model.createdAt}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-inset p-3.5">
                  <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                  <div>
                    <dt className="text-xs font-medium text-slate-400">
                      {t('Kontributor / Creator', 'Contributors')}
                    </dt>
                    <dd className="mt-0.5 text-sm font-semibold text-white">
                      {model.creator}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-inset p-3.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <div>
                    <dt className="text-xs font-medium text-slate-400">
                      {t('Hak Kepemilikan', 'Ownership')}
                    </dt>
                    <dd className="mt-0.5 text-sm font-semibold text-white">
                      {model.ownership}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-inset p-3.5">
                  <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                  <div className="min-w-0 flex-1">
                    <dt className="text-xs font-medium text-slate-400">
                      {t('Software yang Digunakan', 'Software')}
                    </dt>
                    <dd className="mt-2 flex flex-wrap gap-1.5">
                      {model.software.map((sw) => (
                        <span
                          key={sw}
                          className="rounded-lg border border-white/10 bg-inset px-2.5 py-1 text-xs font-medium text-slate-200"
                        >
                          {sw}
                        </span>
                      ))}
                    </dd>
                  </div>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
