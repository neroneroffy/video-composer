import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Table, Button, Tag, Space, Popconfirm, message, Typography } from 'antd';
import { EyeOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons';
import { recordApi } from '@/api/record';

const { Title } = Typography;

export function RecordList() {
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });

  useEffect(() => {
    loadRecords();
  }, [pagination.current, pagination.pageSize]);

  const loadRecords = async () => {
    setLoading(true);
    try {
      const result = await recordApi.getAll(pagination.current, pagination.pageSize);
      setRecords(result.data);
      setPagination(prev => ({ ...prev, total: result.pagination.total }));
    } catch (error) {
      message.error('加载失败：' + error.message);
    }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    try {
      await recordApi.delete(id);
      message.success('删除成功');
      loadRecords();
    } catch (error) {
      message.error('删除失败：' + error.message);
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

  const columns = [
    {
      title: '项目标题',
      dataIndex: 'project_title',
      key: 'project_title'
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
      render: (status, record) => (
        <Tag color={statusColors[status]}>
          {statusLabels[status]}
          {record.progress > 0 && record.progress < 100 && ` ${record.progress}%`}
        </Tag>
      )
    },
    {
      title: '时长',
      dataIndex: 'duration',
      key: 'duration',
      render: (duration) => duration ? `${duration.toFixed(1)}s` : '-'
    },
    {
      title: '文件大小',
      dataIndex: 'file_size',
      key: 'file_size',
      render: (size) => size ? `${(size / 1024 / 1024).toFixed(2)} MB` : '-'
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
            icon={<EyeOutlined />}
            onClick={() => navigate(`/records/${record.id}`)}
          >
            详情
          </Button>
          <Popconfirm
            title="确定删除此记录？"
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
      <div style={{ marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0 }}>生成记录</Title>
      </div>

      <Table
        columns={columns}
        dataSource={records}
        rowKey="id"
        loading={loading}
        pagination={{
          ...pagination,
          onChange: (page, pageSize) => {
            setPagination(prev => ({ ...prev, current: page, pageSize }));
          }
        }}
      />
    </div>
  );
}

export default RecordList;
