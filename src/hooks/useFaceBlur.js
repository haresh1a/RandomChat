import { useState, useEffect, useRef, useCallback } from "react";
import { FacePrivacyEngine } from "../../public/js/face-blur.js";

export function useFaceBlur(videoRef, canvasRef) {
  const [isBlurActive, setIsBlurActive] = useState(true);
  const privacyEngineRef = useRef(null);
  const isBlurActiveRef = useRef(isBlurActive);

  // Sync isBlurActiveRef and notify running engine
  useEffect(() => {
    isBlurActiveRef.current = isBlurActive;
    if (privacyEngineRef.current) {
      privacyEngineRef.current.setBlurState(isBlurActive);
    }
  }, [isBlurActive]);

  // Dynamically initialize / cleanup FacePrivacyEngine when DOM refs become available
  useEffect(() => {
    let checkInterval = null;

    const startEngineIfReady = () => {
      const videoEl = videoRef.current;
      const canvasEl = canvasRef.current;

      if (videoEl && canvasEl) {
        if (!privacyEngineRef.current) {
          const engine = new FacePrivacyEngine(videoEl, canvasEl);
          engine.setBlurState(isBlurActiveRef.current);
          engine.startProcessing();
          privacyEngineRef.current = engine;
        }
      } else if (privacyEngineRef.current) {
        privacyEngineRef.current.stopProcessing();
        privacyEngineRef.current = null;
      }
    };

    checkInterval = setInterval(startEngineIfReady, 250);
    startEngineIfReady();

    return () => {
      if (checkInterval) clearInterval(checkInterval);
      if (privacyEngineRef.current) {
        privacyEngineRef.current.stopProcessing();
        privacyEngineRef.current = null;
      }
    };
  }, [videoRef, canvasRef]);

  const toggleBlur = useCallback(() => {
    const nextState = !isBlurActiveRef.current;
    setIsBlurActive(nextState);
    if (privacyEngineRef.current) {
      privacyEngineRef.current.setBlurState(nextState);
    }
    return nextState;
  }, []);

  const getCanvasStream = useCallback(() => {
    if (privacyEngineRef.current) {
      return privacyEngineRef.current.getCanvasStream();
    }
    if (canvasRef.current && typeof canvasRef.current.captureStream === "function") {
      return canvasRef.current.captureStream(30);
    }
    return null;
  }, [canvasRef]);

  return {
    isBlurActive,
    toggleBlur,
    getCanvasStream,
    privacyEngineRef
  };
}

