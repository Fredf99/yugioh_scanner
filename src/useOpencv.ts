import { useEffect, useState } from 'react';
import cvModule from '@techstark/opencv-js';

export function useOpenCV() {
  const [cv, setCv] = useState<typeof cvModule | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const loadCv = async () => {
      let loadedCv;
      
      if (cvModule instanceof Promise) {
        loadedCv = await cvModule;
      } else if (typeof (cvModule as any).Mat === 'function') {
        // WASM already initialized (e.g. component remounted after tab switch)
        loadedCv = cvModule;
      } else {
        await new Promise<void>((resolve) => {
          (cvModule as any).onRuntimeInitialized = () => resolve();
        });
        loadedCv = cvModule;
      }
      
      setCv(loadedCv);
      setIsLoaded(true);
    };

    loadCv();
  }, []);

  return { cv, isLoaded };
}