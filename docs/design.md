# Video Composer - 口播视频生成工具设计方案

## 一、项目概述

### 1.1 产品目标

将 Markdown 格式的长文本自动转换为口播视频，适用于小红书、抖音等短视频平台。

### 1.2 核心功能

| 功能 | 描述 |
|------|------|
| Markdown 解析 | 自动解析标题、列表、代码块等格式并保留 |
| 打字机效果 | 文字逐字显示，模拟打字效果 |
| 音画同步 | TTS 语速与文字输出速度保持一致 |
| 自动滚动 | 文字区域自动向上滚动，保持当前打字内容始终可见 |
| 语音合成 | Edge TTS 生成自然流畅的中文语音 |
| 视频导出 | 生成 1080×1920 竖屏 MP4 视频 |

---

## 二、系统架构

### 2.1 整体架构图

```
┌────────────────────────────────────────────────────────────────┐
│                        用户界面层                               │
│                   React + Ant Design + Zustand                 │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐       │
│  │ Markdown │  │  预览    │  │  任务    │  │  视频    │       │
│  │   编辑器  │  │  窗口    │  │  管理    │  │  库      │       │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘       │
└─────────────────────────┬──────────────────────────────────────┘
                          │ HTTP / WebSocket
┌─────────────────────────▼──────────────────────────────────────┐
│                        服务层 (Node.js)                         │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐       │
│  │ Markdown │  │   TTS    │  │  视频    │  │   任务   │       │
│  │   解析器  │  │  生成器  │  │  渲染器  │  │  队列    │       │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘       │
└─────────────────────────┬──────────────────────────────────────┘
                          │
┌─────────────────────────▼──────────────────────────────────────┐
│                        数据层                                   │
│                   sql.js                               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                     │
│  │  项目表   │  │  场景表   │  │  任务表   │                     │
│  └──────────┘  └──────────┘  └──────────┘                     │
└────────────────────────────────────────────────────────────────┘
```

### 2.2 技术选型

| 模块 | 技术 | 说明 |
|------|------|------|
| 前端框架 | React 18 | 与 Remotion 统一技术栈 |
| UI 组件库 | Ant Design | 企业级 UI，组件丰富 |
| 状态管理 | Zustand | 轻量级，API 简洁 |
| 构建工具 | Vite | 快速开发体验 |
| Markdown 解析 | marked + highlight.js | 解析 + 代码高亮 |
| TTS 语音 | edge-tts-universal | 微软 Edge TTS，中文效果好 |
| 视频渲染 | Remotion | React 生态，功能强大 |
| 视频编码 | FFmpeg | 行业标准 |
| 后端框架 | Express / Fastify | Node.js |
| 数据库 | sql.js | 轻量级本地数据库 |
| 任务队列 | bull / 自研 | 视频生成任务管理 |

### 2.3 技术栈统一优势

前端和渲染器都使用 React，带来以下优势：

| 优势 | 说明 |
|------|------|
| **组件复用** | 打字机效果、Markdown 渲染等组件可在前端预览和渲染器间共享 |
| **学习成本低** | 只需掌握一套技术栈 |
| **调试方便** | 预览效果与最终渲染一致 |
| **维护简单** | 统一的依赖管理和升级路径 |

---

## 三、Markdown 解析设计

### 3.1 支持的 Markdown 元素

| 元素 | Markdown 语法 | 视频渲染效果 |
|------|--------------|-------------|
| 一级标题 | `# 标题` | 大号字体，居中，加粗 |
| 二级标题 | `## 标题` | 中号字体，加粗 |
| 三级标题 | `### 标题` | 默认字体，加粗 |
| 段落 | 普通文本 | 默认样式 |
| 无序列表 | `- 项目` | 带圆点缩进 |
| 有序列表 | `1. 项目` | 带数字缩进 |
| 代码块 | ` ```code``` ` | 等宽字体，背景色 |
| 行内代码 | `` `code` `` | 等宽字体，背景色 |
| 粗体 | `**粗体**` | 加粗显示 |
| 斜体 | `*斜体*` | 斜体显示 |
| **行内颜色** | `<span style="color:#ff0">文字</span>` | 指定颜色显示 |
| 分割线 | `---` | 新场景分隔 |

### 3.2 行内颜色支持

支持在同一行文字中使用不同颜色：

#### 语法

使用 HTML `<span>` 标签：

```markdown
这是<span style="color: #ffffff">白色</span>和<span style="color: #ffff00">黄色</span>文字
```

#### 支持的颜色格式

| 格式 | 示例 |
|------|------|
| 十六进制 | `#ff0000`, `#f00` |
| RGB | `rgb(255, 0, 0)` |
| 颜色名称 | `red`, `blue`, `yellow` |

#### 解析结果

```json
{
  "type": "p",
  "text": "这是白色和黄色文字",
  "segments": [
    { "text": "这是", "style": {} },
    { "text": "白色", "style": { "color": "#ffffff" } },
    { "text": "和", "style": {} },
    { "text": "黄色", "style": { "color": "#ffff00" } },
    { "text": "文字", "style": {} }
  ]
}
```

#### 渲染效果

```
这是 白色 和 黄色 文字
     ↑白色    ↑黄色
```

### 3.3 渲染模式

系统支持两种渲染模式，通过配置开关控制：

#### 模式对比

| 特性 | 单场景模式（连续滚动） | 多场景模式（分页切换） |
|------|---------------------|---------------------|
| **分隔方式** | 不识别 `---`，整篇文档作为一个整体 | 按 `---` 分割成多个场景 |
| **视觉效果** | 文字持续向上滚动，打字机一直输出 | 场景之间有切换效果（淡入淡出等） |
| **音频生成** | 生成一个完整音频文件 | 每个场景单独生成音频 |
| **适用场景** | 长文朗读、字幕式视频 | PPT 式讲解、分段内容 |
| **滚动方式** | 持续滚动，保持打字位置可见 | 每个场景独立，场景内可滚动 |

#### 模式示意图

**单场景模式（连续滚动）**：

```
┌─────────────────────┐
│   已打完的文字      │  ↑
│   已打完的文字      │  │ 持续向上滚动
│   已打完的文字      │  │
│   打字机正在打...|  │  ← 当前打字位置始终可见
│                     │
│   （后续内容）      │  ← 等待滚动上来
│   （后续内容）      │
└─────────────────────┘
```

**多场景模式（分页切换）**：

```
场景1                    场景2                    场景3
┌─────────────┐         ┌─────────────┐         ┌─────────────┐
│  标题内容   │  淡入   │   段落1    │  淡入   │   段落2    │
│             │ ────→  │             │ ────→  │             │
└─────────────┘         └─────────────┘         └─────────────┘
    5秒                     8秒                     6秒
```

#### 配置方式

```javascript
// 项目配置
const projectConfig = {
  // 渲染模式：'single' 单场景 | 'multi' 多场景
  renderMode: 'single',

  // 多场景模式下的切换效果
  transition: {
    type: 'fade',     // fade, slide, zoom
    duration: 0.5     // 秒
  }
};
```

#### 前端界面

在项目设置中提供模式选择：

```
┌─────────────────────────────────────┐
│  渲染模式                            │
│  ┌─────────────────────────────┐    │
│  │  ○ 单场景模式（连续滚动）     │    │
│  │    长文本持续滚动，适合朗读   │    │
│  │                              │    │
│  │  ○ 多场景模式（分页切换）     │    │
│  │    按 --- 分割，场景间切换    │    │
│  └─────────────────────────────┘    │
└─────────────────────────────────────┘
```

---

### 3.4 场景划分规则（多场景模式）

当 `renderMode: 'multi'` 时，使用 `---` 作为场景分隔符：

```markdown
# 为什么GDP增长

普通人却感觉更穷？

---

GDP增长
不等于
收入增长
```

解析结果：

```json
{
  "scenes": [
    {
      "id": 1,
      "type": "title",
      "content": [
        { "type": "h1", "text": "为什么GDP增长" },
        { "type": "p", "text": "普通人却感觉更穷？" }
      ],
      "plainText": "为什么GDP增长 普通人却感觉更穷？"
    },
    {
      "id": 2,
      "type": "content",
      "content": [
        { "type": "p", "text": "GDP增长\n不等于\n收入增长" }
      ],
      "plainText": "GDP增长 不等于 收入增长"
    }
  ]
}
```

### 3.5 单场景模式解析

当 `renderMode: 'single'` 时，整篇文档作为一个场景：

```markdown
# 为什么GDP增长

普通人却感觉更穷？

GDP增长
不等于
收入增长
```

解析结果：

```json
{
  "scenes": [
    {
      "id": 1,
      "type": "continuous",
      "content": [
        { "type": "h1", "text": "为什么GDP增长" },
        { "type": "p", "text": "普通人却感觉更穷？" },
        { "type": "p", "text": "GDP增长\n不等于\n收入增长" }
      ],
      "plainText": "为什么GDP增长 普通人却感觉更穷？GDP增长 不等于 收入增长"
    }
  ]
}
```

### 3.6 解析器实现

```javascript
// server/src/parser/markdownParser.js

import { marked } from 'marked';
import { Lexer } from 'marked';

export class MarkdownParser {
  constructor(options = {}) {
    this.sceneSeparator = /\n---\n/;
    // 渲染模式：'single' 单场景 | 'multi' 多场景
    this.renderMode = options.renderMode || 'single';
  }

  parse(markdown) {
    let scenes;

    if (this.renderMode === 'single') {
      // 单场景模式：整篇文档作为一个场景
      scenes = [this.parseScene(markdown.trim(), 1, 'continuous')];
    } else {
      // 多场景模式：按 --- 分割
      const sceneTexts = markdown.split(this.sceneSeparator);
      scenes = sceneTexts.map((text, index) => {
        return this.parseScene(text.trim(), index + 1);
      });
    }

    return {
      scenes,
      renderMode: this.renderMode,
      totalDuration: scenes.reduce((sum, s) => sum + s.duration, 0)
    };
  }

  parseScene(text, sceneId, forceType = null) {
    const tokens = new Lexer({ gfm: true }).lex(text);
    const content = this.processTokens(tokens);
    const plainText = this.extractPlainText(content);

    return {
      id: sceneId,
      type: forceType || this.detectSceneType(tokens),
      content,
      plainText,
      duration: this.estimateDuration(plainText)
    };
  }

  processTokens(tokens) {
    return tokens.map(token => {
      switch (token.type) {
        case 'heading':
          return {
            type: `h${token.depth}`,
            text: token.text,
            segments: this.parseInlineStyles(token.text)
          };
        case 'paragraph':
          return {
            type: 'p',
            text: token.text,
            segments: this.parseInlineStyles(token.text)
          };
        case 'list':
          return {
            type: token.ordered ? 'ol' : 'ul',
            items: token.items.map(item => ({
              text: item.text,
              segments: this.parseInlineStyles(item.text)
            }))
          };
        case 'code':
          return { type: 'code', text: token.text, lang: token.lang };
        default:
          return { type: token.type, text: token.raw };
      }
    });
  }

  // 解析行内样式（颜色、粗体、斜体等）
  parseInlineStyles(text) {
    const segments = [];
    // 匹配 <span style="color:xxx">文字</span>
    const spanRegex = /<span\s+style="([^"]+)"[^>]*>([^<]+)<\/span>/gi;
    let lastIndex = 0;
    let match;

    while ((match = spanRegex.exec(text)) !== null) {
      // 添加前面的普通文本
      if (match.index > lastIndex) {
        segments.push({
          text: text.slice(lastIndex, match.index),
          style: {}
        });
      }

      // 解析样式
      const styleStr = match[1];
      const style = this.parseStyleString(styleStr);

      segments.push({
        text: match[2],
        style
      });

      lastIndex = match.index + match[0].length;
    }

    // 添加剩余的普通文本
    if (lastIndex < text.length) {
      segments.push({
        text: text.slice(lastIndex),
        style: {}
      });
    }

    // 如果没有特殊样式，返回整个文本作为一个 segment
    if (segments.length === 0) {
      return [{ text, style: {} }];
    }

    return segments;
  }

  // 解析 style 字符串
  parseStyleString(styleStr) {
    const style = {};
    const parts = styleStr.split(';').filter(Boolean);

    parts.forEach(part => {
      const [key, value] = part.split(':').map(s => s.trim());
      if (key && value) {
        // 转换为驼峰命名
        const camelKey = key.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
        style[camelKey] = value;
      }
    });

    return style;
  }

  extractPlainText(content) {
    return content.map(item => {
      if (item.items) return item.items.map(i => i.text).join(' ');
      return item.text;
    }).join(' ');
  }

  detectSceneType(tokens) {
    if (tokens.some(t => t.type === 'heading' && t.depth === 1)) {
      return 'title';
    }
    return 'content';
  }

  estimateDuration(text) {
    // 中文平均语速：3-4 字/秒，取 3.5
    const charCount = text.replace(/\s/g, '').length;
    const seconds = charCount / 3.5;
    // 单场景模式不需要额外停顿，多场景模式添加场景首尾停顿
    const padding = this.renderMode === 'single' ? 0.5 : 1.5;
    return Math.ceil(seconds + padding);
  }
}
```

#### 解析示例

```javascript
const parser = new MarkdownParser();

// 输入 Markdown
const markdown = `
# 为什么GDP增长

这是<span style="color: white">白色</span>和<span style="color: yellow">黄色</span>文字
`;

const result = parser.parse(markdown);

// 输出结果
console.log(result.scenes[0].content[1]);
// {
//   type: 'p',
//   text: '这是<span style="color: white">白色</span>和<span style="color: yellow">黄色</span>文字',
//   segments: [
//     { text: '这是', style: {} },
//     { text: '白色', style: { color: 'white' } },
//     { text: '和', style: {} },
//     { text: '黄色', style: { color: 'yellow' } },
//     { text: '文字', style: {} }
//   ]
// }
```

---

## 四、TTS 语音合成设计

### 4.1 音画同步原理

**核心问题**：如何让打字机效果与语音同步？

**解决方案**：

1. **TTS 先生成**：先调用 Edge TTS 生成语音，获取音频时长
2. **计算字速**：`字速 = 总字数 / 音频时长`
3. **逐字显示**：按照计算出的速度逐字渲染文字
4. **动态调整**：根据标点符号添加停顿

### 4.2 TTS 服务实现

> **注意**：项目使用 `edge-tts-universal` 包替代 `edge-tts-node`，因为后者在连接 Microsoft Edge TTS 服务时会出现 403 Forbidden 错误。`edge-tts-universal` 使用 `IsomorphicCommunicate` 类，在 Node.js 和浏览器环境下都能正常工作。

```javascript
// server/src/tts/ttsService.js

import { IsomorphicCommunicate } from 'edge-tts-universal';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegPath from '@ffmpeg-installer/ffmpeg';
import ffprobePath from '@ffprobe-installer/ffprobe';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

// 配置 ffmpeg 路径（npm 包自动安装）
ffmpeg.setFfmpegPath(ffmpegPath.path);
ffmpeg.setFfprobePath(ffprobePath.path);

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
      // 使用 edge-tts-universal 的 IsomorphicCommunicate 类
      // 该类在 Node.js 和浏览器环境下都能正常工作
      const tts = new IsomorphicCommunicate(text, {
        voice,
        rate
      });

      // 流式获取音频数据
      const audioBuffers = [];
      const wordTimings = [];

      for await (const chunk of tts.stream()) {
        if (chunk.type === 'audio' && chunk.data) {
          audioBuffers.push(chunk.data);
        } else if (chunk.type === 'WordBoundary') {
          // 从 TTS 服务获取精确的字词时间点
          wordTimings.push({
            char: chunk.text,
            startTime: chunk.offset / 10000000, // 转换为秒
            endTime: (chunk.offset + chunk.duration) / 10000000
          });
        }
      }

      // 合并音频数据
      const audioBuffer = Buffer.concat(audioBuffers);

      // 保存到文件
      fs.writeFileSync(outputPath, audioBuffer);

      // 使用 ffprobe 获取音频时长
      const duration = await this.getAudioDuration(outputPath);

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

  getAudioDuration(filePath) {
    return new Promise((resolve) => {
      ffmpeg.ffprobe(filePath, (err, metadata) => {
        if (err) {
          console.error('Error getting audio duration:', err);
          resolve(0);
          return;
        }
        const duration = metadata.format?.duration || 0;
        resolve(duration);
      });
    });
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

// 可用的中文语音列表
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
  { id: 'zh-CN-XiaozhenNeural', name: '晓甄', gender: 'female', description: '温柔、大气' },
  { id: 'zh-CN-YunyiNeural', name: '云逸', gender: 'male', description: '纪录片' }
];
```

#### TTS 包选型说明

| 包名 | 状态 | 说明 |
|------|------|------|
| `edge-tts-node` | ❌ 不可用 | 连接 Microsoft TTS 服务时返回 403 Forbidden 错误 |
| `edge-tts-universal` | ✅ 推荐 | 使用 IsomorphicCommunicate 类，支持 Node.js 和浏览器环境 |

`edge-tts-universal` 的优势：
- 流式获取音频数据，内存占用更低
- 直接返回 WordBoundary 事件，可获取精确的字词时间点
- 无需额外计算字符时间，直接使用 TTS 返回的时间数据

#### API 调用示例

```javascript
// 根据渲染模式选择 TTS 生成方式
const ttsService = new TTSService();

if (renderMode === 'single') {
  // 单场景：生成一个完整音频
  const plainText = scenes.map(s => s.plainText).join(' ');
  const result = await ttsService.generate(plainText, {
    filename: `project_${projectId}.mp3`
  });
} else {
  // 多场景：每个场景单独生成
  for (const scene of scenes) {
    const result = await ttsService.generate(scene.plainText, {
      filename: `scene_${scene.id}.mp3`
    });
  }
}
```

### 4.3 可选的中文语音

| 语音名称 | Voice ID | 性别 | 特点 |
|---------|----------|------|------|
| 晓晓 | zh-CN-XiaoxiaoNeural | 女 | 自然、温暖（推荐） |
| 云希 | zh-CN-YunxiNeural | 男 | 阳光、活力 |
| 云健 | zh-CN-YunjianNeural | 男 | 专业、稳重 |
| 晓伊 | zh-CN-XiaoyiNeural | 女 | 温柔、甜美 |
| 云扬 | zh-CN-YunyangNeural | 男 | 新闻、播音 |
| 晓辰 | zh-CN-XiaochenNeural | 女 | 温柔、自然 |
| 晓涵 | zh-CN-XiaohanNeural | 女 | 温暖、亲切 |
| 晓梦 | zh-CN-XiaomengNeural | 女 | 可爱、活泼 |
| 晓墨 | zh-CN-XiaomoNeural | 女 | 知性、优雅 |
| 晓睿 | zh-CN-XiaoruiNeural | 女 | 温柔、甜美 |
| 晓双 | zh-CN-XiaoshuangNeural | 女 | 儿童音 |
| 晓萱 | zh-CN-XiaoxuanNeural | 女 | 温柔、大气 |
| 晓颜 | zh-CN-XiaoyanNeural | 女 | 客服、亲切 |
| 晓悠 | zh-CN-XiaoyouNeural | 女 | 儿童故事 |
| 云枫 | zh-CN-YunfengNeural | 男 | 沉稳、大气 |
| 云皓 | zh-CN-YunhaoNeural | 男 | 广告、促销 |
| 云夏 | zh-CN-YunxiaNeural | 男 | 儿童故事 |
| 云野 | zh-CN-YunyeNeural | 男 | 纪录片 |
| 云泽 | zh-CN-YunzeNeural | 男 | 新闻、播音 |

---

## 五、视频渲染设计

### 5.1 打字机效果实现

```
时间轴示例：
0s     0.3s   0.6s   0.9s   1.2s
│      │      │      │      │
▼      ▼      ▼      ▼      ▼
G      D      P      增     长
```

**Remotion 组件实现**：

```jsx
// renderer/src/compositions/TypewriterText.jsx

import {
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring
} from 'remotion';

export const TypewriterText = ({
  text,
  wordTimings,
  style = {}
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 计算当前应该显示到第几个字符
  const currentTime = frame / fps;

  const visibleChars = wordTimings.filter(
    timing => timing.startTime <= currentTime
  ).length;

  const displayText = text.slice(0, visibleChars);

  // 光标闪烁效果
  const cursorOpacity = Math.sin(frame * 0.3) > 0 ? 1 : 0;

  return (
    <div style={{
      fontFamily: 'Noto Sans SC',
      fontSize: style.fontSize || 48,
      color: style.color || '#ffffff',
      ...style
    }}>
      {displayText}
      <span style={{ opacity: cursorOpacity }}>|</span>
    </div>
  );
};
```

### 5.2 自动滚动效果

**核心原理**：当打字位置接近屏幕底部时，自动向上滚动。

```jsx
// renderer/src/compositions/AutoScrollContainer.jsx

import { useCurrentFrame, useVideoConfig, interpolate } from 'remotion';

export const AutoScrollContainer = ({
  children,
  wordTimings,
  containerHeight = 1500, // 内容总高度
  viewportHeight = 1920   // 视口高度
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentTime = frame / fps;

  // 计算当前打字位置（假设每行约 60px）
  const currentCharIndex = wordTimings.filter(
    t => t.startTime <= currentTime
  ).length;

  // 估算当前 Y 位置
  const currentY = Math.floor(currentCharIndex / 15) * 60; // 假设每行15字

  // 计算滚动偏移：当内容超过视口 60% 时开始滚动
  const scrollThreshold = viewportHeight * 0.6;
  const scrollAmount = Math.max(0, currentY - scrollThreshold);

  return (
    <div style={{
      height: viewportHeight,
      overflow: 'hidden',
      position: 'relative'
    }}>
      <div style={{
        transform: `translateY(-${scrollAmount}px)`,
        transition: 'transform 0.3s ease-out'
      }}>
        {children}
      </div>
    </div>
  );
};
```

### 5.3 Markdown 样式渲染

保留 Markdown 格式的组件：

```jsx
// renderer/src/compositions/MarkdownRenderer.jsx

import { TypewriterText } from './TypewriterText';

export const MarkdownRenderer = ({
  content,
  wordTimings,
  currentTime
}) => {
  const renderBlock = (block, index) => {
    const baseStyle = {
      margin: '20px 40px',
      lineHeight: 1.8
    };

    switch (block.type) {
      case 'h1':
        return (
          <h1 key={index} style={{
            ...baseStyle,
            fontSize: 72,
            fontWeight: 'bold',
            textAlign: 'center',
            marginBottom: 40
          }}>
            <TypewriterText
              text={block.text}
              wordTimings={wordTimings}
              style={{ fontSize: 72, fontWeight: 'bold' }}
            />
          </h1>
        );

      case 'h2':
        return (
          <h2 key={index} style={{
            ...baseStyle,
            fontSize: 56,
            fontWeight: 'bold'
          }}>
            <TypewriterText
              text={block.text}
              wordTimings={wordTimings}
              style={{ fontSize: 56, fontWeight: 'bold' }}
            />
          </h2>
        );

      case 'p':
        return (
          <p key={index} style={{
            ...baseStyle,
            fontSize: 48
          }}>
            <TypewriterText
              text={block.text}
              wordTimings={wordTimings}
              style={{ fontSize: 48 }}
            />
          </p>
        );

      case 'ul':
        return (
          <ul key={index} style={{
            ...baseStyle,
            listStyleType: 'disc',
            paddingLeft: 60
          }}>
            {block.items.map((item, i) => (
              <li key={i} style={{ fontSize: 48, marginBottom: 16 }}>
                <TypewriterText
                  text={item}
                  wordTimings={wordTimings}
                  style={{ fontSize: 48 }}
                />
              </li>
            ))}
          </ul>
        );

      case 'code':
        return (
          <pre key={index} style={{
            ...baseStyle,
            backgroundColor: '#1e1e1e',
            padding: '20px 30px',
            borderRadius: 12,
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 36
          }}>
            <TypewriterText
              text={block.text}
              wordTimings={wordTimings}
              style={{
                fontSize: 36,
                fontFamily: 'JetBrains Mono, monospace'
              }}
            />
          </pre>
        );

      default:
        return null;
    }
  };

  return (
    <div>
      {content.map((block, index) => renderBlock(block, index))}
    </div>
  );
};
```

### 5.4 完整场景组件

#### 单场景模式组件（连续滚动）

```jsx
// web/src/compositions/SingleSceneVideo.jsx

import { AbsoluteFill, useVideoConfig, Audio } from 'remotion';
import { MarkdownRenderer } from './MarkdownRenderer';
import { AutoScrollContainer } from './AutoScrollContainer';

export const SingleSceneVideo = ({
  content,
  wordTimings,
  audioPath,
  totalDuration,
  backgroundColor = '#1a1a2e'
}) => {
  const { height, fps } = useVideoConfig();
  const durationInFrames = Math.ceil(totalDuration * fps);

  return (
    <AbsoluteFill
      style={{
        backgroundColor,
        color: '#ffffff'
      }}
    >
      {/* 背景音频 */}
      {audioPath && <Audio src={audioPath} />}

      {/* 滚动容器 + Markdown 渲染 */}
      <AutoScrollContainer
        wordTimings={wordTimings}
        viewportHeight={height}
      >
        <MarkdownRenderer
          content={content}
          wordTimings={wordTimings}
        />
      </AutoScrollContainer>
    </AbsoluteFill>
  );
};
```

#### 多场景模式组件（分页切换）

```jsx
// web/src/compositions/MultiSceneVideo.jsx

import { AbsoluteFill, Sequence, useVideoConfig, Audio } from 'remotion';
import { Scene } from './Scene';

export const MultiSceneVideo = ({
  scenes,
  transition = { type: 'fade', duration: 0.5 }
}) => {
  const { fps } = useVideoConfig();

  let currentFrame = 0;

  return (
    <AbsoluteFill>
      {scenes.map((scene, index) => {
        const sceneStartFrame = currentFrame;
        const sceneDurationFrames = Math.ceil(scene.duration * fps);

        // 累加下一个场景的起始帧
        currentFrame += sceneDurationFrames;

        return (
          <Sequence
            key={scene.id}
            from={sceneStartFrame}
            durationInFrames={sceneDurationFrames}
          >
            <Scene
              content={scene.content}
              wordTimings={scene.wordTimings}
              audioPath={scene.audioPath}
              transition={transition}
            />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
```

#### 根入口组件

```jsx
// web/src/compositions/VideoComposer.jsx

import { SingleSceneVideo } from './SingleSceneVideo';
import { MultiSceneVideo } from './MultiSceneVideo';

export const VideoComposer = ({
  renderMode,
  scenes,
  audioPath,
  wordTimings,
  totalDuration,
  config
}) => {
  if (renderMode === 'single') {
    // 单场景模式：整篇文档作为一个视频
    return (
      <SingleSceneVideo
        content={scenes[0].content}
        wordTimings={wordTimings}
        audioPath={audioPath}
        totalDuration={totalDuration}
        backgroundColor={config?.backgroundColor}
      />
    );
  } else {
    // 多场景模式：多个场景拼接
    return (
      <MultiSceneVideo
        scenes={scenes}
        transition={config?.transition}
      />
    );
  }
};
```

### 5.5 视频配置

```javascript
// renderer/src/config/videoConfig.js

export const videoConfig = {
  // 竖屏视频
  width: 1080,
  height: 1920,
  fps: 30,

  // 默认样式
  style: {
    backgroundColor: '#1a1a2e',
    textColor: '#ffffff',
    accentColor: '#e94560',

    // 字体
    fontFamily: 'Noto Sans SC',
    codeFontFamily: 'JetBrains Mono',

    // 字号
    h1FontSize: 72,
    h2FontSize: 56,
    h3FontSize: 48,
    bodyFontSize: 48,
    codeFontSize: 36,

    // 间距
    lineHeight: 1.8,
    paragraphMargin: 30,
    sidePadding: 60
  },

  // 背景配置
  background: {
    type: 'color',           // 'color' | 'image' | 'gradient'
    color: '#1a1a2e',
    imageUrl: null,
    imageFit: 'cover',       // 'cover' | 'contain' | 'fill'
    imageOpacity: 1,         // 0-1，背景图片透明度
    imageBlur: 0             // 0-20，背景图片模糊程度
  },

  // 动画配置
  animation: {
    typewriterSpeed: 0.08, // 每字符秒数
    scrollThreshold: 0.6,  // 滚动触发阈值
    cursorBlinkSpeed: 0.3  // 光标闪烁速度
  }
};
```

### 5.6 背景图片支持

#### 功能说明

支持用户上传自定义背景图片，图片会完整适配视频尺寸（1080×1920）。

#### 背景类型

| 类型 | 说明 | 配置项 |
|------|------|--------|
| **纯色背景** | 默认方式，使用纯色填充 | `backgroundColor` |
| **图片背景** | 上传自定义图片 | `backgroundImageUrl` |
| **渐变背景** | CSS 渐变效果 | `gradient` |

#### 背景图片配置项

```javascript
const backgroundConfig = {
  type: 'image',           // 背景类型
  imageUrl: '/uploads/backgrounds/bg_001.jpg',  // 图片路径
  imageFit: 'cover',       // 适配方式
  imageOpacity: 0.8,       // 透明度（可与颜色叠加）
  imageBlur: 0,            // 模糊程度
  overlayColor: '#000000', // 叠加颜色（可选）
  overlayOpacity: 0.3      // 叠加透明度
};
```

#### 图片适配方式

| 方式 | 效果 | 适用场景 |
|------|------|---------|
| `cover` | 图片等比缩放，填满容器，可能裁剪 | 推荐，确保填满屏幕 |
| `contain` | 图片等比缩放，完整显示，可能有留白 | 需要完整显示图片 |
| `fill` | 图片拉伸填满，可能变形 | 图片比例与视频一致时 |

#### Remotion 背景组件实现

```jsx
// web/src/compositions/BackgroundLayer.jsx

import { AbsoluteFill, Img, useVideoConfig, interpolate, spring } from 'remotion';

export const BackgroundLayer = ({
  type = 'color',
  color = '#1a1a2e',
  imageUrl,
  imageFit = 'cover',
  imageOpacity = 1,
  imageBlur = 0,
  overlayColor,
  overlayOpacity = 0
}) => {
  const { width, height } = useVideoConfig();

  // 计算图片样式
  const getImageStyle = () => {
    const baseStyle = {
      width: '100%',
      height: '100%',
      objectFit: imageFit,
      opacity: imageOpacity,
      filter: imageBlur > 0 ? `blur(${imageBlur}px)` : 'none'
    };

    return baseStyle;
  };

  // 计算容器样式
  const getContainerStyle = () => {
    if (type === 'image' && imageUrl) {
      return {}; // 图片背景，容器不需要背景色
    }
    return { backgroundColor: color };
  };

  return (
    <AbsoluteFill style={getContainerStyle()}>
      {/* 图片背景 */}
      {type === 'image' && imageUrl && (
        <Img
          src={imageUrl}
          style={getImageStyle()}
        />
      )}

      {/* 颜色叠加层（可选） */}
      {overlayColor && overlayOpacity > 0 && (
        <AbsoluteFill
          style={{
            backgroundColor: overlayColor,
            opacity: overlayOpacity
          }}
        />
      )}
    </AbsoluteFill>
  );
};
```

#### 带背景的场景组件

```jsx
// web/src/compositions/SingleSceneVideo.jsx（更新版）

import { AbsoluteFill, useVideoConfig, Audio } from 'remotion';
import { MarkdownRenderer } from './MarkdownRenderer';
import { AutoScrollContainer } from './AutoScrollContainer';
import { BackgroundLayer } from './BackgroundLayer';

export const SingleSceneVideo = ({
  content,
  wordTimings,
  audioPath,
  totalDuration,
  background = {}
}) => {
  const { height } = useVideoConfig();

  // 默认背景配置
  const bgConfig = {
    type: background.type || 'color',
    color: background.color || '#1a1a2e',
    imageUrl: background.imageUrl,
    imageFit: background.imageFit || 'cover',
    imageOpacity: background.imageOpacity ?? 1,
    imageBlur: background.imageBlur || 0,
    overlayColor: background.overlayColor,
    overlayOpacity: background.overlayOpacity || 0
  };

  return (
    <AbsoluteFill>
      {/* 背景层 - 最底层 */}
      <BackgroundLayer {...bgConfig} />

      {/* 内容层 - 中层 */}
      <AutoScrollContainer
        wordTimings={wordTimings}
        viewportHeight={height}
      >
        <MarkdownRenderer
          content={content}
          wordTimings={wordTimings}
          textColor={background.textColor || '#ffffff'}
        />
      </AutoScrollContainer>

      {/* 音频层 - 不可见 */}
      {audioPath && <Audio src={audioPath} />}
    </AbsoluteFill>
  );
};
```

#### 图片上传与存储

```javascript
// server/src/routes/uploads.js

import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs/promises';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// 存储配置
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads', 'backgrounds');
    await fs.mkdir(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `bg_${uuidv4()}${ext}`);
  }
});

// 文件过滤
const fileFilter = (req, file, cb) => {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('不支持的图片格式'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 最大 10MB
  }
});

// 上传背景图片
router.post('/background', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: '请选择要上传的图片'
      });
    }

    // 返回图片 URL
    const imageUrl = `/uploads/backgrounds/${req.file.filename}`;

    res.json({
      success: true,
      data: {
        url: imageUrl,
        filename: req.file.filename,
        size: req.file.size,
        mimetype: req.file.mimetype
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 删除背景图片
router.delete('/background/:filename', async (req, res) => {
  try {
    const filePath = path.join(
      process.cwd(),
      'uploads',
      'backgrounds',
      req.params.filename
    );

    await fs.unlink(filePath);
    res.json({ success: true, message: '图片已删除' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
```

#### 前端背景选择组件

```jsx
// web/src/components/BackgroundSelector.jsx

import React, { useState } from 'react';
import { Upload, Button, Slider, Select, ColorPicker, Card, Space, Image, Popconfirm } from 'antd';
import { UploadOutlined, DeleteOutlined, PictureOutlined, BgColorsOutlined } from '@ant-design/icons';
import axios from 'axios';
import './BackgroundSelector.css';

export const BackgroundSelector = ({
  value,
  onChange
}) => {
  const [uploading, setUploading] = useState(false);

  // 背景类型选项
  const typeOptions = [
    { value: 'color', label: '纯色背景' },
    { value: 'image', label: '图片背景' }
  ];

  // 适配方式选项
  const fitOptions = [
    { value: 'cover', label: '填充（可能裁剪）' },
    { value: 'contain', label: '适应（完整显示）' },
    { value: 'fill', label: '拉伸（可能变形）' }
  ];

  // 上传图片
  const handleUpload = async (file) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);

      const response = await axios.post('/api/uploads/background', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      onChange({
        ...value,
        type: 'image',
        imageUrl: response.data.data.url
      });
    } catch (error) {
      console.error('上传失败', error);
    } finally {
      setUploading(false);
    }
  };

  // 删除图片
  const handleDeleteImage = async () => {
    if (value.imageUrl) {
      const filename = value.imageUrl.split('/').pop();
      await axios.delete(`/api/uploads/background/${filename}`);
    }
    onChange({
      ...value,
      type: 'color',
      imageUrl: null
    });
  };

  return (
    <Card title="背景设置" className="background-selector">
      {/* 背景类型选择 */}
      <div className="setting-item">
        <label>背景类型</label>
        <Select
          value={value.type || 'color'}
          onChange={(type) => onChange({ ...value, type })}
          options={typeOptions}
          style={{ width: '100%' }}
        />
      </div>

      {/* 纯色背景设置 */}
      {value.type === 'color' && (
        <div className="setting-item">
          <label>背景颜色</label>
          <ColorPicker
            value={value.color || '#1a1a2e'}
            onChange={(color) => onChange({ ...value, color: color.toHexString() })}
            showText
          />
        </div>
      )}

      {/* 图片背景设置 */}
      {value.type === 'image' && (
        <>
          {/* 图片上传 */}
          <div className="setting-item">
            <label>背景图片</label>
            {value.imageUrl ? (
              <div className="image-preview">
                <Image
                  src={value.imageUrl}
                  alt="背景预览"
                  width={120}
                  height={200}
                  style={{ objectFit: 'cover', borderRadius: 8 }}
                />
                <Popconfirm
                  title="确定删除该背景图片？"
                  onConfirm={handleDeleteImage}
                >
                  <Button
                    danger
                    size="small"
                    icon={<DeleteOutlined />}
                    style={{ marginTop: 8 }}
                  >
                    删除图片
                  </Button>
                </Popconfirm>
              </div>
            ) : (
              <Upload
                accept="image/*"
                showUploadList={false}
                beforeUpload={(file) => {
                  handleUpload(file);
                  return false;
                }}
              >
                <Button icon={<UploadOutlined />} loading={uploading}>
                  上传背景图片
                </Button>
              </Upload>
            )}
          </div>

          {/* 图片适配方式 */}
          {value.imageUrl && (
            <div className="setting-item">
              <label>适配方式</label>
              <Select
                value={value.imageFit || 'cover'}
                onChange={(imageFit) => onChange({ ...value, imageFit })}
                options={fitOptions}
                style={{ width: '100%' }}
              />
            </div>
          )}

          {/* 图片透明度 */}
          {value.imageUrl && (
            <div className="setting-item">
              <label>图片透明度: {Math.round((value.imageOpacity ?? 1) * 100)}%</label>
              <Slider
                min={0}
                max={1}
                step={0.1}
                value={value.imageOpacity ?? 1}
                onChange={(imageOpacity) => onChange({ ...value, imageOpacity })}
              />
            </div>
          )}

          {/* 图片模糊 */}
          {value.imageUrl && (
            <div className="setting-item">
              <label>模糊程度: {value.imageBlur || 0}px</label>
              <Slider
                min={0}
                max={20}
                step={1}
                value={value.imageBlur || 0}
                onChange={(imageBlur) => onChange({ ...value, imageBlur })}
              />
            </div>
          )}

          {/* 叠加颜色（可选） */}
          {value.imageUrl && (
            <div className="setting-item">
              <label>叠加颜色（可选）</label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <ColorPicker
                  value={value.overlayColor || '#000000'}
                  onChange={(color) => onChange({ ...value, overlayColor: color.toHexString() })}
                  showText
                  allowClear
                />
                <Slider
                  min={0}
                  max={1}
                  step={0.1}
                  value={value.overlayOpacity || 0}
                  onChange={(overlayOpacity) => onChange({ ...value, overlayOpacity })}
                  style={{ flex: 1 }}
                />
              </div>
            </div>
          )}
        </>
      )}

      {/* 文字颜色 */}
      <div className="setting-item">
        <label>文字颜色</label>
        <ColorPicker
          value={value.textColor || '#ffffff'}
          onChange={(color) => onChange({ ...value, textColor: color.toHexString() })}
          showText
        />
      </div>
    </Card>
  );
};
```

```css
/* web/src/components/BackgroundSelector.css */

.background-selector .setting-item {
  margin-bottom: 16px;
}

.background-selector .setting-item label {
  display: block;
  margin-bottom: 8px;
  font-weight: 500;
  color: #333;
}

.background-selector .image-preview {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}
```

#### 配置数据结构

```json
{
  "background": {
    "type": "image",
    "color": "#1a1a2e",
    "imageUrl": "/uploads/backgrounds/bg_abc123.jpg",
    "imageFit": "cover",
    "imageOpacity": 0.8,
    "imageBlur": 2,
    "overlayColor": "#000000",
    "overlayOpacity": 0.3,
    "textColor": "#ffffff"
  }
}
```

#### 使用示例

```jsx
// 在 Editor 页面中使用

import { BackgroundSelector } from '@/components/BackgroundSelector';

const Editor = () => {
  const [background, setBackground] = useState({
    type: 'color',
    color: '#1a1a2e',
    textColor: '#ffffff'
  });

  return (
    <div className="editor-container">
      {/* 左侧面板 */}
      <div className="editor-panel">
        {/* 背景设置 */}
        <BackgroundSelector
          value={background}
          onChange={setBackground}
        />

        {/* ... 其他组件 */}
      </div>

      {/* 右侧预览 */}
      <div className="preview-panel">
        <VideoPreview
          scenes={scenes}
          background={background}
          // ...
        />
      </div>
    </div>
  );
};
```

---

## 六、数据库设计

### 6.1 表结构

```sql
-- 项目表
CREATE TABLE projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  markdown_content TEXT NOT NULL,
  render_mode TEXT DEFAULT 'single', -- 'single' 单场景 | 'multi' 多场景
  status TEXT DEFAULT 'draft', -- draft, processing, completed, failed
  config TEXT, -- JSON: 视频配置（背景色、字体、切换效果等）
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 场景表
CREATE TABLE scenes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  scene_order INTEGER NOT NULL,
  content TEXT NOT NULL, -- JSON: 解析后的内容
  plain_text TEXT NOT NULL,
  audio_path TEXT,
  audio_duration REAL,
  word_timings TEXT, -- JSON: 字符时间点
  FOREIGN KEY (project_id) REFERENCES projects(id)
);

-- 任务表
CREATE TABLE tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  type TEXT NOT NULL, -- tts, render, compose
  status TEXT DEFAULT 'pending', -- pending, processing, completed, failed
  progress INTEGER DEFAULT 0,
  error_message TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  started_at DATETIME,
  completed_at DATETIME,
  FOREIGN KEY (project_id) REFERENCES projects(id)
);

-- 视频输出表
CREATE TABLE videos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  file_path TEXT NOT NULL,
  file_size INTEGER,
  duration REAL,
  resolution TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (project_id) REFERENCES projects(id)
);

-- 生成记录表
CREATE TABLE generation_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  project_title TEXT NOT NULL,
  render_mode TEXT NOT NULL,           -- 'single' | 'multi'
  status TEXT DEFAULT 'pending',       -- pending, processing, completed, failed
  progress INTEGER DEFAULT 0,          -- 0-100
  progress_message TEXT,               -- 当前进度描述
  config TEXT,                         -- JSON: 生成时的配置快照
  video_id INTEGER,                    -- 关联的视频 ID
  duration REAL,                       -- 视频时长（秒）
  file_size INTEGER,                   -- 文件大小（字节）
  resolution TEXT,                     -- 分辨率
  error_message TEXT,                  -- 失败时的错误信息
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  started_at DATETIME,
  completed_at DATETIME,
  failed_at DATETIME,
  FOREIGN KEY (project_id) REFERENCES projects(id),
  FOREIGN KEY (video_id) REFERENCES videos(id)
);

-- 生成日志表
CREATE TABLE generation_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  record_id INTEGER NOT NULL,
  level TEXT DEFAULT 'info',           -- info, warn, error
  message TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (record_id) REFERENCES generation_records(id)
);
```

#### config 字段结构

```json
{
  "renderMode": "single",
  "style": {
    "backgroundColor": "#1a1a2e",
    "textColor": "#ffffff"
  },
  "transition": {
    "type": "fade",
    "duration": 0.5
  },
  "tts": {
    "voice": "zh-CN-XiaoxiaoNeural"
  }
}
```

### 6.2 数据访问层

```javascript
// server/src/db/database.js

import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';

const dbPath = path.join(process.cwd(), 'data', 'video-composer.db');
let db = null;

// 初始化数据库（异步）
export async function initDatabase() {
  const SQL = await initSqlJs();

  // 尝试加载现有数据库
  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // 运行迁移
  runMigrations();
  console.log('数据库初始化完成');
  return db;
}

// 保存数据库到文件
export function saveDatabase() {
  if (!db) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(dbPath, buffer);
}

// 获取数据库实例
export function getDb() {
  return db;
}

// 初始化表
function runMigrations() {
  const migrations = [
    `CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      markdown_content TEXT NOT NULL,
      render_mode TEXT DEFAULT 'single',
      status TEXT DEFAULT 'draft',
      config TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS scenes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      scene_order INTEGER NOT NULL,
      content TEXT NOT NULL,
      plain_text TEXT NOT NULL,
      audio_path TEXT,
      audio_duration REAL,
      word_timings TEXT,
      FOREIGN KEY (project_id) REFERENCES projects(id)
    )`,

    `CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      progress INTEGER DEFAULT 0,
      error_message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      completed_at DATETIME,
      FOREIGN KEY (project_id) REFERENCES projects(id)
    )`,

    `CREATE TABLE IF NOT EXISTS videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      file_path TEXT NOT NULL,
      file_size INTEGER,
      duration REAL,
      resolution TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id)
    )`,

    `CREATE TABLE IF NOT EXISTS generation_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      project_title TEXT NOT NULL,
      render_mode TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      progress INTEGER DEFAULT 0,
      progress_message TEXT,
      config TEXT,
      video_id INTEGER,
      duration REAL,
      file_size INTEGER,
      resolution TEXT,
      error_message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      started_at DATETIME,
      completed_at DATETIME,
      failed_at DATETIME,
      FOREIGN KEY (project_id) REFERENCES projects(id),
      FOREIGN KEY (video_id) REFERENCES videos(id)
    )`,

    `CREATE TABLE IF NOT EXISTS generation_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      record_id INTEGER NOT NULL,
      level TEXT DEFAULT 'info',
      message TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (record_id) REFERENCES generation_records(id)
    )`
  ];

  migrations.forEach(sql => db.run(sql));
  saveDatabase();
}

// 辅助函数：执行查询并返回所有结果
function queryAll(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const results = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

// 辅助函数：执行查询并返回单个结果
function queryOne(sql, params = []) {
  const results = queryAll(sql, params);
  return results.length > 0 ? results[0] : null;
}

// 辅助函数：执行 SQL 并保存
function runSql(sql, params = []) {
  db.run(sql, params);
  saveDatabase();
  // 注意：sql.js 的 last_insert_rowid() 可能不可靠
  // 建议通过查询获取新创建的记录
  const lastIdResult = db.exec('SELECT last_insert_rowid() as id');
  const lastInsertRowid = lastIdResult[0]?.values[0]?.[0];
  return { lastInsertRowid };
}

// 项目操作
export const ProjectModel = {
  create(data) {
    runSql(`
      INSERT INTO projects (title, markdown_content, config)
      VALUES (?, ?, ?)
    `, [data.title, data.markdownContent, data.config ? JSON.stringify(data.config) : null]);

    // sql.js 的 last_insert_rowid() 不可靠，改用查询获取新记录
    // 通过标题和内容查找刚创建的记录（按 ID 降序取最新一条）
    const result = queryOne(
      'SELECT * FROM projects WHERE title = ? AND markdown_content = ? ORDER BY id DESC LIMIT 1',
      [data.title, data.markdownContent]
    );
    return result;
  },

  findById(id) {
    return queryOne('SELECT * FROM projects WHERE id = ?', [id]);
  },

  findAll() {
    return queryAll('SELECT * FROM projects ORDER BY updated_at DESC');
  },

  update(id, data) {
    return runSql(`
      UPDATE projects
      SET title = ?,
          markdown_content = ?,
          config = ?,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [data.title, data.markdownContent, data.config ? JSON.stringify(data.config) : null, id]);
  },

  updateStatus(id, status) {
    return runSql(`
      UPDATE projects SET status = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [status, id]);
  }
};

// 场景操作
export const SceneModel = {
  createMany(scenes) {
    for (const item of scenes) {
      db.run(`
        INSERT INTO scenes (project_id, scene_order, content, plain_text)
        VALUES (?, ?, ?, ?)
      `, [item.projectId, item.sceneOrder, item.content, item.plainText]);
    }
    saveDatabase();
  },

  findByProjectId(projectId) {
    return queryAll(`
      SELECT * FROM scenes WHERE project_id = ?
      ORDER BY scene_order ASC
    `, [projectId]);
  },

  updateAudio(sceneId, audioPath, duration, wordTimings) {
    return runSql(`
      UPDATE scenes
      SET audio_path = ?,
          audio_duration = ?,
          word_timings = ?
      WHERE id = ?
    `, [audioPath, duration, JSON.stringify(wordTimings), sceneId]);
  }
};

// 生成记录操作
export const RecordModel = {
  create(data) {
    return runSql(`
      INSERT INTO generation_records (project_id, project_title, render_mode, config)
      VALUES (?, ?, ?, ?)
    `, [data.projectId, data.projectTitle, data.renderMode, data.config ? JSON.stringify(data.config) : null]);
  },

  findById(id) {
    return queryOne('SELECT * FROM generation_records WHERE id = ?', [id]);
  },

  findAll({ status, projectId, limit, offset }) {
    let sql = 'SELECT * FROM generation_records WHERE 1=1';
    const params = [];

    if (status) {
      sql += ' AND status = ?';
      params.push(status);
    }
    if (projectId) {
      sql += ' AND project_id = ?';
      params.push(projectId);
    }

    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    return queryAll(sql, params);
  },

  count({ status, projectId }) {
    let sql = 'SELECT COUNT(*) as count FROM generation_records WHERE 1=1';
    const params = [];

    if (status) {
      sql += ' AND status = ?';
      params.push(status);
    }
    if (projectId) {
      sql += ' AND project_id = ?';
      params.push(projectId);
    }

    const result = queryOne(sql, params);
    return result ? result.count : 0;
  },

  updateStatus(id, status, progress = null, progressMessage = null) {
    const updates = ['status = ?', 'updated_at = CURRENT_TIMESTAMP'];
    const params = [status];

    if (progress !== null) {
      updates.push('progress = ?');
      params.push(progress);
    }
    if (progressMessage !== null) {
      updates.push('progress_message = ?');
      params.push(progressMessage);
    }
    if (status === 'processing') {
      updates.push('started_at = CURRENT_TIMESTAMP');
    }
    if (status === 'completed') {
      updates.push('completed_at = CURRENT_TIMESTAMP');
    }
    if (status === 'failed') {
      updates.push('failed_at = CURRENT_TIMESTAMP');
    }

    params.push(id);
    return runSql(`
      UPDATE generation_records SET ${updates.join(', ')} WHERE id = ?
    `, params);
  },

  updateVideo(id, videoId, duration, fileSize) {
    return runSql(`
      UPDATE generation_records
      SET video_id = ?, duration = ?, file_size = ?, status = 'completed'
      WHERE id = ?
    `, [videoId, duration, fileSize, id]);
  },

  delete(id) {
    return runSql('DELETE FROM generation_records WHERE id = ?', [id]);
  }
};

// 生成日志操作
export const LogModel = {
  create(recordId, level, message) {
    return runSql(`
      INSERT INTO generation_logs (record_id, level, message)
      VALUES (?, ?, ?)
    `, [recordId, level, message]);
  },

  findByRecordId(recordId) {
    return queryAll(`
      SELECT * FROM generation_logs WHERE record_id = ?
      ORDER BY created_at ASC
    `, [recordId]);
  }
};
```

### 6.3 数据库初始化脚本

独立运行的数据库初始化脚本，可通过命令行执行：

```javascript
// server/scripts/init-db.js

import initSqlJs from 'sql.js';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 数据库文件路径
const dataDir = path.join(__dirname, '../data');
const dbPath = path.join(dataDir, 'video-composer.db');

let db = null;

// 保存数据库到文件
function saveDatabase() {
  if (!db) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  fs.writeFileSync(dbPath, buffer);
}

// 辅助函数：执行查询并返回所有结果
function queryAll(sql, params = []) {
  db.run(sql, params);
  const results = [];
  const stmt = db.prepare(sql);
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

// 辅助函数：执行查询并返回单个结果
function queryOne(sql, params = []) {
  const results = queryAll(sql, params);
  return results.length > 0 ? results[0] : null;
}

// 初始化数据库连接
async function connectDatabase() {
  const SQL = await initSqlJs();

  // 确保 data 目录存在
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
    console.log('✓ 创建 data 目录');
  }

  // 尝试加载现有数据库
  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  return db;
}

// 表结构定义
const tables = [
  {
    name: 'projects',
    sql: `CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      markdown_content TEXT NOT NULL,
      render_mode TEXT DEFAULT 'single',
      status TEXT DEFAULT 'draft',
      config TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`
  },
  {
    name: 'scenes',
    sql: `CREATE TABLE IF NOT EXISTS scenes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      scene_order INTEGER NOT NULL,
      content TEXT NOT NULL,
      plain_text TEXT NOT NULL,
      audio_path TEXT,
      audio_duration REAL,
      word_timings TEXT,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    )`
  },
  {
    name: 'tasks',
    sql: `CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      progress INTEGER DEFAULT 0,
      error_message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      started_at DATETIME,
      completed_at DATETIME,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    )`
  },
  {
    name: 'videos',
    sql: `CREATE TABLE IF NOT EXISTS videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      file_path TEXT NOT NULL,
      file_size INTEGER,
      duration REAL,
      resolution TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    )`
  },
  {
    name: 'generation_records',
    sql: `CREATE TABLE IF NOT EXISTS generation_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL,
      project_title TEXT NOT NULL,
      render_mode TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      progress INTEGER DEFAULT 0,
      progress_message TEXT,
      config TEXT,
      video_id INTEGER,
      duration REAL,
      file_size INTEGER,
      resolution TEXT,
      error_message TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      started_at DATETIME,
      completed_at DATETIME,
      failed_at DATETIME,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
      FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE SET NULL
    )`
  },
  {
    name: 'generation_logs',
    sql: `CREATE TABLE IF NOT EXISTS generation_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      record_id INTEGER NOT NULL,
      level TEXT DEFAULT 'info',
      message TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (record_id) REFERENCES generation_records(id) ON DELETE CASCADE
    )`
  }
];

// 索引定义
const indexes = [
  'CREATE INDEX IF NOT EXISTS idx_scenes_project_id ON scenes(project_id)',
  'CREATE INDEX IF NOT EXISTS idx_tasks_project_id ON tasks(project_id)',
  'CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status)',
  'CREATE INDEX IF NOT EXISTS idx_videos_project_id ON videos(project_id)',
  'CREATE INDEX IF NOT EXISTS idx_records_project_id ON generation_records(project_id)',
  'CREATE INDEX IF NOT EXISTS idx_records_status ON generation_records(status)',
  'CREATE INDEX IF NOT EXISTS idx_records_created_at ON generation_records(created_at)',
  'CREATE INDEX IF NOT EXISTS idx_logs_record_id ON generation_logs(record_id)'
];

// 初始化数据库
async function initDatabase() {
  console.log('开始初始化数据库...');
  console.log(`数据库路径: ${dbPath}`);

  await connectDatabase();

  // 创建表
  for (const table of tables) {
    db.run(table.sql);
    console.log(`✓ 创建表: ${table.name}`);
  }

  // 创建索引
  for (const indexSql of indexes) {
    db.run(indexSql);
  }
  console.log(`✓ 创建 ${indexes.length} 个索引`);

  // 保存数据库
  saveDatabase();

  console.log('\n数据库初始化完成！');
  console.log('-----------------------------------');

  // 显示表信息
  const tableInfo = queryAll(`
    SELECT name FROM sqlite_master
    WHERE type='table' AND name NOT LIKE 'sqlite_%'
    ORDER BY name
  `);

  console.log('已创建的表:');
  tableInfo.forEach(row => {
    const countResult = queryOne(`SELECT COUNT(*) as count FROM ${row.name}`);
    console.log(`  - ${row.name}: ${countResult.count} 条记录`);
  });
}

// 重置数据库（危险操作）
async function resetDatabase() {
  console.log('警告：即将删除所有表并重新创建...');

  await connectDatabase();

  for (const table of tables) {
    db.run(`DROP TABLE IF EXISTS ${table.name}`);
    console.log(`✓ 删除表: ${table.name}`);
  }

  saveDatabase();
  console.log('所有表已删除，正在重新创建...');
  await initDatabase();
}

// 显示状态
async function showStatus() {
  console.log(`数据库路径: ${dbPath}`);
  console.log(`数据库存在: ${fs.existsSync(dbPath) ? '是' : '否'}`);

  if (fs.existsSync(dbPath)) {
    const stats = fs.statSync(dbPath);
    console.log(`文件大小: ${(stats.size / 1024).toFixed(2)} KB`);

    await connectDatabase();

    const tableInfo = queryAll(`
      SELECT name FROM sqlite_master
      WHERE type='table' AND name NOT LIKE 'sqlite_%'
      ORDER BY name
    `);

    console.log('\n数据表:');
    tableInfo.forEach(row => {
      const countResult = queryOne(`SELECT COUNT(*) as count FROM ${row.name}`);
      console.log(`  - ${row.name}: ${countResult.count} 条记录`);
    });
  }
}

// 主函数
async function main() {
  const args = process.argv.slice(2);

  if (args.includes('--reset') || args.includes('-r')) {
    await resetDatabase();
  } else if (args.includes('--help') || args.includes('-h')) {
    console.log(`
数据库初始化脚本

用法:
  node scripts/init-db.js [选项]

选项:
  -h, --help    显示帮助信息
  -r, --reset   重置数据库（删除所有表并重新创建）
  -s, --status  显示数据库状态

示例:
  node scripts/init-db.js           # 初始化数据库
  node scripts/init-db.js --reset   # 重置数据库
  node scripts/init-db.js --status  # 查看状态
`);
  } else if (args.includes('--status') || args.includes('-s')) {
    await showStatus();
  } else {
    await initDatabase();
  }
}

main().catch(console.error);
```

#### 使用方法

```bash
# 进入 server 目录
cd server

# 初始化数据库
node scripts/init-db.js

# 重置数据库（清空所有数据）
node scripts/init-db.js --reset

# 查看数据库状态
node scripts/init-db.js --status

# 显示帮助
node scripts/init-db.js --help
```

#### package.json 脚本配置

```json
{
  "scripts": {
    "db:init": "node scripts/init-db.js",
    "db:reset": "node scripts/init-db.js --reset",
    "db:status": "node scripts/init-db.js --status"
  }
}
```

---

## 七、API 接口设计

### 7.1 接口列表

| 方法 | 路径 | 描述 |
|------|------|------|
| **项目管理** | | |
| GET | /api/projects | 获取项目列表 |
| POST | /api/projects | 创建项目 |
| GET | /api/projects/:id | 获取项目详情 |
| PUT | /api/projects/:id | 更新项目 |
| DELETE | /api/projects/:id | 删除项目 |
| POST | /api/projects/:id/parse | 解析 Markdown |
| POST | /api/projects/:id/generate-tts | 生成语音 |
| POST | /api/projects/:id/render | 渲染视频 |
| **生成记录** | | |
| GET | /api/records | 获取生成记录列表 |
| GET | /api/records/:id | 获取生成记录详情 |
| DELETE | /api/records/:id | 删除生成记录 |
| POST | /api/records/:id/rerun | 重新生成 |
| GET | /api/records/:id/logs | 获取生成日志 |
| **任务与视频** | | |
| GET | /api/tasks/:id/status | 获取任务状态 |
| GET | /api/videos/:id/download | 下载视频 |
| **文件上传** | | |
| POST | /api/uploads/background | 上传背景图片 |
| DELETE | /api/uploads/background/:filename | 删除背景图片 |

### 7.2 接口实现示例

```javascript
// server/src/routes/projects.js

import express from 'express';
import { ProjectModel, SceneModel } from '../db/database.js';
import { MarkdownParser } from '../parser/markdownParser.js';
import { TTSService } from '../tts/ttsService.js';
import { VideoRenderer } from '../renderer/videoRenderer.js';

const router = express.Router();
const parser = new MarkdownParser();
const ttsService = new TTSService();
const videoRenderer = new VideoRenderer();

// 创建项目
router.post('/', async (req, res) => {
  try {
    const { title, markdownContent, config } = req.body;

    const result = ProjectModel.create({
      title,
      markdownContent,
      config: JSON.stringify(config || {})
    });

    res.status(201).json({
      success: true,
      data: { id: result.lastInsertRowid }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 解析 Markdown
router.post('/:id/parse', async (req, res) => {
  try {
    const project = ProjectModel.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    const { scenes } = parser.parse(project.markdown_content);

    // 保存场景
    const sceneData = scenes.map((scene, index) => ({
      projectId: project.id,
      sceneOrder: index,
      content: JSON.stringify(scene.content),
      plainText: scene.plainText
    }));

    SceneModel.createMany(sceneData);

    res.json({
      success: true,
      data: { scenes, totalScenes: scenes.length }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 生成语音
router.post('/:id/generate-tts', async (req, res) => {
  try {
    const project = ProjectModel.findById(req.params.id);
    const scenes = SceneModel.findByProjectId(project.id);

    // 异步生成所有场景的语音
    for (const scene of scenes) {
      const result = await ttsService.generate(scene.plain_text, scene.id);
      const wordTimings = ttsService.calculateWordTimings(
        scene.plain_text,
        result.duration
      );

      SceneModel.updateAudio(
        scene.id,
        result.audioPath,
        result.duration,
        wordTimings
      );
    }

    res.json({ success: true, message: 'TTS generated for all scenes' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 渲染视频
router.post('/:id/render', async (req, res) => {
  try {
    const project = ProjectModel.findById(req.params.id);
    const scenes = SceneModel.findByProjectId(project.id);

    // 启动渲染任务
    const taskId = await videoRenderer.startRenderTask(project, scenes);

    ProjectModel.updateStatus(project.id, 'processing');

    res.json({
      success: true,
      data: { taskId }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
```

### 7.3 生成记录接口实现

```javascript
// server/src/routes/records.js

import express from 'express';
import { RecordModel, LogModel } from '../db/database.js';
import { VideoRenderer } from '../renderer/videoRenderer.js';

const router = express.Router();
const videoRenderer = new VideoRenderer();

// 获取生成记录列表
router.get('/', async (req, res) => {
  try {
    const { page = 1, pageSize = 10, status, projectId } = req.query;
    const offset = (page - 1) * pageSize;

    const records = RecordModel.findAll({
      status,
      projectId,
      limit: parseInt(pageSize),
      offset
    });

    const total = RecordModel.count({ status, projectId });

    res.json({
      success: true,
      data: {
        records,
        total,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 获取生成记录详情
router.get('/:id', async (req, res) => {
  try {
    const record = RecordModel.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, error: 'Record not found' });
    }

    // 获取生成日志
    const logs = LogModel.findByRecordId(req.params.id);

    res.json({
      success: true,
      data: {
        record,
        logs
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 删除生成记录
router.delete('/:id', async (req, res) => {
  try {
    const record = RecordModel.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, error: 'Record not found' });
    }

    // 如果正在处理中，不允许删除
    if (record.status === 'processing') {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete a processing record'
      });
    }

    RecordModel.delete(req.params.id);

    res.json({ success: true, message: 'Record deleted' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 重新生成
router.post('/:id/rerun', async (req, res) => {
  try {
    const record = RecordModel.findById(req.params.id);
    if (!record) {
      return res.status(404).json({ success: false, error: 'Record not found' });
    }

    // 创建新的生成记录
    const newRecord = RecordModel.create({
      projectId: record.project_id,
      projectTitle: record.project_title,
      renderMode: record.render_mode,
      config: record.config,
      status: 'pending'
    });

    // 启动渲染任务
    await videoRenderer.startRenderTask(newRecord.id);

    res.json({
      success: true,
      data: { recordId: newRecord.id }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// 获取生成日志
router.get('/:id/logs', async (req, res) => {
  try {
    const logs = LogModel.findByRecordId(req.params.id);

    res.json({
      success: true,
      data: { logs }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;
```

---

## 八、前端界面设计

### 8.1 页面结构

#### 编辑器页面

```
┌─────────────────────────────────────────────────────────────────┐
│  Logo          项目列表    新建项目    生成记录    设置    用户  │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────────────┐    ┌───────────────────────────────┐ │
│  │  渲染模式切换        │    │                               │ │
│  │  ○ 单场景 ○ 多场景   │    │         实时预览窗口           │ │
│  ├──────────────────────┤    │                               │ │
│  │                      │    │     ┌─────────────────┐       │ │
│  │    Markdown 编辑器    │    │     │ 模拟手机屏幕    │       │ │
│  │                      │    │     │                 │       │ │
│  │                      │    │     │  视频预览内容   │       │ │
│  │                      │    │     │                 │       │ │
│  │                      │    │     └─────────────────┘       │ │
│  │                      │    │                               │ │
│  ├──────────────────────┤    ├───────────────────────────────┤ │
│  │  场景列表            │    │  生成控制面板                  │ │
│  │  ┌────────────────┐  │    │  ┌─────────────────────────┐  │ │
│  │  │ 场景 1: 标题   │  │    │  │ [解析] [生成语音]       │  │ │
│  │  │ 场景 2: 内容   │  │    │  │ [开始渲染] [下载视频]   │  │ │
│  │  │ 场景 3: 列表   │  │    │  └─────────────────────────┘  │ │
│  │  └────────────────┘  │    │                               │ │
│  └──────────────────────┘    └───────────────────────────────┘ │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

#### 生成记录列表页面

```
┌─────────────────────────────────────────────────────────────────┐
│  Logo          项目列表    新建项目    生成记录    设置    用户  │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  生成记录                                                        │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │ 筛选: [全部状态 ▼]    [搜索项目名称...]        [刷新]     │ │
│  ├───────────────────────────────────────────────────────────┤ │
│  │ 项目名称   │  状态  │  渲染模式  │  时长  │  创建时间  │ 操作 │
│  ├────────────┼────────┼────────────┼────────┼────────────┼──────┤
│  │ 测试项目1  │ ✓ 已完成│  单场景   │ 45秒  │ 03-09 10:30│ 详情 │
│  │ 测试项目2  │ ⏳ 生成中│  多场景   │  -    │ 03-09 10:25│ 详情 │
│  │ 测试项目3  │ ✗ 失败  │  单场景   │  -    │ 03-09 10:20│ 详情 │
│  │ 测试项目4  │ ○ 等待中│  多场景   │  -    │ 03-09 10:15│ 详情 │
│  └───────────────────────────────────────────────────────────┘ │
│                                                                 │
│                              [1] [2] [3] ... [10]    共 45 条   │
└─────────────────────────────────────────────────────────────────┘
```

#### 生成记录详情页面

```
┌─────────────────────────────────────────────────────────────────┐
│  ← 返回列表                              生成记录详情           │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │ 基本信息                                                   │ │
│  │ 项目名称: 测试项目1      状态: ✓ 已完成                    │ │
│  │ 渲染模式: 单场景         视频时长: 45.2 秒                 │ │
│  │ 分辨率: 1080×1920        文件大小: 12.5 MB                 │ │
│  │ TTS语音: 晓晓            创建时间: 2024-03-09 10:30:00    │ │
│  │                          完成时间: 2024-03-09 10:31:25    │ │
│  └───────────────────────────────────────────────────────────┘ │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │ 生成日志                                                   │ │
│  │ ───────────────────────────────────────────────────────── │ │
│  │ 10:30:00 [INFO] 开始生成视频...                           │ │
│  │ 10:30:05 [INFO] Markdown 解析完成                         │ │
│  │ 10:30:10 [INFO] TTS 语音生成中...                         │ │
│  │ 10:30:45 [INFO] TTS 语音生成完成，时长: 45.2秒            │ │
│  │ 10:30:50 [INFO] 开始渲染视频帧...                         │ │
│  │ 10:31:20 [INFO] 视频帧渲染完成                            │ │
│  │ 10:31:25 [INFO] 视频编码完成，输出文件: output.mp4        │ │
│  └───────────────────────────────────────────────────────────┘ │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐ │
│  │ 操作                                                       │ │
│  │  [下载视频]  [重新生成]  [删除记录]                        │ │
│  └───────────────────────────────────────────────────────────┘ │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

### 8.2 核心组件

```jsx
// web/src/pages/Editor.jsx

import { useState, useCallback } from 'react';
import { useProjectStore } from '@/stores/project';
import { MarkdownEditor } from '@/components/MarkdownEditor';
import { SceneList } from '@/components/SceneList';
import { VideoPreview } from '@/components/VideoPreview';
import { ControlPanel } from '@/components/ControlPanel';
import { RenderModeSelector } from '@/components/RenderModeSelector';
import './Editor.css';

export const Editor = () => {
  const {
    projectId,
    projectStatus,
    scenes,
    parseMarkdown,
    generateTTS,
    renderVideo,
  } = useProjectStore();

  const [markdownContent, setMarkdownContent] = useState('');
  const [activeScene, setActiveScene] = useState(null);
  const [previewTime, setPreviewTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [renderMode, setRenderMode] = useState('single');

  // 解析 Markdown
  const handleParse = useCallback(async () => {
    const result = await parseMarkdown(markdownContent, renderMode);
    // scenes 会通过 store 更新
  }, [markdownContent, renderMode, parseMarkdown]);

  // 生成 TTS
  const handleGenerateTTS = useCallback(async () => {
    await generateTTS();
  }, [generateTTS]);

  // 渲染视频
  const handleRender = useCallback(async () => {
    await renderVideo();
  }, [renderVideo]);

  // 下载视频
  const handleDownload = useCallback(() => {
    window.open(`/api/videos/${projectId}/download`);
  }, [projectId]);

  return (
    <div className="editor-container">
      {/* 左侧面板 */}
      <div className="editor-panel">
        {/* 渲染模式选择 - 放在编辑器上方 */}
        <RenderModeSelector
          value={renderMode}
          onChange={setRenderMode}
        />

        {/* Markdown 编辑器 */}
        <MarkdownEditor
          value={markdownContent}
          onChange={setMarkdownContent}
          onParse={handleParse}
        />

        {/* 场景列表 */}
        <SceneList
          scenes={scenes}
          activeScene={activeScene}
          onSelect={setActiveScene}
        />
      </div>

      {/* 右侧面板 */}
      <div className="preview-panel">
        {/* 视频预览 */}
        <VideoPreview
          scenes={scenes}
          currentTime={previewTime}
          isPlaying={isPlaying}
          renderMode={renderMode}
          onTimeChange={setPreviewTime}
          onPlayStateChange={setIsPlaying}
        />

        {/* 控制面板 */}
        <ControlPanel
          projectId={projectId}
          status={projectStatus}
          onGenerateTTS={handleGenerateTTS}
          onRender={handleRender}
          onDownload={handleDownload}
        />
      </div>
    </div>
  );
};
```

### 8.2 Markdown 编辑器组件

> **注意**：项目使用 `@uiw/react-md-editor` 作为 Markdown 编辑器，支持实时预览、语法高亮等功能。

```jsx
// web/src/components/Editor/MarkdownEditor.jsx

import MDEditor from '@uiw/react-md-editor';
import './MarkdownEditor.css';

export function MarkdownEditor({ value, onChange, height = '100%' }) {
  return (
    <div className="markdown-editor-container" style={{ height }} data-color-mode="light">
      <MDEditor
        value={value}
        onChange={(val) => onChange?.(val || '')}
        height="100%"
        preview="live"  // 实时预览模式
        enableScroll={true}
        hideToolbar={false}
        visibleDragbar={false}
      />
    </div>
  );
}

export default MarkdownEditor;
```

```css
/* web/src/components/Editor/MarkdownEditor.css */

.markdown-editor-container {
  border-radius: 8px;
  overflow: hidden;
  background: #fff;
}

.markdown-editor-container .w-md-editor {
  border: none;
  box-shadow: none;
}

.markdown-editor-container .w-md-editor-toolbar {
  background: #f5f5f5;
  border-bottom: 1px solid #e8e8e8;
}

.markdown-editor-container .w-md-editor-content {
  min-height: 300px;
}

/* 预览区域样式 */
.markdown-editor-container .w-md-editor-preview {
  padding: 16px;
  background: #fafafa;
}
```

**功能特点**：
- 左右分栏：左侧编辑，右侧实时预览
- 工具栏：支持常用 Markdown 语法快捷操作
- 语法高亮：代码块自动高亮
- 滚动同步：编辑和预览区域滚动联动

**依赖安装**：
```bash
pnpm add @uiw/react-md-editor
```

### 8.3 渲染模式选择组件

```jsx
// web/src/components/RenderModeSelector.jsx

import React from 'react';
import { Radio, Card } from 'antd';
import { PlayCircleOutlined, AppstoreOutlined } from '@ant-design/icons';
import './RenderModeSelector.css';

export const RenderModeSelector = ({
  value,
  onChange,
}) => {
  return (
    <Card size="small" title="渲染模式" className="render-mode-selector">
      <Radio.Group value={value} onChange={(e) => onChange(e.target.value)}>
        <Radio.Button value="single">
          <PlayCircleOutlined /> 单场景（连续滚动）
        </Radio.Button>
        <Radio.Button value="multi">
          <AppstoreOutlined /> 多场景（分页切换）
        </Radio.Button>
      </Radio.Group>

      <div className="mode-description">
        {value === 'single' ? (
          <p>长文本持续滚动，打字机一直输出，适合朗读类视频</p>
        ) : (
          <p>按 --- 分割场景，场景间有切换效果，适合分段讲解</p>
        )}
      </div>
    </Card>
  );
};
```

### 8.4 实时预览组件（使用 Remotion Player）

```jsx
// web/src/components/Preview/VideoPreview.jsx

import React, { useMemo } from 'react';
import { Player } from '@remotion/player';
import { VideoComposer } from '@/compositions/VideoComposer';
import './VideoPreview.css';

export const VideoPreview = ({
  scenes,
  wordTimings,
  audioPath,
  renderMode,
  config,
}) => {
  // 计算总帧数
  const totalDuration = useMemo(() => {
    return scenes.reduce((sum, scene) => sum + scene.duration, 0);
  }, [scenes]);

  const totalFrames = Math.ceil(totalDuration * 30); // 30 fps

  return (
    <div className="video-preview">
      {/* 手机框架 */}
      <div className="phone-frame">
        <Player
          component={VideoComposer}
          inputProps={{
            scenes,
            wordTimings,
            audioPath,
            renderMode,
            config,
          }}
          durationInFrames={totalFrames}
          compositionWidth={1080}
          compositionHeight={1920}
          fps={30}
          style={{
            width: '100%',
            height: '100%',
            borderRadius: 12,
          }}
          controls
          loop
        />
      </div>
    </div>
  );
};
```

**优势**：
- 预览效果与最终渲染完全一致（使用同一个 VideoComposer 组件）
- Remotion Player 自带播放控制、进度条、全屏等功能
- 无需手动实现时间同步逻辑

### 8.5 打字机效果组件

```jsx
// web/src/compositions/TypewriterText.jsx

import React, { useMemo, useState, useEffect } from 'react';
import './TypewriterText.css';

export const TypewriterText = ({
  text,
  segments,
  progress,
}) => {
  // 光标闪烁状态
  const [isBlinking, setIsBlinking] = useState(true);

  // 打字时光标常亮，完成时闪烁
  useEffect(() => {
    setIsBlinking(progress >= 1);
  }, [progress]);

  // 计算可见字符数
  const visibleCharCount = useMemo(() => {
    return Math.floor(text.length * progress);
  }, [text, progress]);

  // 如果没有分段，使用简单渲染
  if (!segments || segments.length === 0) {
    const visibleText = text.slice(0, visibleCharCount);
    return (
      <span className="typewriter-text">
        <span className="visible-text">{visibleText}</span>
        <span className={`cursor ${isBlinking ? 'blink' : ''}`}>|</span>
      </span>
    );
  }

  // 分段渲染（支持不同颜色）
  let charOffset = 0;
  const renderedSegments = segments.map((segment, index) => {
    const segmentStart = charOffset;
    const segmentEnd = charOffset + segment.text.length;
    charOffset = segmentEnd;

    // 计算当前 segment 的可见部分
    const visibleStart = Math.max(0, visibleCharCount - segmentStart);
    const visibleLength = Math.min(
      segment.text.length,
      Math.max(0, visibleCharCount - segmentStart)
    );

    const visibleText = segment.text.slice(0, visibleLength);

    // 如果这个 segment 还没开始显示，不渲染
    if (visibleCharCount <= segmentStart) {
      return null;
    }

    return (
      <span
        key={index}
        style={{
          color: segment.style.color || 'inherit',
          fontWeight: segment.style.fontWeight || 'normal',
          fontStyle: segment.style.fontStyle || 'normal',
        }}
      >
        {visibleText}
      </span>
    );
  });

  // 找到光标应该出现的位置（最后一个可见字符后）
  const cursorPosition = segments.findIndex((segment, index) => {
    let offset = 0;
    for (let i = 0; i < index; i++) {
      offset += segments[i].text.length;
    }
    return visibleCharCount >= offset && visibleCharCount < offset + segment.text.length;
  });

  return (
    <span className="typewriter-text">
      {renderedSegments}
      <span className={`cursor ${isBlinking ? 'blink' : ''}`}>|</span>
    </span>
  );
};
```

#### 使用示例

```jsx
// 在 MarkdownRenderer 中使用
<TypewriterText
  text={block.text}
  segments={block.segments}
  progress={getTypewriterProgress(sceneIndex, blockIndex)}
/>

// segments 数据结构示例
const segments = [
  { text: '这是', style: {} },
  { text: '白色', style: { color: '#ffffff' } },
  { text: '和', style: {} },
  { text: '黄色', style: { color: '#ffff00' } },
  { text: '文字', style: {} }
];
```

```css
/* web/src/components/TypewriterText.css */

.typewriter-text {
  display: inline;
}

.cursor {
  color: #e94560;
  margin-left: 2px;
}

.cursor.blink {
  animation: blink 1s infinite;
}

@keyframes blink {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0; }
}
```

### 8.6 自动滚动容器组件

```jsx
// web/src/components/AutoScrollContainer.jsx

import React, { useRef, useEffect } from 'react';
import './AutoScrollContainer.css';

export const AutoScrollContainer = ({
  offset,
  children,
}) => {
  const containerRef = useRef(null);

  useEffect(() => {
    // 平滑滚动
    if (containerRef.current) {
      containerRef.current.style.transform = `translateY(-${offset}px)`;
    }
  }, [offset]);

  return (
    <div className="auto-scroll-container">
      <div ref={containerRef} className="scroll-content">
        {children}
      </div>
    </div>
  );
};
```

### 8.7 状态管理 (Zustand)

```js
// web/src/stores/project.js

import { create } from 'zustand';
import { projectApi } from '@/api/project';

export const useProjectStore = create((set, get) => ({
  projectId: null,
  projectStatus: 'draft',
  scenes: [],
  renderMode: 'single',
  wordTimings: [],

  createProject: async (title, markdown) => {
    const response = await projectApi.create({ title, markdownContent: markdown });
    set({ projectId: response.data.id, projectStatus: 'draft' });
    return response.data.id;
  },

  parseMarkdown: async (markdown, renderMode) => {
    const { projectId } = get();
    if (!projectId) return;

    const response = await projectApi.parse(projectId, { renderMode });
    set({
      scenes: response.data.scenes,
      renderMode,
    });
  },

  generateTTS: async () => {
    const { projectId } = get();
    if (!projectId) return;

    set({ projectStatus: 'processing' });
    await projectApi.generateTTS(projectId);
  },

  renderVideo: async () => {
    const { projectId } = get();
    if (!projectId) return;

    set({ projectStatus: 'processing' });
    const response = await projectApi.render(projectId);
    // 轮询任务状态...
  },

  setRenderMode: (mode) => set({ renderMode: mode }),
}));
```

### 8.8 生成记录 API

```js
// web/src/api/record.js

import axios from 'axios';

const BASE_URL = '/api/records';

export const recordApi = {
  // 获取生成记录列表
  getList: async (params = {}) => {
    const response = await axios.get(BASE_URL, { params });
    return response.data;
  },

  // 获取生成记录详情
  getDetail: async (id) => {
    const response = await axios.get(`${BASE_URL}/${id}`);
    return response.data;
  },

  // 删除生成记录
  delete: async (id) => {
    const response = await axios.delete(`${BASE_URL}/${id}`);
    return response.data;
  },

  // 重新生成
  rerun: async (id) => {
    const response = await axios.post(`${BASE_URL}/${id}/rerun`);
    return response.data;
  },

  // 获取生成日志
  getLogs: async (id) => {
    const response = await axios.get(`${BASE_URL}/${id}/logs`);
    return response.data;
  }
};
```

### 8.9 生成记录列表页

```jsx
// web/src/pages/RecordList.jsx

import React, { useState, useEffect } from 'react';
import { Table, Tag, Button, Space, Modal, message, Popconfirm } from 'antd';
import { PlayCircleOutlined, DeleteOutlined, ReloadOutlined, EyeOutlined, DownloadOutlined } from '@ant-design/icons';
import { recordApi } from '@/api/record';
import { useNavigate } from 'react-router-dom';
import './RecordList.css';

export const RecordList = () => {
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });

  // 状态标签颜色映射
  const statusColors = {
    pending: 'default',
    processing: 'processing',
    completed: 'success',
    failed: 'error',
  };

  const statusTexts = {
    pending: '等待中',
    processing: '生成中',
    completed: '已完成',
    failed: '失败',
  };

  // 加载记录列表
  const loadRecords = async (page = 1, pageSize = 10) => {
    setLoading(true);
    try {
      const response = await recordApi.getList({ page, pageSize });
      setRecords(response.data.records);
      setPagination(prev => ({ ...prev, current: page, pageSize, total: response.data.total }));
    } catch (error) {
      message.error('加载记录失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, []);

  // 删除记录
  const handleDelete = async (id) => {
    try {
      await recordApi.delete(id);
      message.success('删除成功');
      loadRecords(pagination.current, pagination.pageSize);
    } catch (error) {
      message.error('删除失败');
    }
  };

  // 重新生成
  const handleRerun = async (id) => {
    try {
      await recordApi.rerun(id);
      message.success('已加入生成队列');
      loadRecords(pagination.current, pagination.pageSize);
    } catch (error) {
      message.error('操作失败');
    }
  };

  // 下载视频
  const handleDownload = (record) => {
    window.open(`/api/videos/${record.videoId}/download`);
  };

  // 查看详情
  const handleViewDetail = (id) => {
    navigate(`/records/${id}`);
  };

  const columns = [
    {
      title: '项目名称',
      dataIndex: 'projectTitle',
      key: 'projectTitle',
      width: 200,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status) => (
        <Tag color={statusColors[status]}>{statusTexts[status]}</Tag>
      ),
    },
    {
      title: '渲染模式',
      dataIndex: 'renderMode',
      key: 'renderMode',
      width: 120,
      render: (mode) => mode === 'single' ? '单场景' : '多场景',
    },
    {
      title: '视频时长',
      dataIndex: 'duration',
      key: 'duration',
      width: 100,
      render: (duration) => duration ? `${duration.toFixed(1)}秒` : '-',
    },
    {
      title: '文件大小',
      dataIndex: 'fileSize',
      key: 'fileSize',
      width: 100,
      render: (size) => size ? `${(size / 1024 / 1024).toFixed(2)} MB` : '-',
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      sorter: true,
    },
    {
      title: '操作',
      key: 'actions',
      width: 200,
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => handleViewDetail(record.id)}
          >
            详情
          </Button>
          {record.status === 'completed' && (
            <Button
              type="link"
              icon={<DownloadOutlined />}
              onClick={() => handleDownload(record)}
            >
              下载
            </Button>
          )}
          {record.status === 'failed' && (
            <Button
              type="link"
              icon={<ReloadOutlined />}
              onClick={() => handleRerun(record.id)}
            >
              重试
            </Button>
          )}
          <Popconfirm
            title="确定删除该记录吗？"
            onConfirm={() => handleDelete(record.id)}
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="record-list">
      <div className="record-list-header">
        <h2>生成记录</h2>
      </div>
      <Table
        columns={columns}
        dataSource={records}
        rowKey="id"
        loading={loading}
        pagination={{
          ...pagination,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条记录`,
        }}
        onChange={(pag) => loadRecords(pag.current, pag.pageSize)}
      />
    </div>
  );
};
```

### 8.10 生成记录详情页

```jsx
// web/src/pages/RecordDetail.jsx

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Descriptions, Button, Tag, Progress, Timeline, Card, Space, message, Modal } from 'antd';
import { ArrowLeftOutlined, DownloadOutlined, ReloadOutlined, PlayCircleOutlined } from '@ant-design/icons';
import { recordApi } from '@/api/record';
import './RecordDetail.css';

export const RecordDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState([]);

  // 状态标签颜色映射
  const statusColors = {
    pending: 'default',
    processing: 'processing',
    completed: 'success',
    failed: 'error',
  };

  const statusTexts = {
    pending: '等待中',
    processing: '生成中',
    completed: '已完成',
    failed: '失败',
  };

  // 加载详情
  const loadDetail = async () => {
    setLoading(true);
    try {
      const response = await recordApi.getDetail(id);
      setRecord(response.data.record);
      setLogs(response.data.logs || []);
    } catch (error) {
      message.error('加载详情失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
    // 如果正在处理，轮询更新
    const interval = setInterval(() => {
      if (record?.status === 'processing' || record?.status === 'pending') {
        loadDetail();
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [id, record?.status]);

  // 下载视频
  const handleDownload = () => {
    if (record?.videoId) {
      window.open(`/api/videos/${record.videoId}/download`);
    }
  };

  // 重新生成
  const handleRerun = async () => {
    try {
      await recordApi.rerun(id);
      message.success('已加入生成队列');
      loadDetail();
    } catch (error) {
      message.error('操作失败');
    }
  };

  // 返回列表
  const handleBack = () => {
    navigate('/records');
  };

  if (!record) return null;

  return (
    <div className="record-detail">
      {/* 头部操作栏 */}
      <div className="record-detail-header">
        <Button icon={<ArrowLeftOutlined />} onClick={handleBack}>
          返回列表
        </Button>
        <Space>
          {record.status === 'completed' && (
            <Button type="primary" icon={<DownloadOutlined />} onClick={handleDownload}>
              下载视频
            </Button>
          )}
          {(record.status === 'failed' || record.status === 'completed') && (
            <Button icon={<ReloadOutlined />} onClick={handleRerun}>
              重新生成
            </Button>
          )}
        </Space>
      </div>

      {/* 基本信息 */}
      <Card title="基本信息" className="detail-card">
        <Descriptions column={2}>
          <Descriptions.Item label="项目名称">{record.projectTitle}</Descriptions.Item>
          <Descriptions.Item label="状态">
            <Tag color={statusColors[record.status]}>{statusTexts[record.status]}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="渲染模式">
            {record.renderMode === 'single' ? '单场景（连续滚动）' : '多场景（分页切换）'}
          </Descriptions.Item>
          <Descriptions.Item label="视频分辨率">{record.resolution || '1080×1920'}</Descriptions.Item>
          <Descriptions.Item label="视频时长">
            {record.duration ? `${record.duration.toFixed(1)} 秒` : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="文件大小">
            {record.fileSize ? `${(record.fileSize / 1024 / 1024).toFixed(2)} MB` : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="TTS 语音">{record.ttsVoice || 'zh-CN-XiaoxiaoNeural'}</Descriptions.Item>
          <Descriptions.Item label="创建时间">{record.createdAt}</Descriptions.Item>
          {record.completedAt && (
            <Descriptions.Item label="完成时间">{record.completedAt}</Descriptions.Item>
          )}
          {record.failedAt && (
            <Descriptions.Item label="失败时间">{record.failedAt}</Descriptions.Item>
          )}
        </Descriptions>
      </Card>

      {/* 生成进度 */}
      {(record.status === 'processing' || record.status === 'pending') && (
        <Card title="生成进度" className="detail-card">
          <div className="progress-section">
            <Progress
              percent={record.progress || 0}
              status={record.status === 'processing' ? 'active' : 'normal'}
            />
            <p className="progress-message">{record.progressMessage || '准备中...'}</p>
          </div>
        </Card>
      )}

      {/* 生成日志 */}
      <Card title="生成日志" className="detail-card">
        <Timeline
          items={logs.map((log, index) => ({
            key: index,
            color: log.level === 'error' ? 'red' : log.level === 'warn' ? 'orange' : 'blue',
            children: (
              <div className="log-item">
                <span className="log-time">{log.time}</span>
                <span className={`log-level log-level-${log.level}`}>[{log.level.toUpperCase()}]</span>
                <span className="log-message">{log.message}</span>
              </div>
            ),
          }))}
        />
      </Card>

      {/* 失败信息 */}
      {record.status === 'failed' && record.errorMessage && (
        <Card title="错误信息" className="detail-card error-card">
          <pre className="error-message">{record.errorMessage}</pre>
        </Card>
      )}
    </div>
  );
};
```

---

## 九、项目目录结构

```
video-composer/
├── web/                              # React + Remotion（前端 + 渲染器合一）
│   ├── public/
│   ├── src/
│   │   ├── api/                      # API 请求
│   │   │   ├── project.js
│   │   │   └── record.js             # 生成记录 API
│   │   ├── components/               # UI 组件
│   │   │   ├── Editor/
│   │   │   │   ├── MarkdownEditor.jsx
│   │   │   │   ├── SceneList.jsx
│   │   │   │   └── ControlPanel.jsx
│   │   │   ├── Preview/
│   │   │   │   ├── VideoPreview.jsx  # 使用 Remotion Player
│   │   │   │   └── RenderModeSelector.jsx
│   │   │   └── common/
│   │   │       └── Layout.jsx
│   │   ├── compositions/             # Remotion 视频组件
│   │   │   ├── Root.jsx              # Remotion 根组件
│   │   │   ├── VideoComposer.jsx     # 主视频组件
│   │   │   ├── SingleSceneVideo.jsx  # 单场景模式
│   │   │   ├── MultiSceneVideo.jsx   # 多场景模式
│   │   │   ├── Scene.jsx             # 单个场景
│   │   │   ├── TypewriterText.jsx    # 打字机效果
│   │   │   ├── AutoScrollContainer.jsx
│   │   │   └── MarkdownRenderer.jsx
│   │   ├── hooks/                    # 自定义 Hooks
│   │   │   ├── useTypewriter.js      # 打字机逻辑
│   │   │   └── useScrollCalculator.js
│   │   ├── pages/                    # 页面
│   │   │   ├── Home.jsx
│   │   │   ├── Editor.jsx
│   │   │   ├── ProjectList.jsx
│   │   │   ├── RecordList.jsx        # 生成记录列表
│   │   │   └── RecordDetail.jsx      # 生成记录详情
│   │   ├── stores/                   # Zustand 状态
│   │   │   └── project.js
│   │   ├── styles/                   # 样式
│   │   ├── utils/                    # 工具函数
│   │   │   ├── scrollCalculator.js
│   │   │   └── timingCalculator.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   ├── vite.config.js
│   └── remotion.config.js            # Remotion 配置
│
├── server/                           # Node.js 后端
│   ├── src/
│   │   ├── db/                       # 数据库
│   │   │   ├── database.js
│   │   │   └── migrations.js
│   ├── scripts/                      # 脚本
│   │   └── init-db.js                # 数据库初始化脚本
│   │   ├── parser/                   # Markdown 解析
│   │   │   └── markdownParser.js
│   │   ├── tts/                      # TTS 服务
│   │   │   └── ttsService.js
│   │   ├── renderer/                 # 视频渲染控制
│   │   │   └── videoRenderer.js
│   │   ├── routes/                   # API 路由
│   │   │   ├── projects.js
│   │   │   ├── records.js            # 生成记录路由
│   │   │   ├── uploads.js            # 文件上传路由
│   │   │   ├── tasks.js
│   │   │   └── videos.js
│   │   └── index.js                  # 入口
│   ├── data/                         # SQLite 数据库文件
│   ├── temp/                         # 临时文件
│   │   ├── audio/
│   │   └── video/
│   ├── uploads/                      # 上传文件目录
│   │   └── backgrounds/              # 背景图片
│   ├── output/                       # 输出视频
│   └── package.json
│
├── docs/                             # 文档
│   └── design.md
│
├── package.json                      # Monorepo 根
├── pnpm-workspace.yaml               # pnpm 工作区配置
└── README.md
```

### 9.1 合并优势

将前端和渲染器合并为一个项目：

| 优势 | 说明 |
|------|------|
| **代码直接复用** | compositions 组件在前端预览和渲染时直接引用，无需 shared 目录 |
| **Remotion Player 预览** | 前端使用 Remotion Player 实时预览，效果与最终视频完全一致 |
| **开发体验更好** | 只需启动一个前端服务，修改立即生效 |
| **项目结构简单** | 减少目录层级，降低维护成本 |

### 9.2 Remotion Player 集成

前端预览直接使用 Remotion Player：

```jsx
// web/src/components/Preview/VideoPreview.jsx

import { Player } from '@remotion/player';
import { VideoComposer } from '@/compositions/VideoComposer';

export const VideoPreview = ({ scenes, wordTimings, ... }) => {
  return (
    <Player
      component={VideoComposer}
      inputProps={{
        scenes,
        wordTimings,
        renderMode: 'single',
      }}
      durationInFrames={totalFrames}
      compositionWidth={1080}
      compositionHeight={1920}
      fps={30}
      style={{ width: '100%', height: '100%' }}
      controls
    />
  );
};
```

---

## 十、开发计划

### 10.1 阶段一：基础架构（1-2 周）

- [ ] 初始化项目结构（web + server）
- [ ] 搭建 React + Remotion 前端框架
- [ ] 搭建 Node.js + Express 后端框架
- [ ] 配置 sql.js 数据库
- [ ] 实现 Markdown 解析器

### 10.2 阶段二：核心功能（2-3 周）

- [ ] 集成 Edge TTS 服务
- [ ] 实现音画同步算法
- [ ] 开发 Remotion 视频组件
  - [ ] 打字机效果组件
  - [ ] 自动滚动容器
  - [ ] Markdown 渲染器
  - [ ] 单场景/多场景模式组件
- [ ] 实现 FFmpeg 视频合成

### 10.3 阶段三：界面开发（1-2 周）

- [ ] Markdown 编辑器集成
- [ ] 实时预览功能
- [ ] 任务管理界面
- [ ] 视频库管理

### 10.4 阶段四：优化与测试（1 周）

- [ ] 性能优化
- [ ] 错误处理完善
- [ ] 测试与修复

---

## 十一、环境依赖

### 11.1 系统依赖

```bash
# Node.js 18+
node --version

# pnpm 8+ (包管理器)
pnpm --version
```

> **注意**：FFmpeg 和 edge-tts 已通过 npm 包自动安装，无需系统单独配置。

### 11.2 NPM 依赖

```json
{
  "web": {
    "dependencies": {
      "react": "^18.2.0",
      "react-dom": "^18.2.0",
      "react-router-dom": "^6.22.0",
      "antd": "^5.15.0",
      "@ant-design/icons": "^6.1.0",
      "zustand": "^4.5.0",
      "axios": "^1.6.0",
      "marked": "^12.0.0",
      "@uiw/react-md-editor": "^4.0.0",
      "remotion": "^4.0.0",
      "@remotion/player": "^4.0.0",
      "@remotion/renderer": "^4.0.0",
      "@remotion/cli": "^4.0.0",
      "@remotion/bundler": "^4.0.0"
    },
    "devDependencies": {
      "vite": "^5.1.0",
      "@vitejs/plugin-react": "^4.2.0"
    }
  },
  "server": {
    "dependencies": {
      "express": "^4.18.2",
      "cors": "^2.8.5",
      "sql.js": "^1.10.3",
      "marked": "^12.0.0",
      "edge-tts-universal": "^1.0.0",
      "uuid": "^9.0.0",
      "multer": "^1.4.5-lts.1",
      "@ffmpeg-installer/ffmpeg": "^1.1.0",
      "@ffprobe-installer/ffprobe": "^1.4.1",
      "fluent-ffmpeg": "^2.1.2",
      "@remotion/bundler": "^4.0.0",
      "@remotion/renderer": "^4.0.0"
    },
    "devDependencies": {
      "nodemon": "^3.0.3"
    }
  }
}
```

> **注意**：
> - 使用 `sql.js` 替代 `better-sqlite3`，无需编译原生模块
> - Remotion 组件从 `remotion` 包导入，如：`import { AbsoluteFill } from 'remotion'`

### 11.3 一键安装

```bash
# 安装所有依赖（包括 FFmpeg、FFprobe、edge-tts）
pnpm install

# 初始化数据库
pnpm init-db

# 启动开发服务器
pnpm dev
```

### 11.4 Monorepo 配置

```yaml
# pnpm-workspace.yaml
packages:
  - 'web'
  - 'server'
```

```json
// package.json (root)
{
  "name": "video-composer",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "concurrently \"pnpm --filter server dev\" \"pnpm --filter web dev\"",
    "dev:server": "pnpm --filter server dev",
    "dev:web": "pnpm --filter web dev",
    "build": "pnpm --filter web build",
    "start": "pnpm --filter server start",
    "init-db": "pnpm --filter server init-db"
  },
  "devDependencies": {
    "concurrently": "^8.2.0"
  }
}
```

---

## 十二、总结

本方案完整覆盖了以下核心需求：

| 需求 | 实现方案 |
|------|---------|
| **保留 Markdown 格式** | marked 解析 + MarkdownRenderer 组件渲染 |
| **打字机效果** | TypewriterText 组件 + wordTimings 时间控制 |
| **音画同步** | TTS 先生成音频 → 计算字速 → 逐字显示 |
| **自动滚动** | AutoScrollContainer 组件 + 动态计算偏移 |
| **渲染模式切换** | renderMode 配置项控制单场景/多场景模式 |
| **行内颜色支持** | HTML `<span>` 标签 + segments 分段渲染 |
| **背景图片支持** | BackgroundLayer 组件 + 图片上传接口 + 适配/透明度/模糊配置 |

### 渲染模式

| 模式 | 说明 | 适用场景 |
|------|------|---------|
| **单场景（single）** | 整篇文档连续滚动，打字机持续输出 | 长文朗读、字幕式视频 |
| **多场景（multi）** | 按 `---` 分割场景，场景间有切换效果 | PPT 式讲解、分段内容 |

### 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| **前端 + 渲染器** | React 18 + Remotion + Ant Design | 统一技术栈，使用 Player 实时预览 |
| **后端** | Node.js + Express | RESTful API |
| **数据库** | sql.js | 轻量级本地数据库 |
| **视频编码** | FFmpeg | 行业标准 |
| **TTS** | edge-tts-universal | 微软 Edge TTS 语音合成 |

### 项目结构优势

```
web/                    # 前端 + 渲染器合一
├── components/         # UI 组件
├── compositions/       # Remotion 视频组件（与 UI 共享）
└── ...
```

- ✅ **代码直接复用**：compositions 组件在前端预览和渲染时直接引用
- ✅ **预览完全一致**：使用 Remotion Player，预览即最终效果
- ✅ **项目结构简单**：只有 web 和 server 两个包
- ✅ **开发体验好**：修改组件立即生效，无需同步 shared
