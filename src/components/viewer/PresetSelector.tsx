import React from 'react';
import { PRESETS } from '../../constants/presets';
import { useViewerStore } from '../../store/viewerStore';
import { Button } from '../ui/button';

export const PresetSelector: React.FC = () => {
  const activeTab = useViewerStore(state => state.activeTab);
  const activePresetId = useViewerStore(state => state.viewStates[activeTab]?.activePresetId);
  const primaryVolume = useViewerStore(state => state.primaryVolume);
  const setTabPreset = useViewerStore(state => state.setTabPreset);

  const handleSelect = (presetId: string) => {
    setTabPreset(activeTab, presetId);
  };

  if (!primaryVolume) return null;

  return (
    <div className="bg-background/90 backdrop-blur p-4 rounded-lg shadow-lg border w-full">
      <h3 className="font-medium text-sm mb-3">Transfer Function</h3>
      <div className="grid grid-cols-2 gap-2">
        {PRESETS.map(preset => (
          <Button
            key={preset.id}
            variant={activePresetId === preset.id ? "default" : "outline"}
            size="sm"
            className="text-xs h-8"
            onClick={() => handleSelect(preset.id)}
          >
            {preset.name}
          </Button>
        ))}
      </div>
    </div>
  );
};
