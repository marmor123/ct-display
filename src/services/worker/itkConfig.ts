// Initialize itk-wasm configuration
// This ensures that the library looks for pipelines in our static assets folder
// which we populated via vite-plugin-static-copy

import { setPipelinesBaseUrl } from 'itk-wasm';

// Point to the location where we copied `node_modules/itk-wasm/dist/pipeline`
const pipelinesUrl = '/itk/pipeline';

try {
  setPipelinesBaseUrl(pipelinesUrl);
  console.log(`[itkConfig] Pipelines URL set to: ${pipelinesUrl}`);
} catch (error) {
  console.error('[itkConfig] Failed to set pipelines URL:', error);
}

export const ITK_CONFIG = {
  pipelinesUrl
};
