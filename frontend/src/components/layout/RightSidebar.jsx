import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import LightingPanel from "@/components/panels/LightingPanel";
import MaterialPanel from "@/components/panels/MaterialPanel";
import AnimationPanel from "@/components/panels/AnimationPanel";
import { Sun, Palette, Play } from "lucide-react";

export default function RightSidebar({ settings, onUpdateSetting, modelInfo, animationState, onUpdateAnimation, hasModel }) {
  const formatNumber = (n) => {
    if (!n) return "0";
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
    if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
    return n.toString();
  };

  return (
    <aside className="right-sidebar" data-testid="right-sidebar">
      <div className="sidebar-header">
        <span className="overline">Properties</span>
      </div>

      <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <Tabs defaultValue="lighting" className="flex flex-col flex-1 overflow-hidden">
          <TabsList
            className="w-full rounded-none bg-[#0a0a0a] border-b border-[#262626] h-8 p-0"
            data-testid="property-tabs"
          >
            <TabsTrigger
              value="lighting"
              className="flex-1 rounded-none h-8 text-[11px] font-mono tracking-wider uppercase data-[state=active]:bg-[#121212] data-[state=active]:text-white data-[state=active]:shadow-none text-[#8A8A8A] gap-1.5"
              data-testid="lighting-tab"
            >
              <Sun size={12} />
              Light
            </TabsTrigger>
            <TabsTrigger
              value="material"
              className="flex-1 rounded-none h-8 text-[11px] font-mono tracking-wider uppercase data-[state=active]:bg-[#121212] data-[state=active]:text-white data-[state=active]:shadow-none text-[#8A8A8A] gap-1.5"
              data-testid="material-tab"
            >
              <Palette size={12} />
              Material
            </TabsTrigger>
            <TabsTrigger
              value="animation"
              className="flex-1 rounded-none h-8 text-[11px] font-mono tracking-wider uppercase data-[state=active]:bg-[#121212] data-[state=active]:text-white data-[state=active]:shadow-none text-[#8A8A8A] gap-1.5"
              data-testid="animation-tab"
            >
              <Play size={12} />
              Anim
            </TabsTrigger>
          </TabsList>

          <div className="flex-1 overflow-y-auto">
            <TabsContent value="lighting" className="mt-0">
              <LightingPanel settings={settings} onUpdate={onUpdateSetting} />
            </TabsContent>
            <TabsContent value="material" className="mt-0">
              <MaterialPanel settings={settings} onUpdate={onUpdateSetting} />
            </TabsContent>
            <TabsContent value="animation" className="mt-0">
              <AnimationPanel
                animationState={animationState}
                onUpdate={onUpdateAnimation}
                hasModel={hasModel}
              />
            </TabsContent>
          </div>
        </Tabs>
      </div>

      {/* Model Info */}
      {modelInfo && (
        <div className="model-info-section" data-testid="model-info-section">
          <div className="overline" style={{ marginBottom: 8 }}>Model Info</div>
          <div className="info-grid">
            <div className="info-item">
              <span className="info-label">Vertices</span>
              <span className="info-value" data-testid="info-vertices">{formatNumber(modelInfo.vertices)}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Faces</span>
              <span className="info-value" data-testid="info-faces">{formatNumber(modelInfo.faces)}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Objects</span>
              <span className="info-value" data-testid="info-objects">{formatNumber(modelInfo.meshCount)}</span>
            </div>
            <div className="info-item">
              <span className="info-label">Animations</span>
              <span className="info-value" data-testid="info-animations">{modelInfo.animationCount || 0}</span>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
