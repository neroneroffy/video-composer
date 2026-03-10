import React from 'react';
import { List, Tag, Empty, Typography } from 'antd';
import { ClockCircleOutlined } from '@ant-design/icons';

const { Text } = Typography;

export function SceneList({ scenes, currentScene, onSceneClick }) {
  if (!scenes || scenes.length === 0) {
    return (
      <Empty
        description="暂无场景，请先解析 Markdown"
        style={{ padding: 40 }}
      />
    );
  }

  return (
    <List
      dataSource={scenes}
      renderItem={(scene, index) => (
        <List.Item
          onClick={() => onSceneClick?.(scene)}
          style={{
            cursor: 'pointer',
            padding: '12px 16px',
            background: currentScene?.id === scene.id ? '#e6f7ff' : 'transparent',
            borderLeft: currentScene?.id === scene.id ? '3px solid #1890ff' : '3px solid transparent',
            transition: 'all 0.2s'
          }}
        >
          <div style={{ width: '100%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <Text strong>
                {scene.type === 'title' ? '标题场景' : `场景 ${index + 1}`}
              </Text>
              <Tag color="blue">
                <ClockCircleOutlined style={{ marginRight: 4 }} />
                {scene.audioDuration?.toFixed(1) || scene.duration?.toFixed(1) || '?'}s
              </Tag>
            </div>
            <Text type="secondary" ellipsis style={{ fontSize: 12 }}>
              {scene.plainText || scene.plain_text}
            </Text>
          </div>
        </List.Item>
      )}
    />
  );
}

export default SceneList;
