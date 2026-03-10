import React from 'react';
import { Button, Space, Divider, Tooltip } from 'antd';
import {
  FileTextOutlined,
  SoundOutlined,
  VideoCameraOutlined,
  DownloadOutlined
} from '@ant-design/icons';

export function ControlPanel({
  projectId,
  isLoading,
  isParsing,
  isGeneratingTTS,
  isRendering,
  hasScenes,
  hasAudio,
  hasVideo,
  hasMarkdown,
  onParse,
  onGenerateTTS,
  onRender,
  onDownload
}) {
  return (
    <div style={{ padding: 16 }}>
      <Space direction="vertical" style={{ width: '100%' }} size="middle">
        <Tooltip title={!hasMarkdown ? '请先输入 Markdown 内容' : ''}>
          <Button
            type="primary"
            icon={<FileTextOutlined />}
            loading={isParsing}
            disabled={isLoading || isParsing || !hasMarkdown}
            onClick={onParse}
            block
          >
            解析 Markdown
          </Button>
        </Tooltip>

        <Divider style={{ margin: '8px 0' }} />

        <Tooltip title={!hasScenes ? '请先解析 Markdown' : ''}>
          <Button
            icon={<SoundOutlined />}
            loading={isGeneratingTTS}
            disabled={isLoading || isGeneratingTTS || !hasScenes}
            onClick={onGenerateTTS}
            block
          >
            生成语音
          </Button>
        </Tooltip>

        <Tooltip title={!hasAudio ? '请先生成语音' : ''}>
          <Button
            type="primary"
            icon={<VideoCameraOutlined />}
            loading={isRendering}
            disabled={isLoading || isRendering || !hasAudio}
            onClick={onRender}
            block
          >
            渲染视频
          </Button>
        </Tooltip>

        <Divider style={{ margin: '8px 0' }} />

        <Tooltip title={!hasVideo ? '请先渲染视频' : ''}>
          <Button
            icon={<DownloadOutlined />}
            disabled={!hasVideo}
            onClick={onDownload}
            block
          >
            下载视频
          </Button>
        </Tooltip>
      </Space>
    </div>
  );
}

export default ControlPanel;
