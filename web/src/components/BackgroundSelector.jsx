import React, { useState, useEffect } from 'react';
import {
  Upload,
  Button,
  Radio,
  Slider,
  Select,
  Image,
  Space,
  message,
  Spin
} from 'antd';
import {
  UploadOutlined,
  DeleteOutlined,
  BgColorsOutlined,
  PictureOutlined
} from '@ant-design/icons';
import axios from 'axios';
import './BackgroundSelector.css';

export function BackgroundSelector({ value, onChange }) {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadImages();
  }, []);

  const loadImages = async () => {
    try {
      const response = await axios.get('/api/uploads/background');
      setImages(response.data || []);
    } catch (error) {
      console.error('Failed to load images:', error);
    }
  };

  const handleUpload = async (file) => {
    const formData = new FormData();
    formData.append('image', file);

    setLoading(true);
    try {
      await axios.post('/api/uploads/background', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      message.success('上传成功');
      loadImages();
    } catch (error) {
      message.error('上传失败：' + error.message);
    }
    setLoading(false);

    return false;
  };

  const handleDelete = async (filename) => {
    try {
      await axios.delete(`/api/uploads/background/${filename}`);
      message.success('删除成功');
      loadImages();
    } catch (error) {
      message.error('删除失败');
    }
  };

  const handleSelectImage = (imageUrl) => {
    onChange?.({
      ...value,
      type: 'image',
      imageUrl
    });
  };

  return (
    <div className="background-selector">
      <div className="bg-section">
        <label>背景类型</label>
        <Radio.Group
          value={value?.type || 'color'}
          onChange={(e) => onChange?.({ ...value, type: e.target.value })}
          optionType="button"
          buttonStyle="solid"
          size="small"
        >
          <Radio.Button value="color">
            <BgColorsOutlined /> 纯色
          </Radio.Button>
          <Radio.Button value="image">
            <PictureOutlined /> 图片
          </Radio.Button>
        </Radio.Group>
      </div>

      {value?.type === 'color' && (
        <div className="bg-section">
          <label>背景颜色</label>
          <input
            type="color"
            value={value?.color || '#1a1a2e'}
            onChange={(e) => onChange?.({ ...value, color: e.target.value })}
            style={{ width: 60, height: 32 }}
          />
        </div>
      )}

      {value?.type === 'image' && (
        <>
          <div className="bg-section">
            <label>上传图片</label>
            <Upload
              accept="image/*"
              showUploadList={false}
              beforeUpload={handleUpload}
            >
              <Button icon={<UploadOutlined />} loading={loading}>
                上传背景图
              </Button>
            </Upload>
          </div>

          <div className="bg-section">
            <label>选择图片</label>
            <Spin spinning={loading}>
              <div className="image-grid">
                {images.map((img) => (
                  <div
                    key={img.filename}
                    className={`image-item ${value?.imageUrl === img.url ? 'selected' : ''}`}
                    onClick={() => handleSelectImage(img.url)}
                  >
                    <Image
                      src={img.url}
                      alt={img.filename}
                      width={60}
                      height={80}
                      style={{ objectFit: 'cover' }}
                    />
                    <Button
                      type="text"
                      danger
                      size="small"
                      className="delete-btn"
                      icon={<DeleteOutlined />}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(img.filename);
                      }}
                    />
                  </div>
                ))}
                {images.length === 0 && (
                  <div className="no-images">暂无图片</div>
                )}
              </div>
            </Spin>
          </div>

          <div className="bg-section">
            <label>图片适配</label>
            <Select
              value={value?.imageFit || 'cover'}
              onChange={(v) => onChange?.({ ...value, imageFit: v })}
              style={{ width: '100%' }}
              options={[
                { value: 'cover', label: '覆盖' },
                { value: 'contain', label: '包含' },
                { value: 'fill', label: '拉伸' }
              ]}
            />
          </div>

          <div className="bg-section">
            <label>透明度: {Math.round((value?.imageOpacity || 1) * 100)}%</label>
            <Slider
              min={0}
              max={1}
              step={0.1}
              value={value?.imageOpacity || 1}
              onChange={(v) => onChange?.({ ...value, imageOpacity: v })}
            />
          </div>

          <div className="bg-section">
            <label>模糊: {value?.imageBlur || 0}px</label>
            <Slider
              min={0}
              max={20}
              value={value?.imageBlur || 0}
              onChange={(v) => onChange?.({ ...value, imageBlur: v })}
            />
          </div>
        </>
      )}
    </div>
  );
}

export default BackgroundSelector;
