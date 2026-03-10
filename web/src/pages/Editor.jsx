import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Row, Col, Card, Tabs, message, Input, Typography, Progress } from 'antd';
import { MarkdownEditor } from '@/components/Editor/MarkdownEditor';
import { SceneList } from '@/components/Editor/SceneList';
import { ControlPanel } from '@/components/Editor/ControlPanel';
import { VideoPreview } from '@/components/Preview/VideoPreview';
import { RenderModeSelector } from '@/components/Preview/RenderModeSelector';
import { BackgroundSelector } from '@/components/BackgroundSelector';
import { useProjectStore } from '@/stores/project';
import { projectApi } from '@/api/project';

const { Title } = Typography;

export function Editor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [projectTitle, setProjectTitle] = useState('新建项目');
  const [renderProgress, setRenderProgress] = useState(0);
  const [renderMessage, setRenderMessage] = useState('');
  const pollingRef = useRef(null);

  const {
    project,
    scenes,
    markdown,
    config,
    isParsing,
    isGeneratingTTS,
    isRendering,
    setProject,
    setMarkdown,
    setConfig,
    setRenderMode,
    setBackgroundConfig,
    setScenes,
    setParsing,
    setGeneratingTTS,
    setRendering,
    reset
  } = useProjectStore();

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
      }
    };
  }, []);

  // Load project if editing
  useEffect(() => {
    if (id) {
      loadProject(id);
    } else {
      reset();
    }
  }, [id]);

  const loadProject = async (projectId) => {
    setLoading(true);
    try {
      const data = await projectApi.getById(projectId);
      setProject(data);
      setMarkdown(data.markdown_content);
      // 确保 config 是对象，如果是字符串则解析
      const configData = typeof data.config === 'string'
        ? JSON.parse(data.config)
        : (data.config || {});
      setConfig(configData);
      setRenderMode(data.render_mode);
      setScenes(data.scenes || []);
      setProjectTitle(data.title);
    } catch (error) {
      message.error('加载项目失败：' + error.message);
    }
    setLoading(false);
  };

  const saveProject = async () => {
    try {
      const data = {
        title: projectTitle,
        markdown_content: markdown,
        render_mode: config.renderMode,
        config: JSON.stringify(config)
      };

      if (id) {
        await projectApi.update(id, data);
        return id;
      } else {
        const newProject = await projectApi.create(data);
        setProject(newProject);
        navigate(`/editor/${newProject.id}`);
        message.success('项目已创建');
        return newProject.id;
      }
    } catch (error) {
      message.error('保存失败：' + error.message);
      throw error;
    }
  };

  const handleParse = async () => {
    setParsing(true);
    try {
      // 先保存项目，获取项目ID
      const projectId = await saveProject();
      const result = await projectApi.parse(projectId);
      setScenes(result.scenes);
      message.success(`解析完成，共 ${result.scenes.length} 个场景`);
    } catch (error) {
      message.error('解析失败：' + error.message);
    }
    setParsing(false);
  };

  const handleGenerateTTS = async () => {
    setGeneratingTTS(true);
    try {
      const projectId = id || project?.id;
      const result = await projectApi.generateTTS(projectId);
      setScenes(result.scenes);
      message.success('语音生成完成');
    } catch (error) {
      message.error('语音生成失败：' + error.message);
    }
    setGeneratingTTS(false);
  };

  const pollTaskStatus = async (taskId) => {
    try {
      const task = await projectApi.getTaskStatus(taskId);
      setRenderProgress(task.progress || 0);

      if (task.status === 'completed') {
        setRendering(false);
        setRenderMessage('渲染完成');
        clearInterval(pollingRef.current);
        pollingRef.current = null;
        message.success('视频渲染完成');
        // Reload project to get video_id
        if (id) loadProject(id);
      } else if (task.status === 'failed') {
        setRendering(false);
        setRenderMessage('渲染失败: ' + (task.error_message || '未知错误'));
        clearInterval(pollingRef.current);
        pollingRef.current = null;
        message.error('视频渲染失败');
      }
    } catch (error) {
      console.error('Poll error:', error);
    }
  };

  const handleRender = async () => {
    setRendering(true);
    setRenderProgress(0);
    setRenderMessage('正在启动渲染...');

    try {
      const projectId = id || project?.id;
      const result = await projectApi.render(projectId);

      if (result.task_id) {
        setRenderMessage('渲染中...');
        // Start polling for progress
        pollingRef.current = setInterval(() => {
          pollTaskStatus(result.task_id);
        }, 2000); // Poll every 2 seconds
      }
    } catch (error) {
      setRendering(false);
      message.error('视频渲染失败：' + error.message);
    }
  };

  const handleDownload = () => {
    if (project?.video_id) {
      window.open(`/api/videos/${project.video_id}/download`);
    }
  };

  const hasScenes = scenes && scenes.length > 0;
  const hasAudio = hasScenes && scenes.some(s => s.audio_path);
  const hasVideo = project?.video_id != null;
  const hasMarkdown = markdown && markdown.trim().length > 0;

  return (
    <div style={{ height: 'calc(100vh - 100px)' }}>
      <Row gutter={16} style={{ height: '100%' }}>
        {/* Left: Editor */}
        <Col span={10} style={{ height: '100%' }}>
          <Card
            title={
              <Input
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                onBlur={saveProject}
                bordered={false}
                style={{ fontSize: 16, fontWeight: 'bold' }}
                placeholder="项目标题"
              />
            }
            style={{ height: '100%' }}
            bodyStyle={{ height: 'calc(100% - 57px)', padding: 0 }}
          >
            <MarkdownEditor
              value={markdown}
              onChange={setMarkdown}
            />
          </Card>
        </Col>

        {/* Middle: Preview */}
        <Col span={8} style={{ height: '100%' }}>
          <Card style={{ height: '100%' }} bodyStyle={{ height: 'calc(100% - 57px)', padding: 0 }}>
            <VideoPreview
              scenes={scenes}
              config={config}
              audioPath={scenes[0]?.audioPath}
              wordTimings={scenes[0]?.wordTimings}
              totalDuration={scenes.reduce((sum, s) => sum + (s.audioDuration || s.duration || 0), 0)}
              loading={loading}
            />
          </Card>
        </Col>

        {/* Right: Controls */}
        <Col span={6} style={{ height: '100%' }}>
          <Card style={{ height: '100%', overflow: 'auto' }}>
            {/* Render progress */}
            {isRendering && (
              <div style={{ marginBottom: 16 }}>
                <Progress
                  percent={renderProgress}
                  status="active"
                  format={(percent) => `${percent}%`}
                />
                <p style={{ textAlign: 'center', color: '#666', margin: '8px 0' }}>
                  {renderMessage}
                </p>
              </div>
            )}
            <Tabs
              items={[
                {
                  key: 'scenes',
                  label: '场景',
                  children: (
                    <SceneList
                      scenes={scenes}
                      onSceneClick={(scene) => console.log('Scene clicked:', scene)}
                    />
                  )
                },
                {
                  key: 'settings',
                  label: '设置',
                  children: (
                    <div>
                      <RenderModeSelector
                        value={config.renderMode}
                        onChange={setRenderMode}
                      />
                      <div style={{ marginTop: 24 }}>
                        <BackgroundSelector
                          value={config.background}
                          onChange={setBackgroundConfig}
                        />
                      </div>
                    </div>
                  )
                },
                {
                  key: 'actions',
                  label: '操作',
                  children: (
                    <ControlPanel
                      projectId={id || project?.id}
                      isLoading={loading}
                      isParsing={isParsing}
                      isGeneratingTTS={isGeneratingTTS}
                      isRendering={isRendering}
                      hasScenes={hasScenes}
                      hasAudio={hasAudio}
                      hasVideo={hasVideo}
                      hasMarkdown={hasMarkdown}
                      onParse={handleParse}
                      onGenerateTTS={handleGenerateTTS}
                      onRender={handleRender}
                      onDownload={handleDownload}
                    />
                  )
                }
              ]}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}

export default Editor;
