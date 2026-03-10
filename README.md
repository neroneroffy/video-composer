# Video Composer

将 Markdown 格式的长文本自动转换为口播视频，适用于小红书、抖音等短视频平台。

## 核心功能

- **Markdown 解析**：自动解析标题、列表、代码块等格式并保留
- **打字机效果**：文字逐字显示，模拟打字效果
- **音画同步**：TTS 语速与文字输出速度保持一致
- **自动滚动**：文字区域自动向上滚动，保持当前打字内容始终可见
- **语音合成**：Edge TTS 生成自然流畅的中文语音
- **视频导出**：生成 1080×1920 竖屏 MP4 视频
- **背景图片**：支持自定义背景图片

## 技术栈

- **前端**：React 18 + Ant Design + Zustand + Vite + Remotion
- **后端**：Node.js + Express + better-sqlite3
- **TTS**：Edge TTS
- **视频**：Remotion + FFmpeg

## 系统要求

- Node.js 18+
- pnpm 8+
- FFmpeg
- Python 3.x + edge-tts

## 快速开始

```bash
# 安装依赖
pnpm install

# 初始化数据库
pnpm init-db

# 启动开发服务器
pnpm dev
```

## 项目结构

```
video-composer/
├── web/              # React + Remotion 前端
├── server/           # Node.js 后端
├── docs/             # 文档
├── package.json      # Monorepo 配置
└── pnpm-workspace.yaml
```

## License

MIT
