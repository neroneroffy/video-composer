import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Layout as AntLayout, Typography } from 'antd';
import {
  HomeOutlined,
  EditOutlined,
  FolderOutlined,
  HistoryOutlined
} from '@ant-design/icons';

const { Header, Content, Sider } = AntLayout;
const { Title } = Typography;

const menuItems = [
  {
    key: '/',
    icon: <HomeOutlined />,
    label: <Link to="/">首页</Link>
  },
  {
    key: '/editor',
    icon: <EditOutlined />,
    label: <Link to="/editor">编辑器</Link>
  },
  {
    key: '/projects',
    icon: <FolderOutlined />,
    label: <Link to="/projects">项目列表</Link>
  },
  {
    key: '/records',
    icon: <HistoryOutlined />,
    label: <Link to="/records">生成记录</Link>
  }
];

export function Layout({ children }) {
  const location = useLocation();

  // Find the matching menu key
  const getSelectedKey = () => {
    const path = location.pathname;
    if (path.startsWith('/editor')) return '/editor';
    if (path.startsWith('/records')) return '/records';
    if (path.startsWith('/projects')) return '/projects';
    return '/';
  };

  return (
    <AntLayout style={{ minHeight: '100vh' }}>
      <Sider
        width={200}
        style={{
          background: '#fff',
          boxShadow: '2px 0 8px rgba(0,0,0,0.1)'
        }}
      >
        <div style={{
          height: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderBottom: '1px solid #f0f0f0'
        }}>
          <Title level={4} style={{ margin: 0, color: '#1890ff' }}>
            Video Composer
          </Title>
        </div>
        <Menu
          mode="inline"
          selectedKeys={[getSelectedKey()]}
          items={menuItems}
          style={{ borderRight: 0 }}
        />
      </Sider>
      <AntLayout>
        <Content style={{
          margin: 16,
          padding: 24,
          background: '#fff',
          borderRadius: 8,
          minHeight: 'calc(100vh - 32px)',
          overflow: 'auto'
        }}>
          {children}
        </Content>
      </AntLayout>
    </AntLayout>
  );
}

export default Layout;
