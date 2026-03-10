import { marked } from 'marked';

export class MarkdownParser {
  constructor(options = {}) {
    this.sceneSeparator = /\n---\n/;
    this.renderMode = options.renderMode || 'single';
  }

  parse(markdown) {
    let scenes;

    if (this.renderMode === 'single') {
      scenes = [this.parseScene(markdown.trim(), 1, 'continuous')];
    } else {
      const sceneTexts = markdown.split(this.sceneSeparator);
      scenes = sceneTexts
        .map((text, index) => this.parseScene(text.trim(), index + 1))
        .filter(scene => scene.content.length > 0);
    }

    return {
      scenes,
      renderMode: this.renderMode,
      totalDuration: scenes.reduce((sum, s) => sum + s.duration, 0)
    };
  }

  parseScene(text, sceneId, forceType = null) {
    const tokens = marked.lexer(text);
    const content = this.processTokens(tokens);
    const plainText = this.extractPlainText(content);

    return {
      id: sceneId,
      type: forceType || this.detectSceneType(tokens),
      content,
      plainText,
      duration: this.estimateDuration(plainText)
    };
  }

  processTokens(tokens) {
    const result = [];

    for (const token of tokens) {
      switch (token.type) {
        case 'heading':
          result.push({
            type: `h${token.depth}`,
            text: token.text,
            segments: this.parseInlineStyles(token.text)
          });
          break;
        case 'paragraph':
          result.push({
            type: 'p',
            text: token.text,
            segments: this.parseInlineStyles(token.text)
          });
          break;
        case 'list':
          result.push({
            type: token.ordered ? 'ol' : 'ul',
            items: token.items.map(item => ({
              text: item.text,
              segments: this.parseInlineStyles(item.text)
            }))
          });
          break;
        case 'code':
          result.push({
            type: 'code',
            text: token.text,
            lang: token.lang || 'text'
          });
          break;
        case 'space':
          // Skip empty lines
          break;
        default:
          if (token.raw && token.raw.trim()) {
            result.push({
              type: token.type,
              text: token.raw.trim()
            });
          }
      }
    }

    return result;
  }

  parseInlineStyles(text) {
    const segments = [];
    const spanRegex = /<span\s+style="([^"]+)"[^>]*>([^<]+)<\/span>/gi;
    let lastIndex = 0;
    let match;

    while ((match = spanRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        segments.push({
          text: text.slice(lastIndex, match.index),
          style: {}
        });
      }

      const styleStr = match[1];
      const style = this.parseStyleString(styleStr);

      segments.push({
        text: match[2],
        style
      });

      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
      segments.push({
        text: text.slice(lastIndex),
        style: {}
      });
    }

    if (segments.length === 0) {
      return [{ text, style: {} }];
    }

    return segments;
  }

  parseStyleString(styleStr) {
    const style = {};
    const parts = styleStr.split(';').filter(Boolean);

    for (const part of parts) {
      const [key, value] = part.split(':').map(s => s.trim());
      if (key && value) {
        const camelKey = key.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
        style[camelKey] = value;
      }
    }

    return style;
  }

  extractPlainText(content) {
    return content.map(item => {
      if (item.items) {
        return item.items.map(i => i.text).join(' ');
      }
      return item.text;
    }).join(' ');
  }

  detectSceneType(tokens) {
    if (tokens.some(t => t.type === 'heading' && t.depth === 1)) {
      return 'title';
    }
    return 'content';
  }

  estimateDuration(text) {
    const charCount = text.replace(/\s/g, '').length;
    const seconds = charCount / 3.5;
    const padding = this.renderMode === 'single' ? 0.5 : 1.5;
    return Math.ceil(seconds + padding);
  }
}

export default MarkdownParser;
