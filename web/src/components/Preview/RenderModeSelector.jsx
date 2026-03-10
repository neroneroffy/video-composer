import React from 'react';
import { Radio, Card, Typography, Space } from 'antd';
import {
  BorderHorizontalOutlined,
  AppstoreOutlined
} from '@ant-design/icons';

const { Text } = Typography;

export function RenderModeSelector({ value, onChange }) {
  return (
    <div>
      <Text strong style={{ display: 'block', marginBottom: 12 }}>
        渲染模式
      </Text>
      <Radio.Group
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        style={{ width: '100%' }}
      >
        <Space direction="vertical" style={{ width: '100%' }}>
          <Card
            hoverable
            size="small"
            style={{
              borderColor: value === 'single' ? '#1890ff' : undefined,
              background: value === 'single' ? '#e6f7ff' : undefined
            }}
            onClick={() => onChange?.('single')}
          >
            <Radio value="single">
              <Space>
                <BorderHorizontalOutlined />
                <div>
                  <Text strong>单场景模式（连续滚动）</Text>
                  <br />
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    长文本持续滚动，适合朗读
                  </Text>
                </div>
              </Space>
            </Radio>
          </Card>

          <Card
            hoverable
            size="small"
            style={{
              borderColor: value === 'multi' ? '#1890ff' : undefined,
              background: value === 'multi' ? '#e6f7ff' : undefined
            }}
            onClick={() => onChange?.('multi')}
          >
            <Radio value="multi">
              <Space>
                <AppstoreOutlined />
                <div>
                  <Text strong>多场景模式（分页切换）</Text>
                  <br />
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    按 --- 分割，场景间有切换效果
                  </Text>
                </div>
              </Space>
            </Radio>
          </Card>
        </Space>
      </Radio.Group>
    </div>
  );
}

export default RenderModeSelector;
