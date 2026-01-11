export const checkEnvironment = () => {
  return {
    isSecureContext: window.isSecureContext,
    crossOriginIsolated: window.crossOriginIsolated,
    userAgent: navigator.userAgent
  };
};

export const isWebGLEnabled = () => {
    try {
        const canvas = document.createElement('canvas');
        return !!(window.WebGLRenderingContext && 
            (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')));
    } catch (e) {
        return false;
    }
};
