// ============================================
// GENESIS BIOMECHANICS - ANALYSIS SERVICE
// Orchestrates pose detection and AI analysis
// ============================================

import type {
  AnalysisResult,
  AnalysisRequest,
  PoseSequence,
} from '../../types';
import { config } from '../../config';
import { eventBus } from '../events';
import { poseDetector } from './poseDetector';
import { geminiAnalyzer } from './geminiAnalyzer';

class AnalysisService {
  private isInitialized: boolean = false;

  /**
   * Initialize the analysis service
   * Loads MediaPipe models and Gemini client
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    console.log('[AnalysisService] Initializing...');

    try {
      // Initialize MediaPipe if enabled
      if (config.features.enableMediaPipe) {
        await poseDetector.initialize();
      }

      // Initialize Gemini
      if (config.features.enableGemini) {
        geminiAnalyzer.initialize();
      }

      this.isInitialized = true;
      console.log('[AnalysisService] Initialized successfully');
    } catch (error) {
      console.error('[AnalysisService] Initialization failed:', error);
      // Continue anyway - will use mock mode
      this.isInitialized = true;
    }
  }

  /**
   * Check if service is ready
   */
  isReady(): boolean {
    return this.isInitialized;
  }

  /**
   * Perform biomechanics analysis
   */
  async analyze(request: AnalysisRequest): Promise<AnalysisResult> {
    // Ensure initialized
    if (!this.isInitialized) {
      await this.initialize();
    }

    // Emit start event
    await eventBus.emit('biomech.analysis.started', {
      inputMode: request.inputMode,
      exercise: request.exercise,
    });

    try {
      let result: AnalysisResult;

      switch (request.inputMode) {
        case 'text':
          result = await this.analyzeText(request);
          break;

        case 'photo':
          result = await this.analyzeImage(request);
          break;

        case 'video':
        default:
          result = await this.analyzeVideo(request);
          break;
      }

      // Add unique ID
      result.id = crypto.randomUUID();

      // Emit completion event
      await eventBus.emit('biomech.analysis.completed', result);

      // Emit issue events for high severity issues
      if (result.issues) {
        for (const issue of result.issues.filter((i) => i.severity === 'high')) {
          await eventBus.emit('biomech.issue.detected', issue);
        }
      }

      return result;
    } catch (error) {
      console.error('[AnalysisService] Analysis failed:', error);
      throw error;
    }
  }

  /**
   * Analyze text input
   */
  private async analyzeText(request: AnalysisRequest): Promise<AnalysisResult> {
    if (!request.textInput) {
      throw new Error('Text input is required');
    }

    // Add slight delay for UX
    await this.simulateProcessing(1500);

    return geminiAnalyzer.analyzeText(request.textInput);
  }

  /**
   * Analyze image input
   */
  private async analyzeImage(request: AnalysisRequest): Promise<AnalysisResult> {
    if (!request.imageData) {
      throw new Error('Image data is required');
    }

    await this.simulateProcessing(2000);

    return geminiAnalyzer.analyzeImage(
      request.imageData,
      request.exercise || 'Static Posture Assessment'
    );
  }

  /**
   * Analyze video input
   */
  private async analyzeVideo(request: AnalysisRequest): Promise<AnalysisResult> {
    // If we have a pre-processed pose sequence, use it
    if (request.poseSequence && request.poseSequence.frames.length > 0) {
      return geminiAnalyzer.analyzePoseSequence(
        request.poseSequence,
        request.exercise || 'Movement Analysis'
      );
    }

    // Otherwise, simulate processing with mock result
    await this.simulateProcessing(config.ui.analysisDelayMs);

    return geminiAnalyzer.analyzePoseSequence(
      { frames: [], duration: 0, fps: 30 },
      request.exercise || 'Back Squat / High Bar'
    );
  }

  /**
   * Process video element and extract pose sequence
   */
  async processVideoElement(
    videoElement: HTMLVideoElement,
    onProgress?: (progress: number) => void
  ): Promise<PoseSequence> {
    if (!poseDetector.isReady()) {
      await poseDetector.initialize();
    }

    return poseDetector.processVideo(videoElement, onProgress);
  }

  /**
   * Detect pose in real-time from video frame
   */
  detectPoseFromFrame(
    videoElement: HTMLVideoElement,
    timestamp: number
  ): ReturnType<typeof poseDetector.detectForVideo> {
    return poseDetector.detectForVideo(videoElement, timestamp);
  }

  /**
   * Draw pose landmarks on canvas
   */
  drawPose(
    canvasCtx: CanvasRenderingContext2D,
    result: NonNullable<ReturnType<typeof poseDetector.detectForVideo>>
  ): void {
    poseDetector.drawLandmarks(canvasCtx, result);
  }

  /**
   * Analyze with server-side proxy (for production security)
   */
  async analyzeWithProxy(request: AnalysisRequest): Promise<AnalysisResult> {
    const response = await fetch(config.api.geminiProxy, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputMode: request.inputMode,
        exercise: request.exercise,
        poseSequence: request.poseSequence,
        textInput: request.textInput,
        imageData: request.imageData,
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `Analysis failed: ${response.statusText}`);
    }

    const data = await response.json();
    return {
      ...data,
      createdAt: new Date(),
    };
  }

  /**
   * Simulate processing delay for UX
   */
  private simulateProcessing(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Cleanup resources
   */
  destroy(): void {
    poseDetector.destroy();
    this.isInitialized = false;
  }
}

// Singleton instance
export const analysisService = new AnalysisService();
