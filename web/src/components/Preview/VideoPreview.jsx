import React from 'react';
import { Player } from '@remotion/player';
import { VideoComposer } from '@/compositions/VideoComposer';
import { Empty, Spin } from 'antd';

// 服务器 URL
const SERVER_URL = 'http://localhost:3001';

// 将本地文件路径转换为 HTTP URL
function convertToHttpUrl(localPath) {
  if (!localPath) return null;

  // 查找 /temp/ 目录位置
  const tempIndex = localPath.indexOf('/temp/');
  if (tempIndex !== -1) {
    const relativePath = localPath.substring(tempIndex + 6);
    return `${SERVER_URL}/temp/${relativePath}`;
  }

  // 查找 /uploads/ 目录位置
  const uploadsIndex = localPath.indexOf('/uploads/');
  if (uploadsIndex !== -1) {
    const relativePath = localPath.substring(uploadsIndex + 9);
    return `${SERVER_URL}/uploads/${relativePath}`;
  }

  return localPath;
}

export function VideoPreview({
  scenes,
  config,
  audioPath,
  wordTimings,
  totalDuration,
  loading
}) {
  if (loading) {
    return (
      <div style={{
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <Spin size="large" tip="加载预览..." />
      </div>
    );
  }

  if (!scenes || scenes.length === 0) {
    return (
      <Empty
        description="暂无预览内容"
        style={{
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center'
        }}
      />
    );
  }

  const duration = totalDuration || scenes.reduce((sum, s) => {
    return sum + (s.audioDuration || s.duration || 5);
  }, 0);

  // 转换音频路径为 HTTP URL
  const httpAudioPath = convertToHttpUrl(audioPath);

  return (
    <div style={{
      width: '100%',
      height: '100%',
      display: 'flex',
      flexDirection: 'column'
    }}>
      <div style={{
        padding: '8px 12px',
        background: '#fafafa',
        borderBottom: '1px solid #f0f0f0',
        fontSize: 14,
        fontWeight: 500
      }}>
        视频预览
      </div>
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#000',
        padding: 16
      }}>
        <Player
          component={VideoComposer}
          durationInFrames={Math.ceil(duration * 30)}
          compositionWidth={1080}
          compositionHeight={1920}
          fps={30}
          style={{
            width: '100%',
            maxWidth: 300,
            aspectRatio: '9/16'
          }}
          inputProps={{
            renderMode: config?.renderMode || 'single',
            scenes,
            audioPath: httpAudioPath,
            wordTimings,
            totalDuration: duration,
            config
          }}
          controls
          loop
        />
      </div>
    </div>
  );
}

export default VideoPreview;
