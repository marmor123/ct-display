import React from 'react';
import { ViewportControls } from '../ViewportControls';

export const SliceControls: React.FC = () => {
  return (
    <div className="flex flex-col gap-4">
       <div className="bg-background/90 backdrop-blur p-1 rounded-lg shadow-lg border w-full">
            <ViewportControls />
       </div>
    </div>
  );
};
