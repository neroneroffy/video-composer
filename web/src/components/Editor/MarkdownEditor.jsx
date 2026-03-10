import React from 'react';
import MDEditor from '@uiw/react-md-editor';
import './MarkdownEditor.css';

export function MarkdownEditor({ value, onChange, height = '100%' }) {
  return (
    <div
      className="markdown-editor-container"
      style={{ height }}
      data-color-mode="light"
    >
      <MDEditor
        value={value}
        onChange={(val) => onChange?.(val || '')}
        height="100%"
        preview="live"
        hideToolbar={false}
        enableScroll={true}
        visibleDragbar={false}
        textareaProps={{
          placeholder: `在此输入 Markdown 内容...

支持格式：
# 标题
## 二级标题
### 三级标题
- 无序列表
1. 有序列表

行内代码

使用 --- 分隔场景（多场景模式）

行内颜色：
<span style="color: #ff0000">红色文字</span>`
        }}
      />
    </div>
  );
}

export default MarkdownEditor;
