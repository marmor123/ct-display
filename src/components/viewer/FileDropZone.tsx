import { useState, useCallback, useEffect } from 'react';
import { UploadCloud } from 'lucide-react';
import { cn } from '../../utils/cn';
import { loadVolume } from '../../services/volumeLoader';

export function FileDropZone() {
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    let dragCounter = 0;

    const handleDragEnter = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounter++;
      
      // Check if dragging files
      if (e.dataTransfer?.types?.includes('Files')) {
        setIsDragging(true);
      }
    };

    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounter--;
      
      if (dragCounter === 0) {
        setIsDragging(false);
      }
    };

    const handleDragOver = (e: DragEvent) => {
      // Essential to prevent browser opening the file
      e.preventDefault();
      e.stopPropagation();
    };

    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      dragCounter = 0;
      setIsDragging(false);
    };

    window.addEventListener('dragenter', handleDragEnter);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('drop', handleDrop);

    return () => {
      window.removeEventListener('dragenter', handleDragEnter);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('drop', handleDrop);
    };
  }, []);

  const onDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    console.log('[FileDropZone] Files dropped:', e.dataTransfer.files.length);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      try {
        await loadVolume(e.dataTransfer.files);
      } catch (err) {
        console.error('[FileDropZone] Error invoking loadVolume:', err);
      }
    }
  }, []);

  const onFileInputChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      try {
        await loadVolume(e.target.files);
      } catch (err) {
        console.error('[FileDropZone] Error loading from input:', err);
      }
    }
  }, []);

  return (
    <div
      onDrop={onDrop}
      onDragOver={(e) => e.preventDefault()}
      className={cn(
        "absolute inset-0 z-50 flex items-center justify-center transition-all bg-background/80 backdrop-blur-sm",
        isDragging ? "opacity-100" : "opacity-0 pointer-events-none"
      )}
    >
      <input
        type="file"
        id="file-upload-input"
        data-testid="file-upload-input"
        className="hidden"
        onChange={onFileInputChange}
        multiple
      />
      <div className="bg-card border-2 border-dashed border-primary rounded-lg p-10 flex flex-col items-center shadow-lg transition-transform scale-100 pointer-events-none">
        <UploadCloud className="w-16 h-16 text-primary mb-4" />
        <h3 className="text-2xl font-bold mb-2">Drop CT Scan Here</h3>
        <p className="text-muted-foreground">Supports .nii.gz, .nii, or DICOM folder</p>
      </div>
    </div>
  );
}
