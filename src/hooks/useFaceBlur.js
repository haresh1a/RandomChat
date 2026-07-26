import { useState, useEffect, useRef, useCallback } from "react";
import { FacePrivacyEngine } from "../../public/js/face-blur.js";

export function useFaceBlur(videoRef, canvasRef) {
  const [isBlurActive, setIsBlurActive] = useState(true);
  const privacyEngineRef = useRef(null);

  useEffect(() => {
    if (!videoRef.current || !canvasRef.current) return;

    const engine = new FacePrivacyEngine(videoRef.current, canvasRef.current);
    engine.setBlurState(isBlurActive);
    engine.startProcessing();
    privacyEngineRef.current = engine;

    return () => {
      engine.stopProcessing();
      privacyEngineRef.current = null;
    };
  }, [videoRef, canvasRef]);

  const toggleBlur = useCallback(() => {
    if (privacyEngineRef.current) {
      const newState = privacyEngineRef.current.toggleBlur();
      setIsBlurActive(newState);
      return newState;
    } else {
      setIsBlurActive((prev) => !prev);
      return !isBlurActive;
    }
  }, [isBlurActive]);

  const getCanvasStream = useCallback(() => {
    if (privacyEngineRef.current) {
      return privacyEngineRef.current.getCanvasStream();
    }
    return null;
  }, []);

  return {
    isBlurActive,
    toggleBlur,
    getCanvasStream,
    privacyEngineRef
  };
}
