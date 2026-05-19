import React from 'react';
import { Streamdown } from 'streamdown';
import { math } from '@streamdown/math';
import { createCodePlugin } from '@streamdown/code';
import { createCjkPlugin } from '@streamdown/cjk';
import { mermaid } from '@streamdown/mermaid';

interface StreamdownRendererProps {
  content: string;
}

const code = createCodePlugin({
  themes: ['github-light', 'github-dark'],
});

const cjk = createCjkPlugin();

const getParagraphText = (node: any): string => {
  if (!node) return '';
  if (typeof node === 'string') return node;
  if (typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(getParagraphText).join('');
  if (node.props && node.props.children) return getParagraphText(node.props.children);
  return '';
};

const slugify = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-');

const renderHeading = (Level: 'h1' | 'h2' | 'h3' | 'h4', className: string, children: React.ReactNode) => {
  const text = getParagraphText(children);
  const id = slugify(text);
  const Tag = Level;
  return (
    <Tag id={id} className={`${className} scroll-mt-16`}>
      {children}
    </Tag>
  );
};

export const StreamdownRenderer: React.FC<StreamdownRendererProps> = ({ content }) => {
  return (
    <div className="markdown-body text-zinc-300 p-2 select-text selection:bg-indigo-600/40">
      <Streamdown 
        plugins={{ math, code, cjk, mermaid }}
        components={{
          h1: ({ children }) => renderHeading('h1', 'text-2xl font-bold text-zinc-100 mt-6 mb-3 border-b border-zinc-800 pb-1', children),
          h2: ({ children }) => renderHeading('h2', 'text-xl font-semibold text-zinc-200 mt-5 mb-2', children),
          h3: ({ children }) => renderHeading('h3', 'text-lg font-medium text-zinc-300 mt-4 mb-2', children),
          h4: ({ children }) => renderHeading('h4', 'text-base font-medium text-zinc-400 mt-3 mb-1', children),
        }}
      >
        {content}
      </Streamdown>
    </div>
  );
};
