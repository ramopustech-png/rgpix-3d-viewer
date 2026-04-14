import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const ENV_PRESETS = [
  { value: "studio", label: "Studio" },
  { value: "sunset", label: "Sunset" },
  { value: "dawn", label: "Dawn" },
  { value: "night", label: "Night" },
  { value: "warehouse", label: "Warehouse" },
  { value: "forest", label: "Forest" },
  { value: "apartment", label: "Apartment" },
  { value: "city", label: "City" },
  { value: "park", label: "Park" },
  { value: "lobby", label: "Lobby" },
];

export default function LightingPanel({ settings, onUpdate }) {
  return (
    <div data-testid="lighting-panel">
      {/* Environment */}
      <div className="panel-section">
        <div className="overline" style={{ marginBottom: 8 }}>Environment</div>
        <Select
          value={settings.environmentPreset}
          onValueChange={(v) => onUpdate("environmentPreset", v)}
        >
          <SelectTrigger
            className="h-7 bg-[#050505] border-[#262626] text-xs text-white rounded-sm"
            data-testid="environment-preset-select"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-[#121212] border-[#262626]">
            {ENV_PRESETS.map((p) => (
              <SelectItem
                key={p.value}
                value={p.value}
                className="text-xs text-white focus:bg-[#1A1A1A] focus:text-white"
              >
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Ambient Light */}
      <div className="panel-section">
        <div className="overline" style={{ marginBottom: 8 }}>Ambient Light</div>
        <div className="panel-row" style={{ marginBottom: 6 }}>
          <span className="panel-label">Intensity</span>
          <span className="panel-value" data-testid="ambient-intensity-value">
            {settings.ambientIntensity.toFixed(2)}
          </span>
        </div>
        <Slider
          value={[settings.ambientIntensity]}
          onValueChange={([v]) => onUpdate("ambientIntensity", v)}
          min={0}
          max={2}
          step={0.05}
          className="[&_[role=slider]]:h-3 [&_[role=slider]]:w-3 [&_[role=slider]]:bg-[#0044FF] [&_[role=slider]]:border-0"
          data-testid="ambient-intensity-slider"
        />
      </div>

      {/* Directional Light */}
      <div className="panel-section">
        <div className="overline" style={{ marginBottom: 8 }}>Directional Light</div>
        <div className="panel-row" style={{ marginBottom: 6 }}>
          <span className="panel-label">Intensity</span>
          <span className="panel-value" data-testid="directional-intensity-value">
            {settings.directionalIntensity.toFixed(2)}
          </span>
        </div>
        <Slider
          value={[settings.directionalIntensity]}
          onValueChange={([v]) => onUpdate("directionalIntensity", v)}
          min={0}
          max={3}
          step={0.05}
          className="[&_[role=slider]]:h-3 [&_[role=slider]]:w-3 [&_[role=slider]]:bg-[#0044FF] [&_[role=slider]]:border-0"
          data-testid="directional-intensity-slider"
        />
        <div className="panel-row" style={{ marginTop: 8 }}>
          <span className="panel-label">Color</span>
          <input
            type="color"
            value={settings.directionalColor}
            onChange={(e) => onUpdate("directionalColor", e.target.value)}
            data-testid="directional-color-picker"
          />
        </div>
      </div>

      {/* Point Light */}
      <div className="panel-section">
        <div className="overline" style={{ marginBottom: 8 }}>Point Light</div>
        <div className="panel-row" style={{ marginBottom: 8 }}>
          <span className="panel-label">Enabled</span>
          <Switch
            checked={settings.pointLightEnabled}
            onCheckedChange={(v) => onUpdate("pointLightEnabled", v)}
            className="data-[state=checked]:bg-[#0044FF] h-4 w-8 [&>span]:h-3 [&>span]:w-3"
            data-testid="point-light-toggle"
          />
        </div>
        {settings.pointLightEnabled && (
          <>
            <div className="panel-row" style={{ marginBottom: 6 }}>
              <span className="panel-label">Intensity</span>
              <span className="panel-value" data-testid="point-intensity-value">
                {settings.pointLightIntensity.toFixed(2)}
              </span>
            </div>
            <Slider
              value={[settings.pointLightIntensity]}
              onValueChange={([v]) => onUpdate("pointLightIntensity", v)}
              min={0}
              max={3}
              step={0.05}
              className="[&_[role=slider]]:h-3 [&_[role=slider]]:w-3 [&_[role=slider]]:bg-[#0044FF] [&_[role=slider]]:border-0"
              data-testid="point-intensity-slider"
            />
            <div className="panel-row" style={{ marginTop: 8 }}>
              <span className="panel-label">Color</span>
              <input
                type="color"
                value={settings.pointLightColor}
                onChange={(e) => onUpdate("pointLightColor", e.target.value)}
                data-testid="point-color-picker"
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
