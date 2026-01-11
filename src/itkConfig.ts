
const itkConfig = {
  pipelineWorkerUrl: '/itk/pipeline/web-workers/bundles/itk-wasm-pipeline.worker.js',
  imageIOUrl: '/itk/pipelines',
  pipelinesUrl: '/itk/pipelines',
};

// @ts-ignore
window.itkConfig = itkConfig;

export default itkConfig;
