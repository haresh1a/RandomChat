/**
 * Advanced AI-Powered Face Detection & Privacy Engine
 * Real-time face detection with MediaPipe Vision AI + Native FaceDetector + Algorithmic Fallback.
 * Blurs ONLY detected face regions while keeping background and camera feed crisp & visible.
 */

export class FacePrivacyEngine {
    constructor(videoElement, canvasElement) {
        this.video = videoElement;
        this.canvas = canvasElement;
        this.ctx = canvasElement ? canvasElement.getContext("2d") : null;
        this.isBlurActive = true; // Default AI Face Blur ON for privacy
        this.animFrameId = null;
        this.canvasStream = null;

        // Detector state & smooth tracking bounding box
        this.detectorReady = false;
        this.mediaPipeDetector = null;
        this.nativeDetector = null;
        
        // Smoothened face box: { x, y, w, h } — initialized with default center box for 100% immediate blur availability
        const initialWidth = videoElement?.videoWidth || 640;
        const initialHeight = videoElement?.videoHeight || 480;
        this.faceBox = {
            x: initialWidth * 0.3,
            y: initialHeight * 0.12,
            w: initialWidth * 0.4,
            h: initialHeight * 0.5
        };
        this.isDetecting = false;
        this.lastDetectionTime = 0;
        this.lastVideoTime = 0;

        // Offscreen canvas for fast pixelated face blur fallback & skin analysis
        this.faceOffscreenCanvas = typeof document !== "undefined" ? document.createElement("canvas") : null;
        this.faceOffscreenCtx = this.faceOffscreenCanvas ? this.faceOffscreenCanvas.getContext("2d") : null;

        // Initialize face detectors asynchronously
        if (typeof window !== "undefined") {
            this.initDetectors();
        }
    }

    async initDetectors() {
        // 1. Try Browser Native FaceDetector API (Shape Detection API)
        if ("FaceDetector" in window) {
            try {
                this.nativeDetector = new window.FaceDetector({ maxFaces: 4, fastMode: true });
                this.detectorReady = true;
                console.log("[FacePrivacyEngine] Native FaceDetector initialized.");
            } catch (e) {
                console.warn("[FacePrivacyEngine] Native FaceDetector error:", e);
            }
        }

        // 2. Try MediaPipe Tasks Vision AI FaceDetector (CDN)
        try {
            const vision = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14");
            const filesetResolver = await vision.FilesetResolver.forVisionTasks(
                "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
            );
            this.mediaPipeDetector = await vision.FaceDetector.createFromOptions(filesetResolver, {
                baseOptions: {
                    modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite",
                    delegate: "GPU"
                },
                runningMode: "VIDEO"
            });
            this.detectorReady = true;
            console.log("[FacePrivacyEngine] MediaPipe Vision AI FaceDetector ready.");
        } catch (err) {
            console.warn("[FacePrivacyEngine] MediaPipe load notice (using native/skin fallback):", err?.message || err);
        }
    }

    setBlurState(active) {
        this.isBlurActive = active;
    }

    toggleBlur() {
        this.isBlurActive = !this.isBlurActive;
        return this.isBlurActive;
    }

    getCanvasStream() {
        if (!this.canvasStream && this.canvas && typeof this.canvas.captureStream === "function") {
            this.canvasStream = this.canvas.captureStream(30);
        }
        return this.canvasStream;
    }

    // Detect face bounding box using available detectors
    async detectFace(timestamp) {
        if (!this.video || this.video.readyState < 2 || this.isDetecting) return;

        // Throttle heavy face detection calls to ~11 FPS (every ~90ms) to eliminate CPU lag
        const now = performance.now();
        if (now - (this.lastDetectCallTime || 0) < 90) return;
        this.lastDetectCallTime = now;

        this.isDetecting = true;

        let detectedBox = null;

        // Ensure strictly increasing timestamp for MediaPipe API
        const safeTimestamp = Math.max(now, (this.lastVideoTime || 0) + 1.0);
        this.lastVideoTime = safeTimestamp;

        try {
            // Method A: MediaPipe Tasks Vision AI
            if (this.mediaPipeDetector) {
                const result = this.mediaPipeDetector.detectForVideo(this.video, safeTimestamp);
                if (result && result.detections && result.detections.length > 0) {
                    let best = result.detections[0];
                    for (const det of result.detections) {
                        if (det.categories && det.categories[0] && det.categories[0].score > (best.categories[0]?.score || 0)) {
                            best = det;
                        }
                    }
                    const bbox = best.boundingBox;
                    if (bbox && bbox.width > 10 && bbox.height > 10) {
                        detectedBox = {
                            x: bbox.originX,
                            y: bbox.originY,
                            w: bbox.width,
                            h: bbox.height
                        };
                    }
                }
            }

            // Method B: Native FaceDetector API (fallback)
            if (!detectedBox && this.nativeDetector) {
                const faces = await this.nativeDetector.detect(this.video);
                if (faces && faces.length > 0) {
                    const bb = faces[0].boundingBox;
                    detectedBox = {
                        x: bb.x,
                        y: bb.y,
                        w: bb.width,
                        h: bb.height
                    };
                }
            }

            // Method C: Skin-Tone & Head Center Heuristic Fallback
            if (!detectedBox) {
                detectedBox = this.estimateFallbackFaceBox();
            }
        } catch (e) {
            console.debug("[FacePrivacyEngine] Detection frame skip:", e);
        } finally {
            this.isDetecting = false;
        }

        if (detectedBox) {
            this.lastDetectionTime = performance.now();
            this.updateTargetFaceBox(detectedBox);
        }
    }

    estimateFallbackFaceBox() {
        const vw = this.video?.videoWidth || 640;
        const vh = this.video?.videoHeight || 480;
        
        if (this.faceOffscreenCanvas && (this.faceOffscreenCanvas.width !== 80 || this.faceOffscreenCanvas.height !== 60)) {
            this.faceOffscreenCanvas.width = 80;
            this.faceOffscreenCanvas.height = 60;
        }
        
        try {
            if (this.faceOffscreenCtx && this.video) {
                this.faceOffscreenCtx.drawImage(this.video, 0, 0, 80, 60);
                const imgData = this.faceOffscreenCtx.getImageData(0, 0, 80, 60).data;
                let sumX = 0, sumY = 0, count = 0;

                for (let y = 5; y < 42; y++) {
                    for (let x = 10; x < 70; x++) {
                        const idx = (y * 80 + x) * 4;
                        const r = imgData[idx];
                        const g = imgData[idx + 1];
                        const b = imgData[idx + 2];
                        
                        if (r > 60 && g > 35 && b > 20 && r > g && r > b && (r - g) > 10) {
                            sumX += x;
                            sumY += y;
                            count++;
                        }
                    }
                }

                if (count > 20) {
                    const avgX = (sumX / count) / 80 * vw;
                    const avgY = (sumY / count) / 60 * vh;
                    const boxW = vw * 0.35;
                    const boxH = vh * 0.45;
                    return {
                        x: Math.max(0, avgX - boxW / 2),
                        y: Math.max(0, avgY - boxH / 2),
                        w: boxW,
                        h: boxH
                    };
                }
            }
        } catch (e) {}

        return {
            x: vw * 0.3,
            y: vh * 0.12,
            w: vw * 0.4,
            h: vh * 0.5
        };
    }

    updateTargetFaceBox(target) {
        if (!this.faceBox) {
            this.faceBox = { ...target };
        } else {
            const lerpFactor = 0.35;
            this.faceBox.x += (target.x - this.faceBox.x) * lerpFactor;
            this.faceBox.y += (target.y - this.faceBox.y) * lerpFactor;
            this.faceBox.w += (target.w - this.faceBox.w) * lerpFactor;
            this.faceBox.h += (target.h - this.faceBox.h) * lerpFactor;
        }
    }

    startProcessing() {
        const drawLoop = (timestamp) => {
            const videoTrack = this.video?.srcObject?.getVideoTracks?.()?.[0];
            const isTrackEnabled = videoTrack ? videoTrack.enabled : true;

            if (this.video && isTrackEnabled && this.video.readyState >= 2 && this.ctx) {
                const w = this.video.videoWidth || 640;
                const h = this.video.videoHeight || 480;

                if (this.canvas.width !== w || this.canvas.height !== h) {
                    this.canvas.width = w;
                    this.canvas.height = h;
                }

                // Detect face asynchronously
                this.detectFace(timestamp || performance.now());

                // 1. Draw camera feed mirrored horizontally (like looking into a mirror)
                this.ctx.save();
                this.ctx.translate(w, 0);
                this.ctx.scale(-1, 1);
                this.ctx.drawImage(this.video, 0, 0, w, h);
                this.ctx.restore();

                // 2. Blur ONLY the face bounding box when active
                if (this.isBlurActive && this.faceBox) {
                    const fb = this.faceBox;

                    // In horizontally mirrored coordinates:
                    const cx = w - (fb.x + fb.w / 2);
                    const cy = fb.y + fb.h / 2;
                    const rx = Math.max(20, (fb.w / 2) * 1.25);
                    const ry = Math.max(25, (fb.h / 2) * 1.35);

                    // Clip elliptical face area
                    this.ctx.save();
                    this.ctx.beginPath();
                    this.ctx.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI);
                    this.ctx.clip();

                    let filterApplied = false;
                    try {
                        this.ctx.filter = "blur(26px) brightness(95%)";
                        this.ctx.save();
                        this.ctx.translate(w, 0);
                        this.ctx.scale(-1, 1);
                        this.ctx.drawImage(this.video, 0, 0, w, h);
                        this.ctx.restore();
                        filterApplied = true;
                    } catch (e) {
                        filterApplied = false;
                    }

                    if (!filterApplied) {
                        const origCropX = Math.max(0, fb.x);
                        const origCropY = Math.max(0, cy - ry);
                        const cropW = Math.min(w - origCropX, rx * 2);
                        const cropH = Math.min(h - origCropY, ry * 2);

                        if (cropW > 0 && cropH > 0) {
                            if (this.faceOffscreenCanvas && (this.faceOffscreenCanvas.width !== 16 || this.faceOffscreenCanvas.height !== 16)) {
                                this.faceOffscreenCanvas.width = 16;
                                this.faceOffscreenCanvas.height = 16;
                            }
                            if (this.faceOffscreenCtx) {
                                this.faceOffscreenCtx.save();
                                this.faceOffscreenCtx.translate(16, 0);
                                this.faceOffscreenCtx.scale(-1, 1);
                                this.faceOffscreenCtx.drawImage(this.video, origCropX, origCropY, cropW, cropH, 0, 0, 16, 16);
                                this.faceOffscreenCtx.restore();

                                const drawX = Math.max(0, cx - rx);
                                const drawY = Math.max(0, cy - ry);
                                this.ctx.imageSmoothingEnabled = true;
                                this.ctx.drawImage(this.faceOffscreenCanvas, 0, 0, 16, 16, drawX, drawY, cropW, cropH);
                            }
                        }
                    }

                    this.ctx.restore();

                    // 3. Glowing AI Face Privacy ring overlay
                    this.ctx.save();
                    this.ctx.beginPath();
                    this.ctx.ellipse(cx, cy, rx, ry, 0, 0, 2 * Math.PI);
                    this.ctx.strokeStyle = "rgba(99, 102, 241, 0.6)";
                    this.ctx.lineWidth = 2.5;
                    this.ctx.shadowColor = "rgba(99, 102, 241, 0.8)";
                    this.ctx.shadowBlur = 10;
                    this.ctx.stroke();
                    this.ctx.restore();
                }
            } else if (this.canvas && this.ctx) {
                const w = this.canvas.width || 300;
                const h = this.canvas.height || 225;
                this.ctx.fillStyle = "#0f172a";
                this.ctx.fillRect(0, 0, w, h);
                this.ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
                this.ctx.font = "14px sans-serif";
                this.ctx.textAlign = "center";
                this.ctx.fillText(!isTrackEnabled ? "📷 Camera Muted" : "Connecting Camera...", w / 2, h / 2);
            }

            this.animFrameId = requestAnimationFrame(drawLoop);
        };

        drawLoop();
    }

    stopProcessing() {
        if (this.animFrameId) {
            cancelAnimationFrame(this.animFrameId);
            this.animFrameId = null;
        }
        if (this.ctx && this.canvas) {
            this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        }
    }
}

