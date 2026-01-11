import React from 'react';
import { SegmentationControl } from '../SegmentationControl';

export const View3DControls: React.FC = () => {
  return (
    <div className="flex flex-col gap-4">
       <div className="bg-background/90 backdrop-blur p-4 rounded-lg shadow-lg border w-full">
            <h3 className="font-medium text-sm mb-2 text-muted-foreground">3D Overlays</h3>
            <SegmentationControl />
       </div>
    </div>
  );
};
