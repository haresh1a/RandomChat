import { describe, it, expect, beforeEach, vi } from "vitest";
import { FacePrivacyEngine } from "../public/js/face-blur.js";

describe("FacePrivacyEngine", () => {
    let mockVideo;
    let mockCanvas;
    let mockCtx;

    beforeEach(() => {
        mockCtx = {
            save: vi.fn(),
            restore: vi.fn(),
            drawImage: vi.fn(),
            beginPath: vi.fn(),
            ellipse: vi.fn(),
            clip: vi.fn(),
            stroke: vi.fn(),
            fillRect: vi.fn(),
            clearRect: vi.fn(),
            getImageData: vi.fn().mockReturnValue({ data: new Uint8ClampedArray(80 * 60 * 4) }),
            filter: "none"
        };

        mockCanvas = {
            getContext: vi.fn().mockReturnValue(mockCtx),
            width: 640,
            height: 480,
            style: {},
            captureStream: vi.fn().mockReturnValue({
                getVideoTracks: () => [{ enabled: true }]
            })
        };

        mockVideo = {
            readyState: 4,
            videoWidth: 640,
            videoHeight: 480
        };
    });

    it("initializes with blur active by default for privacy", () => {
        const engine = new FacePrivacyEngine(mockVideo, mockCanvas);
        expect(engine.isBlurActive).toBe(true);
    });

    it("toggles blur state correctly", () => {
        const engine = new FacePrivacyEngine(mockVideo, mockCanvas);
        expect(engine.isBlurActive).toBe(true);
        
        const newState = engine.toggleBlur();
        expect(newState).toBe(false);
        expect(engine.isBlurActive).toBe(false);

        const restoredState = engine.toggleBlur();
        expect(restoredState).toBe(true);
        expect(engine.isBlurActive).toBe(true);
    });

    it("returns canvas stream when requested", () => {
        const engine = new FacePrivacyEngine(mockVideo, mockCanvas);
        const stream = engine.getCanvasStream();
        expect(stream).toBeDefined();
        expect(mockCanvas.captureStream).toHaveBeenCalledWith(30);
    });

    it("updates target face box smoothly with lerp", () => {
        const engine = new FacePrivacyEngine(mockVideo, mockCanvas);
        const initialBox = { x: 100, y: 100, w: 200, h: 200 };
        engine.updateTargetFaceBox(initialBox);

        expect(engine.faceBox).toEqual(initialBox);

        const newTarget = { x: 200, y: 200, w: 200, h: 200 };
        engine.updateTargetFaceBox(newTarget);

        expect(engine.faceBox.x).toBeGreaterThan(100);
        expect(engine.faceBox.x).toBeLessThan(200);
    });
});
