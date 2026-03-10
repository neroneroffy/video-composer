import { IsomorphicCommunicate } from 'edge-tts-universal';
import { parseBuffer } from 'music-metadata';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

export class TTSService {
  constructor(options = {}) {
    this.voice = options.voice || 'zh-CN-XiaoxiaoNeural';
    this.rate = options.rate || '+0%';
    this.outputDir = options.outputDir || path.join(process.cwd(), 'temp/audio');
    this.ensureOutputDir();
  }

  ensureOutputDir() {
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
    }
  }

  async generate(text, options = {}) {
    const filename = options.filename || `${uuidv4()}.mp3`;
    const outputPath = path.join(this.outputDir, filename);

    const voice = options.voice || this.voice;
    const rate = options.rate || this.rate;

    try {
      // Create TTS instance using IsomorphicCommunicate
      // This class works in both Node.js and browsers with proper CORS handling
      const tts = new IsomorphicCommunicate(text, {
        voice,
        rate
      });
      // Stream to file
      const audioBuffers = [];
      const wordTimings = [];

      for await (const chunk of tts.stream()) {
        if (chunk.type === 'audio' && chunk.data) {
          audioBuffers.push(chunk.data);
        } else if (chunk.type === 'WordBoundary') {
          wordTimings.push({
            char: chunk.text,
            startTime: chunk.offset / 10000000, // Convert to seconds
            endTime: (chunk.offset + chunk.duration) / 10000000
          });
        }
      }

      // Combine audio buffers
      const audioBuffer = Buffer.concat(audioBuffers);

      // Save to file
      fs.writeFileSync(outputPath, audioBuffer);

      // Get audio duration using music-metadata (pure JS, no external binary needed)
      const duration = await this.getAudioDuration(audioBuffer);

      return {
        audioPath: outputPath,
        duration,
        wordTimings
      };
    } catch (error) {
      console.error('TTS generation error:', error);
      throw new Error(`TTS generation failed: ${error.message || error}`);
    }
  }

  async getAudioDuration(audioBuffer) {
    try {
      const metadata = await parseBuffer(audioBuffer, { mimeType: 'audio/mpeg' });
      return metadata.format.duration || 0;
    } catch (error) {
      console.error('Error getting audio duration:', error);
      return 0;
    }
  }

  async cleanup(filePath) {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    } catch (error) {
      console.error('Error cleaning up audio file:', error);
    }
  }
}

// Available Chinese voices
export const CHINESE_VOICES = [
  { id: 'zh-CN-XiaoxiaoNeural', name: '晓晓', gender: 'female', description: '自然、温暖' },
  { id: 'zh-CN-YunxiNeural', name: '云希', gender: 'male', description: '阳光、活力' },
  { id: 'zh-CN-YunjianNeural', name: '云健', gender: 'male', description: '专业、稳重' },
  { id: 'zh-CN-XiaoyiNeural', name: '晓伊', gender: 'female', description: '温柔、甜美' },
  { id: 'zh-CN-YunyangNeural', name: '云扬', gender: 'male', description: '新闻、播音' },
  { id: 'zh-CN-XiaochenNeural', name: '晓辰', gender: 'female', description: '温柔、自然' },
  { id: 'zh-CN-XiaohanNeural', name: '晓涵', gender: 'female', description: '温暖、亲切' },
  { id: 'zh-CN-XiaomengNeural', name: '晓梦', gender: 'female', description: '可爱、活泼' },
  { id: 'zh-CN-XiaomoNeural', name: '晓墨', gender: 'female', description: '知性、优雅' },
  { id: 'zh-CN-XiaoruiNeural', name: '晓睿', gender: 'female', description: '温柔、甜美' },
  { id: 'zh-CN-XiaoshuangNeural', name: '晓双', gender: 'female', description: '儿童音' },
  { id: 'zh-CN-XiaoxuanNeural', name: '晓萱', gender: 'female', description: '温柔、大气' },
  { id: 'zh-CN-XiaoyanNeural', name: '晓颜', gender: 'female', description: '客服、亲切' },
  { id: 'zh-CN-XiaoyouNeural', name: '晓悠', gender: 'female', description: '儿童故事' },
  { id: 'zh-CN-YunfengNeural', name: '云枫', gender: 'male', description: '沉稳、大气' },
  { id: 'zh-CN-YunhaoNeural', name: '云皓', gender: 'male', description: '广告、促销' },
  { id: 'zh-CN-YunxiaNeural', name: '云夏', gender: 'male', description: '儿童故事' },
  { id: 'zh-CN-YunyeNeural', name: '云野', gender: 'male', description: '纪录片' },
  { id: 'zh-CN-YunzeNeural', name: '云泽', gender: 'male', description: '新闻、播音' },
  { id: 'zh-CN-YunhaoNeural', name: '云皓', gender: 'male', description: '广告、促销' },
  { id: 'zh-CN-XiaozhenNeural', name: '晓甄', gender: 'female', description: '温柔、大气' },
  { id: 'zh-CN-YunyiNeural', name: '云逸', gender: 'male', description: '纪录片' }
];

export default TTSService;
