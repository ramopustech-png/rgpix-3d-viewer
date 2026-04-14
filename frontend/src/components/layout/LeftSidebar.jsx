import { useRef } from "react";
import { Upload, Trash2, Box } from "lucide-react";

export default function LeftSidebar({ models, selectedModelId, onSelectModel, onUpload, onDelete, uploading }) {
  const fileInputRef = useRef(null);

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      onUpload(file);
      e.target.value = "";
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <aside className="left-sidebar" data-testid="left-sidebar">
      <div className="sidebar-header">
        <span className="overline">Models</span>
      </div>

      <div style={{ padding: 8 }}>
        <input
          ref={fileInputRef}
          type="file"
          accept=".glb,.gltf,.obj,.fbx,.stl"
          onChange={handleFileChange}
          style={{ display: "none" }}
          data-testid="file-input"
        />
        <button
          className="btn-primary"
          onClick={handleUploadClick}
          disabled={uploading}
          data-testid="upload-model-btn"
        >
          <Upload size={12} />
          {uploading ? "UPLOADING..." : "UPLOAD MODEL"}
        </button>
      </div>

      <div className="sidebar-content" data-testid="model-list">
        {models.length === 0 ? (
          <div style={{ padding: 16, textAlign: "center" }}>
            <p className="overline" style={{ marginBottom: 8 }}>No models yet</p>
            <p style={{ fontSize: 11, color: '#8A8A8A' }}>
              Upload a 3D model or drag & drop a file
            </p>
          </div>
        ) : (
          models.map((model) => (
            <div
              key={model.id}
              className={`model-item ${selectedModelId === model.id ? 'active' : ''}`}
              onClick={() => onSelectModel(model.id, model.format)}
              data-testid={`model-item-${model.id}`}
            >
              <Box size={16} color="#8A8A8A" />
              <div className="model-item-info">
                <div className="model-item-name" title={model.name}>
                  {model.name}
                </div>
                <div className="model-item-meta">
                  <span className={`format-badge ${model.format}`} style={{ marginRight: 6 }}>
                    {model.format}
                  </span>
                  {formatSize(model.file_size)}
                </div>
              </div>
              <button
                className="btn-delete"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(model.id);
                }}
                data-testid={`delete-model-${model.id}`}
                title="Delete model"
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))
        )}
      </div>

      <div style={{ padding: 8, borderTop: '1px solid #262626' }}>
        <div className="overline" style={{ marginBottom: 6 }}>Supported Formats</div>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {['GLB', 'GLTF', 'OBJ', 'FBX', 'STL'].map(fmt => (
            <span key={fmt} className={`format-badge ${fmt.toLowerCase()}`}>{fmt}</span>
          ))}
        </div>
      </div>
    </aside>
  );
}
