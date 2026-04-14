import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";

export default function MaterialPanel({ settings, onUpdate }) {
  return (
    <div data-testid="material-panel">
      {/* Wireframe */}
      <div className="panel-section">
        <div className="panel-row">
          <span className="panel-label">Wireframe</span>
          <Switch
            checked={settings.wireframe}
            onCheckedChange={(v) => onUpdate("wireframe", v)}
            className="data-[state=checked]:bg-[#0044FF] h-4 w-8 [&>span]:h-3 [&>span]:w-3"
            data-testid="wireframe-toggle"
          />
        </div>
      </div>

      {/* Override Material */}
      <div className="panel-section">
        <div className="panel-row" style={{ marginBottom: 8 }}>
          <span className="panel-label">Override Material</span>
          <Switch
            checked={settings.overrideMaterial}
            onCheckedChange={(v) => onUpdate("overrideMaterial", v)}
            className="data-[state=checked]:bg-[#0044FF] h-4 w-8 [&>span]:h-3 [&>span]:w-3"
            data-testid="override-material-toggle"
          />
        </div>

        {settings.overrideMaterial && (
          <>
            {/* Color */}
            <div className="panel-row" style={{ marginBottom: 10 }}>
              <span className="panel-label">Color</span>
              <input
                type="color"
                value={settings.materialColor}
                onChange={(e) => onUpdate("materialColor", e.target.value)}
                data-testid="material-color-picker"
              />
            </div>

            {/* Roughness */}
            <div style={{ marginBottom: 10 }}>
              <div className="panel-row" style={{ marginBottom: 6 }}>
                <span className="panel-label">Roughness</span>
                <span className="panel-value" data-testid="roughness-value">
                  {settings.roughness.toFixed(2)}
                </span>
              </div>
              <Slider
                value={[settings.roughness]}
                onValueChange={([v]) => onUpdate("roughness", v)}
                min={0}
                max={1}
                step={0.01}
                className="[&_[role=slider]]:h-3 [&_[role=slider]]:w-3 [&_[role=slider]]:bg-[#0044FF] [&_[role=slider]]:border-0"
                data-testid="roughness-slider"
              />
            </div>

            {/* Metalness */}
            <div style={{ marginBottom: 10 }}>
              <div className="panel-row" style={{ marginBottom: 6 }}>
                <span className="panel-label">Metalness</span>
                <span className="panel-value" data-testid="metalness-value">
                  {settings.metalness.toFixed(2)}
                </span>
              </div>
              <Slider
                value={[settings.metalness]}
                onValueChange={([v]) => onUpdate("metalness", v)}
                min={0}
                max={1}
                step={0.01}
                className="[&_[role=slider]]:h-3 [&_[role=slider]]:w-3 [&_[role=slider]]:bg-[#0044FF] [&_[role=slider]]:border-0"
                data-testid="metalness-slider"
              />
            </div>

            {/* Opacity */}
            <div>
              <div className="panel-row" style={{ marginBottom: 6 }}>
                <span className="panel-label">Opacity</span>
                <span className="panel-value" data-testid="opacity-value">
                  {settings.opacity.toFixed(2)}
                </span>
              </div>
              <Slider
                value={[settings.opacity]}
                onValueChange={([v]) => onUpdate("opacity", v)}
                min={0}
                max={1}
                step={0.01}
                className="[&_[role=slider]]:h-3 [&_[role=slider]]:w-3 [&_[role=slider]]:bg-[#0044FF] [&_[role=slider]]:border-0"
                data-testid="opacity-slider"
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
