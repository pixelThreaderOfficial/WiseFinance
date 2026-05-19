import React, { useState, useEffect } from 'react';
import { useDocumentStore } from '../stores/documentStore.js';
import { StreamdownRenderer } from './StreamdownRenderer.js';
import { 
  Save, 
  Edit3, 
  Maximize2, 
  Minimize2,
  Tag as TagIcon
} from 'lucide-react';

export const Editor: React.FC = () => {
  const { 
    activeDocument, 
    updateDocument, 
    flatDocuments 
  } = useDocumentStore();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [summary, setSummary] = useState('');
  const [parentId, setParentId] = useState<number | null>(null);
  const [isPublished, setIsPublished] = useState(0);
  const [tagsInput, setTagsInput] = useState('');
  
  const [viewMode, setViewMode] = useState<'split' | 'edit' | 'preview'>('split');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'dirty'>('saved');

  // Load document values when activeDocument changes
  useEffect(() => {
    if (activeDocument) {
      setTitle(activeDocument.title);
      setContent(activeDocument.content);
      setSummary(activeDocument.summary);
      setParentId(activeDocument.parentId);
      setIsPublished(activeDocument.isPublished);
      setTagsInput(activeDocument.tags ? activeDocument.tags.map((t) => t.name).join(', ') : '');
      setSaveStatus('saved');
    }
  }, [activeDocument]);

  // Handle autosave simulation or explicit save
  const handleSave = async (silent = false) => {
    if (!activeDocument) return;
    if (!silent) setSaveStatus('saving');

    const tagsArr = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    try {
      await updateDocument(activeDocument.id, {
        title,
        content,
        summary,
        parentId: parentId ? Number(parentId) : null,
        isPublished,
        tags: tagsArr,
      });
      setSaveStatus('saved');
    } catch (e) {
      console.error(e);
      setSaveStatus('dirty');
    }
  };

  // Keyboard shortcuts (Ctrl+S to save)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [title, content, summary, parentId, isPublished, tagsInput, activeDocument]);

  if (!activeDocument) {
    return (
      <div className="flex-1 bg-zinc-900 flex flex-col items-center justify-center text-zinc-500 p-8 select-none">
        <Edit3 size={48} className="text-zinc-700 mb-4 animate-pulse" />
        <span className="font-semibold text-sm">No Document Selected</span>
        <p className="text-xs text-zinc-600 mt-2 max-w-xs text-center">
          Select an article from the sidebar tree explorer or create a new corporate node to begin writing documentation.
        </p>
      </div>
    );
  }

  // Filter out current document and its children to prevent cyclic relationships
  const eligibleParents = flatDocuments.filter((d) => d.id !== activeDocument.id);

  return (
    <div className={`flex-1 bg-zinc-900 flex flex-col h-screen overflow-hidden ${
      isFullscreen ? 'fixed inset-0 z-50 bg-zinc-900' : ''
    }`}>
      {/* Editor Control Ribbon */}
      <div className="h-12 border-b border-zinc-800 bg-zinc-950/60 px-4 flex items-center justify-between select-none shrink-0">
        {/* Left segment */}
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 border border-zinc-700">
            ID: {activeDocument.id}
          </span>
          <span className="text-xs text-zinc-500 font-mono">
            {saveStatus === 'saved' && <span className="text-emerald-400">● Changes saved</span>}
            {saveStatus === 'saving' && <span className="text-amber-400">● Saving...</span>}
            {saveStatus === 'dirty' && <span className="text-rose-400">● Unsaved edits (Ctrl+S)</span>}
          </span>
        </div>

        {/* Middle segment: View Mode Switches */}
        <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-md p-0.5">
          <button
            className={`px-2.5 py-1 text-[11px] font-semibold rounded cursor-pointer transition-all ${
              viewMode === 'edit' 
                ? 'bg-zinc-800 text-zinc-100' 
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
            onClick={() => setViewMode('edit')}
          >
            Editor
          </button>
          <button
            className={`px-2.5 py-1 text-[11px] font-semibold rounded cursor-pointer transition-all ${
              viewMode === 'split' 
                ? 'bg-zinc-800 text-zinc-100' 
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
            onClick={() => setViewMode('split')}
          >
            Split Pane
          </button>
          <button
            className={`px-2.5 py-1 text-[11px] font-semibold rounded cursor-pointer transition-all ${
              viewMode === 'preview' 
                ? 'bg-zinc-800 text-zinc-100' 
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
            onClick={() => setViewMode('preview')}
          >
            Live Preview
          </button>
        </div>

        {/* Right segment: Actions */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleSave()}
            className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded text-[11px] flex items-center gap-1 cursor-pointer transition-colors shadow"
          >
            <Save size={12} />
            Save Changes
          </button>
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Editor"}
            className="p-1.5 hover:bg-zinc-800 rounded text-zinc-400 hover:text-zinc-200 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>
      </div>

      {/* Main Workspace split */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Side: Writing Canvas */}
        {(viewMode === 'edit' || viewMode === 'split') && (
          <div className="flex-1 flex flex-col border-r border-zinc-800 overflow-y-auto p-6 space-y-4">
            {/* Title Input */}
            <div>
              <label className="text-[10px] uppercase font-bold tracking-wider text-zinc-500 block mb-1">
                Wiki Title
              </label>
              <input
                type="text"
                placeholder="Enter document title..."
                className="w-full bg-zinc-900 border border-zinc-800 rounded-md px-3 py-2 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:border-zinc-700 text-sm font-semibold"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  setSaveStatus('dirty');
                }}
              />
            </div>

            {/* Markdown Textarea */}
            <div className="flex-1 flex flex-col min-h-[300px]">
              <label className="text-[10px] uppercase font-bold tracking-wider text-zinc-500 block mb-1">
                Markdown Corpus
              </label>
              <textarea
                placeholder="Write markdown here... Supports LaTeX like $$LTV = ...$$ for math and tables."
                className="flex-1 w-full bg-zinc-950 border border-zinc-800 rounded-md p-3 text-zinc-200 placeholder-zinc-700 font-mono text-xs focus:outline-none focus:border-zinc-700 resize-none leading-relaxed"
                value={content}
                onChange={(e) => {
                  setContent(e.target.value);
                  setSaveStatus('dirty');
                }}
              />
            </div>

            {/* Document Metadata Form */}
            <div className="grid grid-cols-2 gap-4 bg-zinc-950/40 p-4 border border-zinc-800/80 rounded-lg shrink-0">
              <div className="col-span-2">
                <label className="text-[10px] uppercase font-bold tracking-wider text-zinc-500 block mb-1">
                  Document Summary Abstract
                </label>
                <textarea
                  placeholder="Summary used for cards, RAG snippets, and command searches..."
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-md px-3 py-1.5 text-xs text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-zinc-700 resize-none h-12"
                  value={summary}
                  onChange={(e) => {
                    setSummary(e.target.value);
                    setSaveStatus('dirty');
                  }}
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold tracking-wider text-zinc-500 block mb-1">
                  Nesting Parent Page
                </label>
                <select
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-md px-2 py-1.5 text-xs text-zinc-300 focus:outline-none focus:border-zinc-700"
                  value={parentId || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setParentId(val ? Number(val) : null);
                    setSaveStatus('dirty');
                  }}
                >
                  <option value="">[None - Root Node]</option>
                  {eligibleParents.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold tracking-wider text-zinc-500 block mb-1">
                  Document Tags (Comma Separated)
                </label>
                <div className="relative">
                  <TagIcon className="absolute left-2.5 top-2 text-zinc-600" size={13} />
                  <input
                    type="text"
                    placeholder="saas, investing, risk"
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-md pl-8 pr-2 py-1.5 text-xs text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-zinc-700 font-mono"
                    value={tagsInput}
                    onChange={(e) => {
                      setTagsInput(e.target.value);
                      setSaveStatus('dirty');
                    }}
                  />
                </div>
              </div>

              <div className="col-span-2 flex items-center justify-between pt-2 border-t border-zinc-800/40">
                <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-500">
                  Publication Status
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setIsPublished(0);
                      setSaveStatus('dirty');
                    }}
                    className={`px-3 py-1 rounded text-[10px] font-semibold border transition-all cursor-pointer ${
                      isPublished === 0
                        ? 'bg-zinc-800 border-zinc-700 text-zinc-100'
                        : 'border-transparent text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    Draft
                  </button>
                  <button
                    onClick={() => {
                      setIsPublished(1);
                      setSaveStatus('dirty');
                    }}
                    className={`px-3 py-1 rounded text-[10px] font-semibold border transition-all cursor-pointer ${
                      isPublished === 1
                        ? 'bg-indigo-950/60 border-indigo-700/60 text-indigo-300'
                        : 'border-transparent text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    Published
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Right Side: Render Preview Canvas */}
        {(viewMode === 'preview' || viewMode === 'split') && (
          <div className="flex-1 bg-zinc-950 overflow-y-auto p-8">
            <div className="max-w-2xl mx-auto">
              <div className="text-[10px] uppercase tracking-widest font-bold text-indigo-400 mb-2 font-mono">
                Streamdown Live Output
              </div>
              <h1 className="text-3xl font-extrabold text-zinc-100 tracking-tight border-b border-zinc-800 pb-2 mb-4">
                {title || 'Untitled Document'}
              </h1>
              <div className="min-h-[400px]">
                <StreamdownRenderer content={content} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
