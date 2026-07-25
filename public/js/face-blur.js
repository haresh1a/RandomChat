/**
 * Lightweight GPU-Accelerated Privacy Blur Module
 * Uses zero-CPU CSS/Canvas filtering for 60 FPS ultra-smooth performance.
 */

export class FacePrivacyEngine {
    constructor(videoElement, canvasElement) {
        this.video = videoElement;
        this.canvas = canvasElement;
        this.ctx = canvasElement ? canvasElement.getContext("2d") : null;
        this.isBlurActive = true;
        this.animFrameId = null;
        this.canvasStream = null;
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
                // Apply filter directly to 2D context so canvas.captureStream() receives blurred pixels for WebRTC
                this.ctx.filter = this.isBlurActive ? "blur(22px)" : "none";
                this.ctx.drawImage(this.video, 0, 0, w, h);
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

