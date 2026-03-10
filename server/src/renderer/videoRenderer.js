import { bundle } from '@remotion/bundler';
import { renderMedia, getCompositions } from '@remotion/renderer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

// Chrome executable path for macOS
const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// Server URL for serving static files
const SERVER_URL = 'http://localhost:3001';

export class VideoRenderer {
  constructor(options = {}) {
    this.webDir = options.webDir || path.join(process.cwd(), '../web');
    this.outputDir = options.outputDir || path.join(process.cwd(), 'output');
    this.tempDir = options.tempDir || path.join(process.cwd(), 'temp');
    this.chromePath = options.chromePath || (fs.existsSync(CHROME_PATH) ? CHROME_PATH : undefined);
    this.serverUrl = options.serverUrl || SERVER_URL;
    this.ensureDirectories();
  }

  ensureDirectories() {
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
    }
    if (!fs.existsSync(this.tempDir)) {
      fs.mkdirSync(this.tempDir, { recursive: true });
    }
  }

  // Convert local file path to HTTP URL
  convertToHttpUrl(localPath) {
    if (!localPath) return null;

    // Find the temp directory position
    const tempIndex = localPath.indexOf('/temp/');
    if (tempIndex !== -1) {
      const relativePath = localPath.substring(tempIndex + 6); // Skip '/temp/'
      return `${this.serverUrl}/temp/${relativePath}`;
    }

    // Find the uploads directory position
    const uploadsIndex = localPath.indexOf('/uploads/');
    if (uploadsIndex !== -1) {
      const relativePath = localPath.substring(uploadsIndex + 9); // Skip '/uploads/'
      return `${this.serverUrl}/uploads/${relativePath}`;
    }

    return localPath;
  }

  async bundle() {
    console.log('Bundling Remotion project...');

    const bundled = await bundle({
      entryPoint: path.join(this.webDir, 'src/compositions/Root.jsx'),
      webpackOverride: (config) => config,
    });

    console.log('Bundle complete');
    return bundled;
  }

  async getCompositions(bundled, inputProps) {
    const options = { inputProps };
    if (this.chromePath) {
      options.browserExecutable = this.chromePath;
    }
    const compositions = await getCompositions(bundled, options);
    return compositions;
  }

  async render(options) {
    const {
      compositionId = 'VideoComposer',
      inputProps,
      outputPath,
      onProgress
    } = options;

    // Calculate total duration from scenes
    const totalDuration = inputProps?.scenes?.reduce((sum, scene) => {
      return sum + (scene.audioDuration || 0);
    }, 0) || 60;

    // Convert audio paths to HTTP URLs and handle single vs multi scene mode
    const isSingleMode = inputProps?.renderMode === 'single';
    const processedInputProps = {
      ...inputProps,
      totalDuration,
      scenes: inputProps?.scenes?.map(scene => ({
        ...scene,
        audioPath: this.convertToHttpUrl(scene.audioPath)
      }))
    };

    // For single scene mode, add top-level audioPath and wordTimings
    // VideoComposer expects these at the top level for single mode
    if (isSingleMode && inputProps?.scenes?.length > 0) {
      const firstScene = inputProps.scenes[0];
      processedInputProps.audioPath = this.convertToHttpUrl(firstScene.audioPath);
      processedInputProps.wordTimings = firstScene.wordTimings || [];
      console.log(`Single scene mode: using audio from first scene`);
    }

    console.log(`Total audio duration: ${totalDuration}s`);
    console.log(`Render mode: ${isSingleMode ? 'single' : 'multi'}`);

    // Bundle the project
    const bundled = await this.bundle();

    // Get compositions with input props
    const compositions = await this.getCompositions(bundled, processedInputProps);
    let composition = compositions.find(c => c.id === compositionId);

    if (!composition) {
      throw new Error(`Composition ${compositionId} not found`);
    }

    // Override duration based on audio
    const fps = composition.fps || 30;
    const durationInFrames = Math.ceil(totalDuration * fps);

    // Update composition with calculated duration
    composition = {
      ...composition,
      durationInFrames,
      durationInFramesOverride: durationInFrames
    };

    console.log(`Composition duration: ${durationInFrames} frames (${totalDuration}s at ${fps}fps)`);

    // Generate output path if not provided
    const finalOutputPath = outputPath || path.join(
      this.outputDir,
      `${uuidv4()}.mp4`
    );

    console.log(`Rendering to ${finalOutputPath}...`);

    // Render options
    const renderOptions = {
      composition,
      serveUrl: bundled,
      codec: 'h264',
      outputLocation: finalOutputPath,
      inputProps: processedInputProps,
      // Increase timeout for longer videos (default is 30s)
      timeoutMilliseconds: 120000, // 2 minutes per frame
      // Number of concurrent renders
      concurrency: 1,
      onProgress: ({ progress }) => {
        if (onProgress) {
          onProgress(Math.round(progress * 100));
        }
      },
    };

    // Use local Chrome if available
    if (this.chromePath) {
      renderOptions.browserExecutable = this.chromePath;
      console.log(`Using Chrome at: ${this.chromePath}`);
    }

    // Render the video
    await renderMedia(renderOptions);

    console.log('Render complete');

    // Get file info
    const stats = fs.statSync(finalOutputPath);

    return {
      outputPath: finalOutputPath,
      fileSize: stats.size,
      duration: totalDuration,
      resolution: `${composition.width}x${composition.height}`
    };
  }

  async cleanup(filePath) {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (error) {
      console.error('Error cleaning up video file:', error);
    }
  }
}

export default VideoRenderer;
