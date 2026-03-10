import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Button, Space, Tag, Popconfirm, message, Typography } from 'antd';
import {
  EditOutlined,
  DeleteOutlined,
  PlusOutlined,
  HistoryOutlined
} from '@ant-design/icons';
import { projectApi } from '@/api/project';

const { Title } = Typography;

export function ProjectList() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    setLoading(true);
    try {
      const data = await projectApi.getAll();
      setProjects(data);
    } catch (error) {
      message.error('加载失败：' + error.message);
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    try {
      await projectApi.delete(id);
      message.success('删除成功');
      loadProjects();
    } catch (error) {
      message.error('删除失败：' + error.message);
    }
  };

  const handleCreate = () => {
    navigate('/editor');
  };

  const columns = [
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      render: (text, record) => (
        <a onClick={() => navigate(`/editor/${record.id}`)}>{text}</a>
      )
    },
    {
      title: '模式',
      dataIndex: 'render_mode',
      key: 'render_mode',
      render: (mode) => (
        <Tag color={mode === 'single' ? 'blue' : 'green'}>
          {mode === 'single' ? '单场景' : '多场景'}
        </Tag>
      )
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const colors = {
          draft: 'default',
          processing: 'processing',
          completed: 'success',
          failed: 'error'
        };
        const labels = {
          draft: '草稿',
          processing: '处理中',
          completed: '已完成',
          failed: '失败'
        };
        return <Tag color={colors[status]}>{labels[status]}</Tag>;
      }
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (time) => new Date(time).toLocaleString()
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => navigate(`/editor/${record.id}`)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除此项目？"
            onConfirm={() => handleDelete(record.id)}
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
        <Title level={3} style={{ margin: 0 }}>项目管理</Title>
        <Space>
          <Button icon={<HistoryOutlined />} onClick={() => navigate('/records')}>
            生成记录
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleCreate}>
            新建项目
          </Button>
        </Space>
      </div>

      <Table
        columns={columns}
        dataSource={projects}
        rowKey="id"
        loading={loading}
        pagination={{ pageSize: 10 }}
      />
    </div>
  );
}

export default ProjectList;
