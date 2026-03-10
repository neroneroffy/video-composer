import { create } from 'zustand';

export const useProjectStore = create((set, get) => ({
  // Current project
  project: null,
  scenes: [],

  // Project config
  config: {
    renderMode: 'single',
    backgroundColor: '#1a1a2e',
    textColor: '#ffffff',
    fontFamily: 'Noto Sans SC',
    background: {
      type: 'color',
      color: '#1a1a2e',
      imageUrl: null,
      imageFit: 'cover',
      imageOpacity: 1,
      imageBlur: 0
    },
    voice: 'zh-CN-XiaoxiaoNeural'
  },

  // Editor state
  markdown: '',
  isDirty: false,

  // Preview state
  previewData: null,
  isPlaying: false,

  // Loading states
  isLoading: false,
  isParsing: false,
  isGeneratingTTS: false,
  isRendering: false,

  // Task state
  currentTask: null,

  // Actions
  setProject: (project) => set({ project, isDirty: false }),

  setMarkdown: (markdown) => set({ markdown, isDirty: true }),

  setConfig: (config) => set((state) => {
    // 如果 config 是字符串，先解析为对象
    const configObj = typeof config === 'string' ? JSON.parse(config) : config;
    return {
      config: { ...state.config, ...configObj }
    };
  }),

  setBackgroundConfig: (background) => set((state) => ({
    config: {
      ...state.config,
      background: { ...state.config.background, ...background }
    }
  })),

  setRenderMode: (renderMode) => set((state) => ({
    config: { ...state.config, renderMode }
  })),

  setScenes: (scenes) => set({ scenes }),

  setPreviewData: (previewData) => set({ previewData }),

  setIsPlaying: (isPlaying) => set({ isPlaying }),

  setLoading: (isLoading) => set({ isLoading }),

  setParsing: (isParsing) => set({ isParsing }),

  setGeneratingTTS: (isGeneratingTTS) => set({ isGeneratingTTS }),

  setRendering: (isRendering) => set({ isRendering }),

  setCurrentTask: (currentTask) => set({ currentTask }),

  reset: () => set({
    project: null,
    scenes: [],
    markdown: '',
    isDirty: false,
    previewData: null,
    isPlaying: false,
    currentTask: null,
    config: {
      renderMode: 'single',
      backgroundColor: '#1a1a2e',
      textColor: '#ffffff',
      fontFamily: 'Noto Sans SC',
      background: {
        type: 'color',
        color: '#1a1a2e',
        imageUrl: null,
        imageFit: 'cover',
        imageOpacity: 1,
        imageBlur: 0
      },
      voice: 'zh-CN-XiaoxiaoNeural'
    }
  }),

  // Get total duration
  getTotalDuration: () => {
    const { scenes } = get();
    return scenes.reduce((sum, scene) => sum + (scene.audioDuration || scene.duration || 0), 0);
  }
}));

export default useProjectStore;
