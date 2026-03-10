import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Card,
  Descriptions,
  Tag,
  Button,
  Timeline,
  Typography,
  Space,
  message,
  Spin,
  Progress
} from 'antd';
import {
  ArrowLeftOutlined,
  DownloadOutlined,
  ReloadOutlined
} from '@ant-design/icons';
import { recordApi } from '@/api/record';

const { Title, Text } = Typography;

export function RecordDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRecord();
  }, [id]);

  const loadRecord = async () => {
    setLoading(true);
    try {
      const data = await recordApi.getById(id);
      setRecord(data);
    } catch (error) {
      message.error('加载失败：' + error.message);
    }
    setLoading(false);
  };

  const handleDownload = () => {
    if (record?.video_id) {
      window.open(`/api/videos/${record.video_id}/download`);
    }
  };

  const statusColors = {
    pending: 'default',
    processing: 'processing',
    completed: 'success',
    failed: 'error'
  };

  const statusLabels = {
    pending: '等待中',
    processing: '处理中',
    completed: '已完成',
    failed: '失败'
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 100 }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!record) {
    return <div>记录不存在</div>;
  }

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/records')}>
            返回
          </Button>
          <Title level={3} style={{ margin: 0 }}>生成记录详情</Title>
        </Space>
      </div>

      <Card>
        <Descriptions bordered column={2}>
          <Descriptions.Item label="项目标题">{record.project_title}</Descriptions.Item>
          <Descriptions.Item label="渲染模式">
            <Tag color={record.render_mode === 'single' ? 'blue' : 'green'}>
              {record.render_mode === 'single' ? '单场景' : '多场景'}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="状态">
            <Tag color={statusColors[record.status]}>
              {statusLabels[record.status]}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="进度">
            {record.status === 'processing' ? (
              <Progress percent={record.progress} size="small" />
            ) : (
              `${record.progress}%`
            )}
          </Descriptions.Item>
          <Descriptions.Item label="视频时长">
            {record.duration ? `${record.duration.toFixed(1)} 秒` : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="文件大小">
            {record.file_size ? `${(record.file_size / 1024 / 1024).toFixed(2)} MB` : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="分辨率">{record.resolution || '-'}</Descriptions.Item>
          <Descriptions.Item label="创建时间">
            {new Date(record.created_at).toLocaleString()}
          </Descriptions.Item>
          {record.completed_at && (
            <Descriptions.Item label="完成时间">
              {new Date(record.completed_at).toLocaleString()}
            </Descriptions.Item>
          )}
          {record.error_message && (
            <Descriptions.Item label="错误信息" span={2}>
              <Text type="danger">{record.error_message}</Text>
            </Descriptions.Item>
          )}
        </Descriptions>

        {record.status === 'completed' && record.video_id && (
          <div style={{ marginTop: 16, textAlign: 'right' }}>
            <Button
              type="primary"
              icon={<DownloadOutlined />}
              onClick={handleDownload}
            >
              下载视频
            </Button>
          </div>
        )}
      </Card>

      {record.logs && record.logs.length > 0 && (
        <Card title="生成日志" style={{ marginTop: 16 }}>
          <Timeline
            items={record.logs.map((log) => ({
              color: log.level === 'error' ? 'red' : log.level === 'warn' ? 'orange' : 'blue',
              children: (
                <div>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {new Date(log.created_at).toLocaleString()}
                  </Text>
                  <br />
                  <Text>{log.message}</Text>
                </div>
              )
            }))}
          />
        </Card>
      )}
    </div>
  );
}

export default RecordDetail;
