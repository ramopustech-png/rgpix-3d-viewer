import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Play, Pause, Square } from "lucide-react";

export default function AnimationPanel({ animationState, onUpdate, hasModel }) {
  const hasAnimations = animationState.animations.length > 0;

  if (!hasModel) {
    return (
      <div className="panel-section" data-testid="animation-panel">
        <div style={{ padding: 16, textAlign: "center" }}>
          <p className="overline">No model loaded</p>
          <p style={{ fontSize: 11, color: '#8A8A8A', marginTop: 4 }}>
            Load a model to view animations
          </p>
        </div>
      </div>
    );
  }

  if (!hasAnimations) {
    return (
      <div className="panel-section" data-testid="animation-panel">
        <div style={{ padding: 16, textAlign: "center" }}>
          <p className="overline">No animations</p>
          <p style={{ fontSize: 11, color: '#8A8A8A', marginTop: 4 }}>
            This model has no embedded animations
          </p>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="animation-panel">
      {/* Animation selector */}
      <div className="panel-section">
        <div className="overline" style={{ marginBottom: 8 }}>Clip</div>
        <Select
          value={animationState.currentAnimation || ""}
          onValueChange={(v) => onUpdate({ currentAnimation: v })}
        >
          <SelectTrigger
            className="h-7 bg-[#050505] border-[#262626] text-xs text-white rounded-sm"
            data-testid="animation-select"
          >
            <SelectValue placeholder="Select animation" />
          </SelectTrigger>
          <SelectContent className="bg-[#121212] border-[#262626]">
            {animationState.animations.map((name) => (
              <SelectItem
                key={name}
                value={name}
                className="text-xs text-white focus:bg-[#1A1A1A] focus:text-white"
              >
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Playback controls */}
      <div className="panel-section">
        <div className="overline" style={{ marginBottom: 8 }}>Playback</div>
        <div className="animation-controls" style={{ marginBottom: 12 }}>
          <button
            className={`animation-btn ${animationState.isPlaying ? 'playing' : ''}`}
            onClick={() => onUpdate({ isPlaying: !animationState.isPlaying })}
            data-testid="animation-play-pause-btn"
            title={animationState.isPlaying ? "Pause" : "Play"}
          >
            {animationState.isPlaying ? <Pause size={14} /> : <Play size={14} />}
          </button>
          <button
            className="animation-btn"
            onClick={() => onUpdate({ isPlaying: false })}
            data-testid="animation-stop-btn"
            title="Stop"
          >
            <Square size={12} />
          </button>
        </div>

        {/* Speed */}
        <div className="panel-row" style={{ marginBottom: 6 }}>
          <span className="panel-label">Speed</span>
          <span className="panel-value" data-testid="animation-speed-value">
            {animationState.speed.toFixed(1)}x
          </span>
        </div>
        <Slider
          value={[animationState.speed]}
          onValueChange={([v]) => onUpdate({ speed: v })}
          min={0.1}
          max={3}
          step={0.1}
          className="[&_[role=slider]]:h-3 [&_[role=slider]]:w-3 [&_[role=slider]]:bg-[#0044FF] [&_[role=slider]]:border-0"
          data-testid="animation-speed-slider"
        />
      </div>
    </div>
  );
}
