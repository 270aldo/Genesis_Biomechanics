// ============================================
// GENESIS BIOMECHANICS - POSE DETECTOR
// MediaPipe Tasks Vision integration for real-time pose estimation
// ============================================

import {
  PoseLandmarker,
  FilesetResolver,
  DrawingUtils,
  PoseLandmarkerResult,
} from '@mediapipe/tasks-vision';
import type { PoseLandmark, PoseFrame, PoseSequence } from '../../types';
import { config } from '../../config';

// MediaPipe landmark indices for key joints
export const LANDMARK_INDICES = {
  NOSE: 0,
  LEFT_SHOULDER: 11,
  RIGHT_SHOULDER: 12,
  LEFT_ELBOW: 13,
  RIGHT_ELBOW: 14,
  LEFT_WRIST: 15,
  RIGHT_WRIST: 16,
  LEFT_HIP: 23,
  RIGHT_HIP: 24,
  LEFT_KNEE: 25,
  RIGHT_KNEE: 26,
  LEFT_ANKLE: 27,
  RIGHT_ANKLE: 28,
} as const;

export type LandmarkName = keyof typeof LANDMARK_INDICES;

class PoseDetector {
  private landmarker: PoseLandmarker | null = null;
  private isInitialized: boolean = false;
  private isInitializing: boolean = false;
  private drawingUtils: DrawingUtils | null = null;

  /**
   * Initialize the MediaPipe PoseLandmarker
   */
  async initialize(): Promise<void> {
    if (this.isInitialized || this.isInitializing) return;

    this.isInitializing = true;

    try {
      console.log('[PoseDetector] Initializing MediaPipe...');

      // Load WASM files
      const vision = await FilesetResolver.forVisionTasks(config.mediaPipe.wasmPath);

      // Create PoseLandmarker
      this.landmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: config.mediaPipe.modelPath,
          delegate: 'GPU', // Use GPU acceleration if available
        },
        runningMode: 'VIDEO',
        numPoses: config.mediaPipe.numPoses,
        minPoseDetectionConfidence: config.mediaPipe.minDetectionConfidence,
        minTrackingConfidence: config.mediaPipe.minTrackingConfidence,
      });

      this.isInitialized = true;
      console.log('[PoseDetector] MediaPipe initialized successfully');
    } catch (error) {
      console.error('[PoseDetector] Failed to initialize:', error);
      throw error;
    } finally {
      this.isInitializing = false;
    }
  }

  /**
   * Check if detector is ready
   */
  isReady(): boolean {
    return this.isInitialized && this.landmarker !== null;
  }

  /**
   * Detect pose in a video frame
   */
  detectForVideo(
    videoElement: HTMLVideoElement,
    timestamp: number
  ): PoseLandmarkerResult | null {
    if (!this.landmarker) {
      console.warn('[PoseDetector] Not initialized');
      return null;
    }

    try {
      return this.landmarker.detectForVideo(videoElement, timestamp);
    } catch (error) {
      console.error('[PoseDetector] Detection error:', error);
      return null;
    }
  }

  /**
   * Detect pose in a single image
   */
  detectForImage(imageElement: HTMLImageElement): PoseLandmarkerResult | null {
    if (!this.landmarker) {
      console.warn('[PoseDetector] Not initialized');
      return null;
    }

    try {
      // Switch to IMAGE mode temporarily
      this.landmarker.setOptions({ runningMode: 'IMAGE' });
      const result = this.landmarker.detect(imageElement);
      // Switch back to VIDEO mode
      this.landmarker.setOptions({ runningMode: 'VIDEO' });
      return result;
    } catch (error) {
      console.error('[PoseDetector] Detection error:', error);
      return null;
    }
  }

  /**
   * Convert MediaPipe result to our PoseFrame format
   */
  toFrame(result: PoseLandmarkerResult, timestamp: number): PoseFrame | null {
    if (!result.landmarks || result.landmarks.length === 0) {
      return null;
    }

    // Get the first detected pose
    const landmarks = result.landmarks[0];

    return {
      timestamp,
      landmarks: landmarks.map((lm) => ({
        x: lm.x,
        y: lm.y,
        z: lm.z,
        visibility: lm.visibility,
      })),
    };
  }

  /**
   * Process video and extract pose sequence
   */
  async processVideo(
    videoElement: HTMLVideoElement,
    onProgress?: (progress: number) => void
  ): Promise<PoseSequence> {
    if (!this.isReady()) {
      await this.initialize();
    }

    const frames: PoseFrame[] = [];
    const duration = videoElement.duration;
    const fps = 30;
    const frameInterval = 1000 / fps;
    let currentTime = 0;

    return new Promise((resolve) => {
      const processFrame = () => {
        if (currentTime >= duration * 1000) {
          resolve({
            frames,
            duration,
            fps,
          });
          return;
        }

        videoElement.currentTime = currentTime / 1000;

        videoElement.onseeked = () => {
          const result = this.detectForVideo(videoElement, currentTime);

          if (result) {
            const frame = this.toFrame(result, currentTime);
            if (frame) {
              frames.push(frame);
            }
          }

          // Report progress
          if (onProgress) {
            onProgress((currentTime / (duration * 1000)) * 100);
          }

          currentTime += frameInterval;
          requestAnimationFrame(processFrame);
        };
      };

      processFrame();
    });
  }

  /**
   * Calculate angle between three landmarks
   */
  calculateAngle(
    landmarks: PoseLandmark[],
    point1: LandmarkName,
    point2: LandmarkName,
    point3: LandmarkName
  ): number {
    const p1 = landmarks[LANDMARK_INDICES[point1]];
    const p2 = landmarks[LANDMARK_INDICES[point2]];
    const p3 = landmarks[LANDMARK_INDICES[point3]];

    if (!p1 || !p2 || !p3) return 0;

    const radians =
      Math.atan2(p3.y - p2.y, p3.x - p2.x) -
      Math.atan2(p1.y - p2.y, p1.x - p2.x);

    let angle = Math.abs((radians * 180) / Math.PI);

    if (angle > 180) {
      angle = 360 - angle;
    }

    return angle;
  }

  /**
   * Get specific joint angles for biomechanics analysis
   */
  getJointAngles(landmarks: PoseLandmark[]): {
    leftKnee: number;
    rightKnee: number;
    leftHip: number;
    rightHip: number;
    leftAnkle: number;
    rightAnkle: number;
  } {
    return {
      leftKnee: this.calculateAngle(
        landmarks,
        'LEFT_HIP',
        'LEFT_KNEE',
        'LEFT_ANKLE'
      ),
      rightKnee: this.calculateAngle(
        landmarks,
        'RIGHT_HIP',
        'RIGHT_KNEE',
        'RIGHT_ANKLE'
      ),
      leftHip: this.calculateAngle(
        landmarks,
        'LEFT_SHOULDER',
        'LEFT_HIP',
        'LEFT_KNEE'
      ),
      rightHip: this.calculateAngle(
        landmarks,
        'RIGHT_SHOULDER',
        'RIGHT_HIP',
        'RIGHT_KNEE'
      ),
      leftAnkle: this.calculateAngle(
        landmarks,
        'LEFT_KNEE',
        'LEFT_ANKLE',
        'LEFT_HIP' // Approximation
      ),
      rightAnkle: this.calculateAngle(
        landmarks,
        'RIGHT_KNEE',
        'RIGHT_ANKLE',
        'RIGHT_HIP'
      ),
    };
  }

  /**
   * Detect knee valgus (inward collapse)
   */
  detectKneeValgus(landmarks: PoseLandmark[]): {
    left: number;
    right: number;
    hasValgus: boolean;
  } {
    const leftHip = landmarks[LANDMARK_INDICES.LEFT_HIP];
    const leftKnee = landmarks[LANDMARK_INDICES.LEFT_KNEE];
    const leftAnkle = landmarks[LANDMARK_INDICES.LEFT_ANKLE];

    const rightHip = landmarks[LANDMARK_INDICES.RIGHT_HIP];
    const rightKnee = landmarks[LANDMARK_INDICES.RIGHT_KNEE];
    const rightAnkle = landmarks[LANDMARK_INDICES.RIGHT_ANKLE];

    // Calculate lateral displacement of knee relative to hip-ankle line
    const leftValgus = this.calculateLateralDeviation(
      leftHip,
      leftKnee,
      leftAnkle
    );
    const rightValgus = this.calculateLateralDeviation(
      rightHip,
      rightKnee,
      rightAnkle
    );

    // Threshold for valgus detection (in degrees)
    const VALGUS_THRESHOLD = 10;

    return {
      left: leftValgus,
      right: rightValgus,
      hasValgus: leftValgus > VALGUS_THRESHOLD || rightValgus > VALGUS_THRESHOLD,
    };
  }

  /**
   * Calculate lateral deviation of middle point from line
   */
  private calculateLateralDeviation(
    top: PoseLandmark,
    middle: PoseLandmark,
    bottom: PoseLandmark
  ): number {
    if (!top || !middle || !bottom) return 0;

    // Calculate expected x position of middle point if aligned
    const expectedX =
      top.x + ((bottom.x - top.x) * (middle.y - top.y)) / (bottom.y - top.y);

    // Deviation in x (positive = medial/inward for left leg)
    const deviation = middle.x - expectedX;

    // Convert to approximate degrees (simplified)
    return Math.abs(Math.atan(deviation / 0.5) * (180 / Math.PI));
  }

  /**
   * Draw pose landmarks on canvas
   */
  drawLandmarks(
    canvasCtx: CanvasRenderingContext2D,
    result: PoseLandmarkerResult
  ): void {
    if (!this.drawingUtils) {
      this.drawingUtils = new DrawingUtils(canvasCtx);
    }

    if (result.landmarks) {
      for (const landmarks of result.landmarks) {
        this.drawingUtils.drawLandmarks(landmarks, {
          radius: 3,
          color: '#6D00FF',
        });
        this.drawingUtils.drawConnectors(
          landmarks,
          PoseLandmarker.POSE_CONNECTIONS,
          { color: '#8F33FF', lineWidth: 2 }
        );
      }
    }
  }

  /**
   * Cleanup resources
   */
  destroy(): void {
    if (this.landmarker) {
      this.landmarker.close();
      this.landmarker = null;
    }
    this.isInitialized = false;
    this.drawingUtils = null;
  }
}

// Singleton instance
export const poseDetector = new PoseDetector();
