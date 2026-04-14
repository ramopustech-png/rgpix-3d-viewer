import { Grid3x3, RotateCw, Box } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export default function Navbar({ selectedModel, settings, onToggleGrid, onToggleAutoRotate }) {
  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <nav className="navbar" data-testid="navbar">
      <div className="navbar-brand">
        <Box size={18} color="#0044FF" strokeWidth={2.5} />
        <span className="navbar-brand-text">
          <span className="navbar-brand-accent">RG</span>pix
          <span style={{ color: '#8A8A8A', fontWeight: 400, marginLeft: 4 }}>3D Viewer</span>
        </span>
      </div>

      <div className="navbar-center">
        {selectedModel && (
          <>
            <span style={{ fontSize: 12, color: '#ffffff' }} data-testid="selected-model-name">
              {selectedModel.name}
            </span>
            <span className={`format-badge ${selectedModel.format}`} data-testid="selected-model-format">
              {selectedModel.format}
            </span>
            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10, color: '#8A8A8A' }} data-testid="selected-model-size">
              {formatSize(selectedModel.file_size)}
            </span>
          </>
        )}
      </div>

      <TooltipProvider delayDuration={200}>
        <div className="navbar-controls">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                className={`btn-icon ${settings.showGrid ? 'active' : ''}`}
                onClick={onToggleGrid}
                data-testid="toggle-grid-btn"
              >
                <Grid3x3 size={14} />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              <p>{settings.showGrid ? 'Hide Grid' : 'Show Grid'}</p>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                className={`btn-icon ${settings.autoRotate ? 'active' : ''}`}
                onClick={onToggleAutoRotate}
                data-testid="toggle-auto-rotate-btn"
              >
                <RotateCw size={14} />
              </button>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              <p>{settings.autoRotate ? 'Stop Rotation' : 'Auto Rotate'}</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </TooltipProvider>
    </nav>
  );
}
