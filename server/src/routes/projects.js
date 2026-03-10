import express from 'express';
import { projectsRepo, scenesRepo, tasksRepo, videosRepo, recordsRepo, logsRepo } from '../db/repository.js';
import { MarkdownParser } from '../parser/markdownParser.js';
import { TTSService } from '../tts/ttsService.js';
import { VideoRenderer } from '../renderer/videoRenderer.js';
import { parseConfig } from '../utils/index.js';

const router = express.Router();
const ttsService = new TTSService();
const videoRenderer = new VideoRenderer();

// 将数据库字段转换为前端期望的 camelCase 格式
function formatScene(scene) {
  return {
    id: scene.id,
    project_id: scene.project_id,
    scene_order: scene.scene_order,
    type: scene.type,
    content: typeof scene.content === 'string' ? JSON.parse(scene.content) : scene.content,
    plainText: scene.plain_text,
    audioPath: scene.audio_path,
    audioDuration: scene.audio_duration,
    wordTimings: scene.word_timings ? JSON.parse(scene.word_timings) : []
  };
}

// Get all projects
router.get('/', (req, res) => {
  try {
    const projects = projectsRepo.findAll();
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get project by ID
router.get('/:id', (req, res) => {
  try {
    const project = projectsRepo.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Get associated scenes
    const scenes = scenesRepo.findByProjectId(req.params.id);
    project.scenes = scenes.map(formatScene);

    project.config = parseConfig(project.config);

    res.json(project);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create project
router.post('/', (req, res) => {
  try {
    const { title, markdown_content, render_mode, config } = req.body;

    if (!title || !markdown_content) {
      return res.status(400).json({ error: 'Title and markdown_content are required' });
    }

    const project = projectsRepo.create({
      title,
      markdown_content,
      render_mode,
      config
    });

    res.status(201).json(project);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update project
router.put('/:id', (req, res) => {
  try {
    const project = projectsRepo.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const updated = projectsRepo.update(req.params.id, req.body);
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete project
router.delete('/:id', (req, res) => {
  try {
    const project = projectsRepo.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    projectsRepo.delete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Parse markdown
router.post('/:id/parse', (req, res) => {
  try {
    const project = projectsRepo.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const parser = new MarkdownParser({ renderMode: project.render_mode });
    const result = parser.parse(project.markdown_content);

    // Delete existing scenes
    scenesRepo.deleteByProjectId(req.params.id);

    // Create new scenes
    const scenes = result.scenes.map((scene, index) => {
      const sceneId = scenesRepo.create({
        project_id: req.params.id,
        scene_order: index,
        content: scene.content,
        plain_text: scene.plainText
      });
      return { ...scene, id: sceneId };
    });

    res.json({ ...result, scenes });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Generate TTS for project
router.post('/:id/generate-tts', async (req, res) => {
  try {
    const project = projectsRepo.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const scenes = scenesRepo.findByProjectId(req.params.id);
    if (scenes.length === 0) {
      return res.status(400).json({ error: 'No scenes found. Parse markdown first.' });
    }

    const config = parseConfig(project.config);
    const voice = config.voice || 'zh-CN-XiaoxiaoNeural';

    // Create task
    const task = tasksRepo.create({
      project_id: req.params.id,
      type: 'tts',
      status: 'processing'
    });

    // Process each scene
    for (let i = 0; i < scenes.length; i++) {
      const scene = scenes[i];

      tasksRepo.updateStatus(task.id, 'processing', Math.round((i / scenes.length) * 100));

      const result = await ttsService.generate(scene.plain_text, {
        filename: `project_${req.params.id}_scene_${scene.id}.mp3`,
        voice
      });

      scenesRepo.updateAudio(scene.id, result.audioPath, result.duration, result.wordTimings);
    }

    tasksRepo.updateStatus(task.id, 'completed', 100);

    // Return updated scenes
    const updatedScenes = scenesRepo.findByProjectId(req.params.id);
    res.json({
      success: true,
      task_id: task.id,
      scenes: updatedScenes.map(formatScene)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Render video (async - returns immediately with task_id)
router.post('/:id/render', async (req, res) => {
  try {
    const project = projectsRepo.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const scenes = scenesRepo.findByProjectId(req.params.id);
    if (scenes.length === 0) {
      return res.status(400).json({ error: 'No scenes found. Parse markdown first.' });
    }

    // Check if TTS is generated
    const scenesWithoutAudio = scenes.filter(s => !s.audio_path);
    if (scenesWithoutAudio.length > 0) {
      return res.status(400).json({ error: 'Generate TTS first' });
    }

    const config = parseConfig(project.config);

    // Create generation record
    const record = recordsRepo.create({
      project_id: req.params.id,
      project_title: project.title,
      render_mode: project.render_mode,
      config: project.config
    });

    // Create task
    const task = tasksRepo.create({
      project_id: req.params.id,
      type: 'render',
      status: 'processing'
    });

    // Update record status
    recordsRepo.update(record.id, {
      status: 'processing',
      progress_message: 'Starting video render...'
    });
    logsRepo.info(record.id, 'Starting video render');

    // Return immediately with task_id for progress polling
    res.json({
      success: true,
      task_id: task.id,
      record_id: record.id,
      message: 'Render started. Poll /api/tasks/{task_id} for progress.'
    });

    // Run render in background
    (async () => {
      try {
        // Prepare input props for Remotion
        const inputProps = {
          renderMode: project.render_mode,
          scenes: scenes.map(s => ({
            id: s.id,
            type: s.scene_order === 0 ? 'title' : 'content',
            content: JSON.parse(s.content),
            plainText: s.plain_text,
            audioPath: s.audio_path,
            audioDuration: s.audio_duration,
            wordTimings: s.word_timings ? JSON.parse(s.word_timings) : []
          })),
          config: {
            backgroundColor: config.backgroundColor || '#1a1a2e',
            textColor: config.textColor || '#ffffff',
            fontFamily: config.fontFamily || 'Noto Sans SC',
            background: config.background || { type: 'color', color: '#1a1a2e' }
          }
        };

        logsRepo.info(record.id, 'Bundling Remotion project...');

        // Render video
        const result = await videoRenderer.render({
          inputProps,
          outputPath: `output/project_${req.params.id}_${Date.now()}.mp4`,
          onProgress: (progress) => {
            tasksRepo.updateStatus(task.id, 'processing', progress);
            recordsRepo.update(record.id, {
              progress,
              progress_message: `Rendering: ${progress}%`
            });
          }
        });

        // Create video record
        const video = videosRepo.create({
          project_id: req.params.id,
          file_path: result.outputPath,
          file_size: result.fileSize,
          duration: result.duration,
          resolution: result.resolution
        });

        // Update task and record
        tasksRepo.updateStatus(task.id, 'completed', 100);
        recordsRepo.update(record.id, {
          status: 'completed',
          progress: 100,
          progress_message: 'Render complete',
          video_id: video.id,
          duration: result.duration,
          file_size: result.fileSize,
          resolution: result.resolution
        });
        logsRepo.info(record.id, 'Render complete');

        // Update project status
        projectsRepo.update(req.params.id, { status: 'completed', video_id: video.id });

      } catch (renderError) {
        console.error('Render error:', renderError);
        tasksRepo.updateStatus(task.id, 'failed', 0, renderError.message);
        recordsRepo.update(record.id, {
          status: 'failed',
          error_message: renderError.message
        });
        logsRepo.error(record.id, `Render failed: ${renderError.message}`);
      }
    })();

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
