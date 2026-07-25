/**
 * RandomConnect AI Face Detection & Privacy Blur Module
 * Runs silent, real-time face detection on local camera canvas stream.
 * Automatically blurs face region without showing visible bounding box markers to user.
 */

export class FacePrivacyEngine {
    constructor(videoElement, canvasElement) {
        this.video = videoElement;
        this.canvas = canvasElement;
        this.ctx = canvasElement.getContext("2d");
        this.isBlurActive = true;
        this.faceDetection = null;
        this.lastDetections = [];
        this.animFrameId = null;

        this.initMediaPipe();
    }

    initMediaPipe() {
        if (typeof window.FaceDetection !== "undefined") {
            this.faceDetection = new window.FaceDetection({
                locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/face_detection/${file}`
            });

            this.faceDetection.setOptions({
                model: "short",
                minDetectionConfidence: 0.5
            });

            this.faceDetection.onResults((results) => {
                this.lastDetections = results.detections || [];
            });
        }
    }

    setBlurState(active) {
        this.isBlurActive = active;
    }

    toggleBlur() {
        this.isBlurActive = !this.isBlurActive;
        return this.isBlurActive;
    }

    startProcessing() {
        const renderLoop = async () => {
            if (this.video.readyState >= 2) {
                this.canvas.width = this.video.videoWidth || 640;
                this.canvas.height = this.video.videoHeight || 480;

                // Send frame to MediaPipe detector
                if (this.faceDetection && this.isBlurActive) {
                    try {
                        await this.faceDetection.send({ image: this.video });
                    } catch (e) {}
                }

                // 1. Draw raw video frame to canvas
                this.ctx.save();
                this.ctx.filter = "none";
                this.ctx.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height);

                // 2. If Privacy Blur is Active, apply Gaussian blur over detected face region
                if (this.isBlurActive) {
                    if (this.lastDetections.length > 0) {
                        this.lastDetections.forEach((detection) => {
                            const box = detection.boundingBox;
                            const x = Math.max(0, box.xCenter * this.canvas.width - (box.width * this.canvas.width) / 2);
                            const y = Math.max(0, box.yCenter * this.canvas.height - (box.height * this.canvas.height) / 2);
                            const w = box.width * this.canvas.width;
                            const h = box.height * this.canvas.height;

                            // Apply heavy blur over face bounding box region (invisible box, just blurred area)
                            this.ctx.save();
                            this.ctx.beginPath();
                            this.ctx.ellipse(x + w / 2, y + h / 2, w / 1.5, h / 1.4, 0, 0, 2 * Math.PI);
                            this.ctx.clip();
                            this.ctx.filter = "blur(28px)";
                            this.ctx.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height);
                            this.ctx.restore();
                        });
                    } else {
                        // Fallback: If face not yet detected in frame, apply soft center blur
                        this.ctx.save();
                        this.ctx.beginPath();
                        this.ctx.ellipse(this.canvas.width / 2, this.canvas.height / 2.2, this.canvas.width / 3.5, this.canvas.height / 3, 0, 0, 2 * Math.PI);
                        this.ctx.clip();
                        this.ctx.filter = "blur(24px)";
                        this.ctx.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height);
                        this.ctx.restore();
                    }
                }

                this.ctx.restore();
            }

            this.animFrameId = requestAnimationFrame(renderLoop);
        };

        renderLoop();
    }

    stopProcessing() {
        if (this.animFrameId) {
            cancelAnimationFrame(this.animFrameId);
            this.animFrameId = null;
        }
    }
}
