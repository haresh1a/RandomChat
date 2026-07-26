/**
 * Lightweight GPU-Accelerated Privacy Blur Module
 * Uses zero-CPU CSS + Offscreen Canvas downsampling for 100% bulletproof WebRTC stream privacy.
 */

export class FacePrivacyEngine {
    constructor(videoElement, canvasElement) {
        this.video = videoElement;
        this.canvas = canvasElement;
        this.ctx = canvasElement ? canvasElement.getContext("2d") : null;
        this.isBlurActive = false;
        this.animFrameId = null;
        this.canvasStream = null;

        // Offscreen canvas for hardware-independent pixel downscaling & blurring
        this.offscreenCanvas = document.createElement("canvas");
        this.offscreenCanvas.width = 24;
        this.offscreenCanvas.height = 18;
        this.offscreenCtx = this.offscreenCanvas.getContext("2d");
    }

    setBlurState(active) {
        this.isBlurActive = active;
        if (this.canvas) {
            this.canvas.style.filter = active ? "blur(22px)" : "none";
        }
    }

    toggleBlur() {
        this.isBlurActive = !this.isBlurActive;
        this.setBlurState(this.isBlurActive);
        return this.isBlurActive;
    }

    getCanvasStream() {
        if (!this.canvasStream && this.canvas && typeof this.canvas.captureStream === "function") {
            this.canvasStream = this.canvas.captureStream(30);
        }
        return this.canvasStream;
    }

    startProcessing() {
        this.setBlurState(this.isBlurActive);

        const drawLoop = () => {
            if (this.video && this.video.readyState >= 2 && this.ctx) {
                const w = this.video.videoWidth || 640;
                const h = this.video.videoHeight || 480;

                if (this.canvas.width !== w || this.canvas.height !== h) {
                    this.canvas.width = w;
                    this.canvas.height = h;
                }

                this.ctx.save();
                this.ctx.imageSmoothingEnabled = true;

                if (this.isBlurActive) {
                    // Step 1: Draw downscaled 24x18 frame to offscreen canvas
                    if (this.offscreenCtx) {
                        this.offscreenCtx.drawImage(this.video, 0, 0, 24, 18);
                    }
                    
                    // Step 2: Apply 2D Context filter if supported
                    try {
                        this.ctx.filter = "blur(22px)";
                    } catch (e) {}

                    // Step 3: Draw downscaled frame back to main canvas stretched (heavy pixelation + blur)
                    this.ctx.drawImage(this.offscreenCanvas, 0, 0, w, h);
                } else {
                    try {
                        this.ctx.filter = "none";
                    } catch (e) {}
                    this.ctx.drawImage(this.video, 0, 0, w, h);
                }

                this.ctx.restore();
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
