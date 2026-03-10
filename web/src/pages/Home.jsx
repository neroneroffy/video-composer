import React from 'react';
import { Link } from 'react-router-dom';
import { Card, Row, Col, Typography, Button, Space } from 'antd';
import {
  EditOutlined,
  FolderOutlined,
  HistoryOutlined,
  PlayCircleOutlined
} from '@ant-design/icons';

const { Title, Text, Paragraph } = Typography;

const features = [
  {
    icon: <EditOutlined style={{ fontSize: 32, color: '#1890ff' }} />,
    title: 'Markdown 编辑',
    description: '支持标题、列表、代码块等格式，支持行内颜色'
  },
  {
    icon: <PlayCircleOutlined style={{ fontSize: 32, color: '#52c41a' }} />,
    title: '打字机效果',
    description: '文字逐字显示，与语音完美同步'
  },
  {
    icon: <FolderOutlined style={{ fontSize: 32, color: '#faad14' }} />,
    title: '两种模式',
    description: '单场景连续滚动，多场景分页切换'
  },
  {
    icon: <HistoryOutlined style={{ fontSize: 32, color: '#722ed1' }} />,
    title: '生成记录',
    description: '查看所有视频生成历史和状态'
  }
];

export function Home() {
  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: 48 }}>
        <Title level={1}>Video Composer</Title>
        <Paragraph style={{ fontSize: 18, color: '#666' }}>
          将 Markdown 文本自动转换为口播视频
        </Paragraph>
        <Space size="large">
          <Link to="/editor">
            <Button type="primary" size="large" icon={<EditOutlined />}>
              开始创作
            </Button>
          </Link>
          <Link to="/projects">
            <Button size="large" icon={<FolderOutlined />}>
              我的项目
            </Button>
          </Link>
        </Space>
      </div>

      <Row gutter={[24, 24]}>
        {features.map((feature, index) => (
          <Col xs={24} sm={12} md={6} key={index}>
            <Card hoverable style={{ textAlign: 'center', height: '100%' }}>
              <div style={{ marginBottom: 16 }}>{feature.icon}</div>
              <Title level={4}>{feature.title}</Title>
              <Text type="secondary">{feature.description}</Text>
            </Card>
          </Col>
        ))}
      </Row>

      <Card style={{ marginTop: 48 }}>
        <Title level={4}>快速开始</Title>
        <Paragraph>
          <ol>
            <li>创建新项目或打开已有项目</li>
            <li>在编辑器中输入 Markdown 内容</li>
            <li>选择渲染模式（单场景/多场景）</li>
            <li>点击「解析 Markdown」生成场景</li>
            <li>点击「生成语音」合成 TTS 音频</li>
            <li>点击「渲染视频」导出 MP4 视频</li>
          </ol>
        </Paragraph>
      </Card>
    </div>
  );
}

export default Home;
