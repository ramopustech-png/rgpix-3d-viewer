import { useRef, useEffect, useCallback } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader";

const EMPTY_STATE_IMAGE = "https://static.prod-images.emergentagent.com/jobs/6486882b-b12e-458c-a776-0323af51fedf/images/15c7ac4df3081ecd5509bc3308ebd08825de4e979ed52c911fc6a792a22e2a49.png";

// Draco loader singleton
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.6/");

// Environment map URLs (polyhaven HDRIs)
const ENV_URLS = {
  studio: "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/studio_small_09_1k.hdr",
  sunset: "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/kloofendal_43d_clear_puresky_1k.hdr",
  dawn: "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/kiara_1_dawn_1k.hdr",
  night: "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/moonless_golf_1k.hdr",
  warehouse: "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/empty_warehouse_01_1k.hdr",
  forest: "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/forest_slope_1k.hdr",
  apartment: "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/lebombo_1k.hdr",
  city: "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/potsdamer_platz_1k.hdr",
  park: "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/rooitou_park_1k.hdr",
  lobby: "https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/st_fagans_interior_1k.hdr",
};

export default function ModelViewer({ modelUrl, modelFormat, settings, onModelLoaded, animationState, loading }) {
  const containerRef = useRef(null);
  const rendererRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const modelObjRef = useRef(null);
  const mixerRef = useRef(null);
  const actionsRef = useRef({});
  const originalMaterials = useRef(new Map());
  const lightsRef = useRef({});
  const gridRef = useRef(null);
  const clockRef = useRef(new THREE.Clock());
  const frameIdRef = useRef(null);
  const envMapRef = useRef(null);
  const settingsRef = useRef(settings);
  const animStateRef = useRef(animationState);

  // Keep refs in sync
  settingsRef.current = settings;
  animStateRef.current = animationState;

  const handleModelLoaded = useCallback((info) => {
    onModelLoaded(info);
  }, [onModelLoaded]);

  // Initialize Three.js scene
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setClearColor(0x050505, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.01, 1000);
    camera.position.set(3, 2, 3);
    cameraRef.current = camera;

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.1;
    controls.minDistance = 0.5;
    controls.maxDistance = 20;
    controlsRef.current = controls;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    scene.add(ambientLight);
    lightsRef.current.ambient = ambientLight;

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0);
    directionalLight.position.set(5, 5, 5);
    directionalLight.castShadow = true;
    scene.add(directionalLight);
    lightsRef.current.directional = directionalLight;

    const pointLight = new THREE.PointLight(0xffffff, 1.0);
    pointLight.position.set(-3, 4, -3);
    pointLight.visible = false;
    scene.add(pointLight);
    lightsRef.current.point = pointLight;

    // Grid
    const gridHelper = new THREE.GridHelper(20, 40, 0x404040, 0x262626);
    gridHelper.position.y = -1.1;
    scene.add(gridHelper);
    gridRef.current = gridHelper;

    // Animation loop
    const animate = () => {
      frameIdRef.current = requestAnimationFrame(animate);
      const delta = clockRef.current.getDelta();
      const s = settingsRef.current;
      const aState = animStateRef.current;

      // Update controls
      controls.autoRotate = s.autoRotate;
      controls.autoRotateSpeed = 2;
      controls.update();

      // Update lights
      lightsRef.current.ambient.intensity = s.ambientIntensity;
      lightsRef.current.directional.intensity = s.directionalIntensity;
      lightsRef.current.directional.color.set(s.directionalColor);
      lightsRef.current.point.visible = s.pointLightEnabled;
      lightsRef.current.point.intensity = s.pointLightIntensity;
      lightsRef.current.point.color.set(s.pointLightColor);

      // Grid visibility
      if (gridRef.current) gridRef.current.visible = s.showGrid;

      // Update mixer
      if (mixerRef.current && aState.isPlaying) {
        mixerRef.current.update(delta);
      }

      renderer.render(scene, camera);
    };
    animate();

    // Resize handler
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(frameIdRef.current);
      resizeObserver.disconnect();
      window.removeEventListener("resize", handleResize);
      controls.dispose();
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  // Load environment map
  useEffect(() => {
    const url = ENV_URLS[settings.environmentPreset];
    if (!url || !sceneRef.current) return;

    const pmremGenerator = new THREE.PMREMGenerator(rendererRef.current);
    pmremGenerator.compileEquirectangularShader();

    new RGBELoader().load(url, (texture) => {
      const envMap = pmremGenerator.fromEquirectangular(texture).texture;
      sceneRef.current.environment = envMap;
      texture.dispose();
      pmremGenerator.dispose();
      envMapRef.current = envMap;
    }, undefined, () => {
      // Fallback: no env map on error
      console.warn("Failed to load environment map, using default lighting");
    });
  }, [settings.environmentPreset]);

  // Load model
  useEffect(() => {
    if (!modelUrl || !sceneRef.current) return;

    const scene = sceneRef.current;

    // Clear previous model
    if (modelObjRef.current) {
      scene.remove(modelObjRef.current);
      modelObjRef.current.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach(m => m.dispose());
        }
      });
      modelObjRef.current = null;
    }
    if (mixerRef.current) {
      mixerRef.current.stopAllAction();
      mixerRef.current = null;
    }
    actionsRef.current = {};

    const onLoad = (result) => {
      let obj;
      let animations = [];

      if (modelFormat === "glb" || modelFormat === "gltf") {
        obj = result.scene;
        animations = result.animations || [];
      } else if (modelFormat === "stl") {
        const geometry = result;
        geometry.computeVertexNormals();
        const material = new THREE.MeshStandardMaterial({ color: 0x888888 });
        obj = new THREE.Mesh(geometry, material);
      } else {
        obj = result;
      }

      // Convert non-standard materials to MeshStandardMaterial
      obj.traverse((child) => {
        if (child.isMesh && child.material) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          const newMats = mats.map(mat => {
            if (!mat.isMeshStandardMaterial && !mat.isMeshPhysicalMaterial) {
              const stdMat = new THREE.MeshStandardMaterial();
              if (mat.color) stdMat.color.copy(mat.color);
              if (mat.map) stdMat.map = mat.map;
              if (mat.opacity !== undefined) stdMat.opacity = mat.opacity;
              stdMat.transparent = mat.transparent || false;
              stdMat.side = THREE.DoubleSide;
              mat.dispose();
              return stdMat;
            }
            mat.side = THREE.DoubleSide;
            return mat;
          });
          child.material = newMats.length === 1 ? newMats[0] : newMats;
        }
      });

      // Center and scale
      const box = new THREE.Box3().setFromObject(obj);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z);
      if (maxDim > 0) {
        const scale = 2 / maxDim;
        obj.scale.multiplyScalar(scale);
        box.setFromObject(obj);
        box.getCenter(center);
        obj.position.sub(center);
      }

      // Save original materials
      originalMaterials.current.clear();
      obj.traverse((child) => {
        if (child.isMesh && child.material) {
          if (Array.isArray(child.material)) {
            originalMaterials.current.set(child.uuid, child.material.map(m => m.clone()));
          } else {
            originalMaterials.current.set(child.uuid, child.material.clone());
          }
        }
      });

      // Apply env map
      if (envMapRef.current) {
        obj.traverse((child) => {
          if (child.isMesh && child.material) {
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            mats.forEach(m => { m.envMap = envMapRef.current; m.needsUpdate = true; });
          }
        });
      }

      modelObjRef.current = obj;
      scene.add(obj);

      // Setup animations
      if (animations.length > 0) {
        const mixer = new THREE.AnimationMixer(obj);
        mixerRef.current = mixer;
        const acts = {};
        animations.forEach((clip) => {
          acts[clip.name || "default"] = mixer.clipAction(clip);
        });
        actionsRef.current = acts;
      }

      // Report model info
      let vertices = 0, faces = 0, meshCount = 0;
      obj.traverse((child) => {
        if (child.isMesh && child.geometry) {
          meshCount++;
          const geo = child.geometry;
          vertices += geo.attributes.position ? geo.attributes.position.count : 0;
          faces += geo.index ? geo.index.count / 3 : (geo.attributes.position ? geo.attributes.position.count / 3 : 0);
        }
      });

      handleModelLoaded({
        vertices: Math.round(vertices),
        faces: Math.round(faces),
        meshCount,
        animationCount: animations.length,
        animations: animations.map((a) => a.name || "Animation"),
      });
    };

    const onError = (err) => {
      console.error("Model load error:", err);
    };

    if (modelFormat === "glb" || modelFormat === "gltf") {
      const loader = new GLTFLoader();
      loader.setDRACOLoader(dracoLoader);
      loader.load(modelUrl, onLoad, undefined, onError);
    } else if (modelFormat === "obj") {
      new OBJLoader().load(modelUrl, onLoad, undefined, onError);
    } else if (modelFormat === "fbx") {
      new FBXLoader().load(modelUrl, onLoad, undefined, onError);
    } else if (modelFormat === "stl") {
      new STLLoader().load(modelUrl, onLoad, undefined, onError);
    }
  }, [modelUrl, modelFormat, handleModelLoaded]);

  // Apply material settings
  useEffect(() => {
    const obj = modelObjRef.current;
    if (!obj) return;

    obj.traverse((child) => {
      if (!child.isMesh) return;
      const mats = Array.isArray(child.material) ? child.material : [child.material];

      mats.forEach((mat, idx) => {
        mat.wireframe = settings.wireframe;

        if (settings.overrideMaterial) {
          mat.color.set(settings.materialColor);
          if (mat.roughness !== undefined) mat.roughness = settings.roughness;
          if (mat.metalness !== undefined) mat.metalness = settings.metalness;
          mat.opacity = settings.opacity;
          mat.transparent = settings.opacity < 1;
        } else {
          const originals = originalMaterials.current.get(child.uuid);
          if (originals) {
            const orig = Array.isArray(originals) ? originals[idx] : originals;
            if (orig) {
              mat.color.copy(orig.color);
              if (mat.roughness !== undefined && orig.roughness !== undefined) mat.roughness = orig.roughness;
              if (mat.metalness !== undefined && orig.metalness !== undefined) mat.metalness = orig.metalness;
              mat.opacity = orig.opacity;
              mat.transparent = orig.transparent;
            }
          }
        }
        mat.needsUpdate = true;
      });
    });
  }, [settings.wireframe, settings.overrideMaterial, settings.materialColor, settings.roughness, settings.metalness, settings.opacity]);

  // Handle animation state
  useEffect(() => {
    const actions = actionsRef.current;
    if (!mixerRef.current || Object.keys(actions).length === 0) return;

    Object.values(actions).forEach((a) => a.stop());

    if (animationState.isPlaying && animationState.currentAnimation) {
      const action = actions[animationState.currentAnimation];
      if (action) {
        action.reset().play();
        action.timeScale = animationState.speed;
      }
    }
  }, [animationState.isPlaying, animationState.currentAnimation, animationState.speed]);

  // Empty state overlay
  const showEmptyState = !modelUrl && !loading;

  return (
    <>
      {showEmptyState && (
        <div className="empty-state" data-testid="empty-state" style={{ zIndex: 5 }}>
          <img src={EMPTY_STATE_IMAGE} alt="No model loaded" className="empty-state-image" />
          <span className="empty-state-text">Upload a 3D model to begin</span>
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#555', letterSpacing: '0.1em' }}>
            GLB / GLTF / OBJ / FBX / STL
          </span>
        </div>
      )}
      {loading && (
        <div className="loading-overlay" data-testid="loading-overlay">
          <div className="loading-spinner" />
          <span className="loading-text">Loading model...</span>
        </div>
      )}
      <div
        ref={containerRef}
        className="canvas-container"
        data-testid="canvas-container"
        style={{ width: "100%", height: "100%", position: "absolute", inset: 0 }}
      />
    </>
  );
}
