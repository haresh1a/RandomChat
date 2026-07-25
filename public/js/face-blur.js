/**
 * Lightweight GPU-Accelerated Privacy Blur Module
 * Uses zero-CPU CSS/Canvas filtering for 60 FPS ultra-smooth performance.
 */

export class FacePrivacyEngine {
    constructor(videoElement, canvasElement) {
        this.video = videoElement;
        this.canvas = canvasElement;
        this.ctx = canvasElement.getContext("2d");
        this.isBlurActive = true;
        this.animFrameId = null;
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

    startProcessing() {
        this.setBlurState(this.isBlurActive);

        const drawLoop = () => {
            if (this.video && this.video.readyState >= 2) {
                this.canvas.width = this.video.videoWidth || 640;
                this.canvas.height = this.video.videoHeight || 480;

                this.ctx.save();
                this.ctx.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height);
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
    }
}
