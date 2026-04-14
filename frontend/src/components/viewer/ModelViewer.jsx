import { useRef, useState, useEffect, useCallback, Suspense } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, Environment, Grid } from "@react-three/drei";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader";

const EMPTY_STATE_IMAGE = "https://static.prod-images.emergentagent.com/jobs/6486882b-b12e-458c-a776-0323af51fedf/images/15c7ac4df3081ecd5509bc3308ebd08825de4e979ed52c911fc6a792a22e2a49.png";

// Draco loader singleton
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.6/");

function LoadedModel({ url, format, settings, onModelLoaded, animationState }) {
  const groupRef = useRef();
  const [model, setModel] = useState(null);
  const mixerRef = useRef(null);
  const actionsRef = useRef({});
  const originalMaterials = useRef(new Map());

  // Load model
  useEffect(() => {
    if (!url) return;

    let mounted = true;

    const onLoad = (result) => {
      if (!mounted) return;

      let scene;
      let animations = [];

      if (format === "glb" || format === "gltf") {
        scene = result.scene;
        animations = result.animations || [];
      } else if (format === "stl") {
        const geometry = result;
        geometry.computeVertexNormals();
        const material = new THREE.MeshStandardMaterial({ color: 0x888888 });
        scene = new THREE.Mesh(geometry, material);
      } else {
        scene = result;
      }

      // Center and scale
      const box = new THREE.Box3().setFromObject(scene);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z);
      if (maxDim > 0) {
        const scale = 2 / maxDim;
        scene.scale.multiplyScalar(scale);
        box.setFromObject(scene);
        box.getCenter(center);
        scene.position.sub(center);
      }

      // Save original materials
      originalMaterials.current.clear();
      scene.traverse((child) => {
        if (child.isMesh && child.material) {
          if (Array.isArray(child.material)) {
            originalMaterials.current.set(child.uuid, child.material.map(m => m.clone()));
          } else {
            originalMaterials.current.set(child.uuid, child.material.clone());
          }
        }
      });

      setModel(scene);

      // Setup animations
      if (animations.length > 0) {
        const mixer = new THREE.AnimationMixer(scene);
        mixerRef.current = mixer;
        const acts = {};
        animations.forEach((clip) => {
          acts[clip.name || "default"] = mixer.clipAction(clip);
        });
        actionsRef.current = acts;
      } else {
        mixerRef.current = null;
        actionsRef.current = {};
      }

      // Report model info
      let vertices = 0;
      let faces = 0;
      let meshCount = 0;
      scene.traverse((child) => {
        if (child.isMesh && child.geometry) {
          meshCount++;
          const geo = child.geometry;
          vertices += geo.attributes.position ? geo.attributes.position.count : 0;
          faces += geo.index
            ? geo.index.count / 3
            : geo.attributes.position
              ? geo.attributes.position.count / 3
              : 0;
        }
      });

      onModelLoaded({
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

    if (format === "glb" || format === "gltf") {
      const loader = new GLTFLoader();
      loader.setDRACOLoader(dracoLoader);
      loader.load(url, onLoad, undefined, onError);
    } else if (format === "obj") {
      new OBJLoader().load(url, onLoad, undefined, onError);
    } else if (format === "fbx") {
      new FBXLoader().load(url, onLoad, undefined, onError);
    } else if (format === "stl") {
      new STLLoader().load(url, onLoad, undefined, onError);
    }

    return () => {
      mounted = false;
      if (mixerRef.current) {
        mixerRef.current.stopAllAction();
        mixerRef.current = null;
      }
      actionsRef.current = {};
    };
  }, [url, format, onModelLoaded]);

  // Apply material settings
  useEffect(() => {
    if (!model) return;

    model.traverse((child) => {
      if (!child.isMesh) return;
      const mats = Array.isArray(child.material) ? child.material : [child.material];

      mats.forEach((mat, idx) => {
        mat.wireframe = settings.wireframe;

        if (settings.overrideMaterial) {
          mat.color = new THREE.Color(settings.materialColor);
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
  }, [model, settings.wireframe, settings.overrideMaterial, settings.materialColor, settings.roughness, settings.metalness, settings.opacity]);

  // Handle animation state
  useEffect(() => {
    const actions = actionsRef.current;
    if (!mixerRef.current || Object.keys(actions).length === 0) return;

    // Stop all
    Object.values(actions).forEach((a) => a.stop());

    if (animationState.isPlaying && animationState.currentAnimation) {
      const action = actions[animationState.currentAnimation];
      if (action) {
        action.reset().play();
        action.timeScale = animationState.speed;
      }
    }
  }, [animationState.isPlaying, animationState.currentAnimation, animationState.speed]);

  // Update mixer
  useFrame((_, delta) => {
    if (mixerRef.current && animationState.isPlaying) {
      mixerRef.current.update(delta);
    }
  });

  if (!model) return null;

  return (
    <group ref={groupRef}>
      <primitive object={model} />
    </group>
  );
}

function SceneLights({ settings }) {
  return (
    <>
      <ambientLight intensity={settings.ambientIntensity} />
      <directionalLight
        position={[5, 5, 5]}
        intensity={settings.directionalIntensity}
        color={settings.directionalColor}
        castShadow
      />
      {settings.pointLightEnabled && (
        <pointLight
          position={[-3, 4, -3]}
          intensity={settings.pointLightIntensity}
          color={settings.pointLightColor}
        />
      )}
    </>
  );
}

function SceneGrid({ visible }) {
  if (!visible) return null;
  return (
    <Grid
      args={[10, 10]}
      cellSize={0.5}
      cellThickness={0.5}
      cellColor="#262626"
      sectionSize={2}
      sectionThickness={1}
      sectionColor="#404040"
      fadeDistance={15}
      fadeStrength={1}
      infiniteGrid
      position={[0, -1.1, 0]}
    />
  );
}

export default function ModelViewer({ modelUrl, modelFormat, settings, onModelLoaded, animationState, loading }) {
  const handleModelLoaded = useCallback((info) => {
    onModelLoaded(info);
  }, [onModelLoaded]);

  if (!modelUrl && !loading) {
    return (
      <div className="empty-state" data-testid="empty-state">
        <img
          src={EMPTY_STATE_IMAGE}
          alt="No model loaded"
          className="empty-state-image"
        />
        <span className="empty-state-text">Upload a 3D model to begin</span>
        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#555', letterSpacing: '0.1em' }}>
          GLB / GLTF / OBJ / FBX / STL
        </span>
      </div>
    );
  }

  return (
    <>
      {loading && (
        <div className="loading-overlay" data-testid="loading-overlay">
          <div className="loading-spinner" />
          <span className="loading-text">Loading model...</span>
        </div>
      )}

      <div className="canvas-container" data-testid="canvas-container">
        <Canvas
          camera={{ position: [3, 2, 3], fov: 45, near: 0.01, far: 1000 }}
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.0 }}
          style={{ background: "#050505" }}
        >
          <SceneLights settings={settings} />
          <SceneGrid visible={settings.showGrid} />

          <Suspense fallback={null}>
            {modelUrl && (
              <LoadedModel
                url={modelUrl}
                format={modelFormat}
                settings={settings}
                onModelLoaded={handleModelLoaded}
                animationState={animationState}
              />
            )}
            <Environment preset={settings.environmentPreset} background={false} />
          </Suspense>

          <OrbitControls
            makeDefault
            autoRotate={settings.autoRotate}
            autoRotateSpeed={2}
            enableDamping
            dampingFactor={0.1}
            minDistance={0.5}
            maxDistance={20}
          />
        </Canvas>
      </div>
    </>
  );
}
