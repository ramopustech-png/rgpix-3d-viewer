import { useState, useCallback, useRef, useEffect } from "react";
import axios from "axios";
import { toast } from "sonner";
import Navbar from "@/components/layout/Navbar";
import LeftSidebar from "@/components/layout/LeftSidebar";
import RightSidebar from "@/components/layout/RightSidebar";
import ModelViewer from "@/components/viewer/ModelViewer";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const DEFAULT_SETTINGS = {
  ambientIntensity: 0.5,
  directionalIntensity: 1.0,
  directionalColor: "#ffffff",
  pointLightEnabled: false,
  pointLightIntensity: 1.0,
  pointLightColor: "#ffffff",
  environmentPreset: "studio",
  wireframe: false,
  overrideMaterial: false,
  materialColor: "#888888",
  roughness: 0.5,
  metalness: 0.5,
  opacity: 1.0,
  showGrid: true,
  autoRotate: false,
};

export default function ViewerPage() {
  const [models, setModels] = useState([]);
  const [selectedModelId, setSelectedModelId] = useState(null);
  const [modelBlobUrl, setModelBlobUrl] = useState(null);
  const [selectedFormat, setSelectedFormat] = useState("");
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [modelInfo, setModelInfo] = useState(null);
  const [animationState, setAnimationState] = useState({
    animations: [],
    currentAnimation: null,
    isPlaying: false,
    speed: 1.0,
  });
  const [dragOver, setDragOver] = useState(false);
  const blobUrlRef = useRef(null);

  // Fetch models on mount
  useEffect(() => {
    fetchModels();
  }, []);

  const fetchModels = async () => {
    try {
      const res = await axios.get(`${API}/models`);
      setModels(res.data);
    } catch (err) {
      console.error("Failed to fetch models:", err);
    }
  };

  const selectModel = useCallback(async (modelId, format) => {
    if (modelId === selectedModelId) return;

    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }

    setSelectedModelId(modelId);
    setSelectedFormat(format);
    setModelInfo(null);
    setAnimationState({ animations: [], currentAnimation: null, isPlaying: false, speed: 1.0 });
    setLoading(true);

    try {
      const res = await axios.get(`${API}/models/${modelId}/file`, { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      blobUrlRef.current = url;
      setModelBlobUrl(url);
    } catch (err) {
      toast.error("Failed to load model");
      setModelBlobUrl(null);
    } finally {
      setLoading(false);
    }
  }, [selectedModelId]);

  const uploadModel = useCallback(async (file) => {
    const ext = file.name.split(".").pop().toLowerCase();
    const allowed = ["glb", "gltf", "obj", "fbx", "stl"];
    if (!allowed.includes(ext)) {
      toast.error(`Unsupported format: .${ext}`);
      return;
    }
    if (file.size > 100 * 1024 * 1024) {
      toast.error("File too large. Max 100MB.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await axios.post(`${API}/models/upload`, formData);
      toast.success(`Uploaded: ${res.data.name}`);
      await fetchModels();
      selectModel(res.data.id, res.data.format);
    } catch (err) {
      toast.error("Upload failed: " + (err.response?.data?.detail || err.message));
    } finally {
      setUploading(false);
    }
  }, [selectModel]);

  const deleteModel = useCallback(async (modelId) => {
    try {
      await axios.delete(`${API}/models/${modelId}`);
      toast.success("Model deleted");
      if (selectedModelId === modelId) {
        if (blobUrlRef.current) {
          URL.revokeObjectURL(blobUrlRef.current);
          blobUrlRef.current = null;
        }
        setSelectedModelId(null);
        setModelBlobUrl(null);
        setModelInfo(null);
      }
      await fetchModels();
    } catch (err) {
      toast.error("Delete failed");
    }
  }, [selectedModelId]);

  const updateSetting = useCallback((key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  }, []);

  const handleModelLoaded = useCallback((info) => {
    setModelInfo(info);
    if (info.animations && info.animations.length > 0) {
      setAnimationState(prev => ({
        ...prev,
        animations: info.animations,
        currentAnimation: info.animations[0],
      }));
    }
  }, []);

  const updateAnimationState = useCallback((updates) => {
    setAnimationState(prev => ({ ...prev, ...updates }));
  }, []);

  // Global drag & drop
  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) uploadModel(file);
  }, [uploadModel]);

  const selectedModel = models.find(m => m.id === selectedModelId);

  return (
    <div
      className="app-shell"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      data-testid="app-shell"
    >
      <Navbar
        selectedModel={selectedModel}
        settings={settings}
        onToggleGrid={() => updateSetting("showGrid", !settings.showGrid)}
        onToggleAutoRotate={() => updateSetting("autoRotate", !settings.autoRotate)}
      />

      <div className="main-content">
        <LeftSidebar
          models={models}
          selectedModelId={selectedModelId}
          onSelectModel={selectModel}
          onUpload={uploadModel}
          onDelete={deleteModel}
          uploading={uploading}
        />

        <div className="canvas-area" data-testid="canvas-area">
          <ModelViewer
            modelUrl={modelBlobUrl}
            modelFormat={selectedFormat}
            settings={settings}
            onModelLoaded={handleModelLoaded}
            animationState={animationState}
            loading={loading}
          />

          {dragOver && (
            <div className="drag-overlay">
              <span className="drag-overlay-text">Drop 3D model here</span>
            </div>
          )}
        </div>

        <RightSidebar
          settings={settings}
          onUpdateSetting={updateSetting}
          modelInfo={modelInfo}
          animationState={animationState}
          onUpdateAnimation={updateAnimationState}
          hasModel={!!modelBlobUrl}
        />
      </div>
    </div>
  );
}
