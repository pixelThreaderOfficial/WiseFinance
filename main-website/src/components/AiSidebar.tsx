import React, { useState, useEffect, useRef } from 'react';
import { useAiStore } from '../stores/aiStore.js';
import { 
  Bot, 
  Send, 
  Trash2, 
  Plus, 
  FileText, 
  Sparkles,
  Monitor,
  X
} from 'lucide-react';

import { StreamdownRenderer } from './StreamdownRenderer.js';

interface AiSidebarProps {
  activeDocumentId: number | null;
  onSelectDoc: (id: number) => void;
}

export const AiSidebar: React.FC<AiSidebarProps> = ({ activeDocumentId, onSelectDoc }) => {
  const { 
    sessions, 
    activeSessionId, 
    messages, 
    streamingMessageContent, 
    streaming, 
    loading, 
    error,
    fetchSessions,
    createSession,
    deleteSession,
    setActiveSessionId,
    sendMessage,
    fetchModels
  } = useAiStore();

  const [input, setInput] = useState('');
  const [useActiveDoc, setUseActiveDoc] = useState(true);
  const [attachments, setAttachments] = useState<{ id: string; name: string; type: string; url: string; uploading: boolean }[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    fetchSessions();
    fetchModels();
  }, []);

  // Autoscroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingMessageContent]);

  // Textarea auto-growing as you type
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 128)}px`;
    }
  }, [input]);

  const addFiles = async (fileList: File[] | FileList) => {
    const filesArray = Array.from(fileList);
    if (filesArray.length === 0) return;

    const newAttachments = filesArray.map((file) => {
      const id = Math.random().toString(36).substring(7);
      return {
        id,
        name: file.name,
        type: file.type,
        url: URL.createObjectURL(file), // Temp local URL for quick previews
        uploading: true,
      };
    });

    setAttachments((prev) => [...prev, ...newAttachments]);

    // Background upload each file
    for (let i = 0; i < filesArray.length; i++) {
      const file = filesArray[i];
      const targetMetadata = newAttachments[i];
      
      const formData = new FormData();
      formData.append('file', file);

      try {
        const response = await fetch('http://localhost:5000/api/assets/upload', {
          method: 'POST',
          body: formData,
        });

        if (!response.ok) throw new Error('Upload failed');
        const assetResult = await response.json();

        // Update with permanent URL
        setAttachments((prev) =>
          prev.map((att) =>
            att.id === targetMetadata.id
              ? { ...att, url: `http://localhost:5000${assetResult.path}`, uploading: false }
              : att
          )
        );
      } catch (err) {
        console.error('File upload failed:', err);
        // Remove failed attachment
        setAttachments((prev) => prev.filter((att) => att.id !== targetMetadata.id));
      }
    }
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => {
      const target = prev.find((att) => att.id === id);
      if (target?.url && target.url.startsWith('blob:')) {
        URL.revokeObjectURL(target.url);
      }
      return prev.filter((att) => att.id !== id);
    });
  };

  const handleScreenshotAttach = async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getDisplayMedia) {
      alert('Screen capture API is not supported in this browser.');
      return;
    }
    
    let stream: MediaStream | null = null;
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;

    try {
      stream = await navigator.mediaDevices.getDisplayMedia({
        audio: false,
        video: true,
      });

      video.srcObject = stream;

      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve();
        video.onerror = () => reject(new Error('Failed to load screen stream'));
      });

      await video.play();

      const width = video.videoWidth;
      const height = video.videoHeight;
      if (!width || !height) return;

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) return;

      context.drawImage(video, 0, 0, width, height);
      
      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, 'image/png');
      });
      if (!blob) return;

      const timestamp = new Date()
        .toISOString()
        .replace(/[:.]/g, '-')
        .replace('T', '_')
        .replace('Z', '');

      const file = new File([blob], `screenshot-${timestamp}.png`, {
        lastModified: Date.now(),
        type: 'image/png',
      });

      addFiles([file]);
    } catch (error: any) {
      console.warn('Screenshot canceled:', error);
    } finally {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      video.pause();
      video.srcObject = null;
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    const files: File[] = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].kind === 'file') {
        const file = items[i].getAsFile();
        if (file) files.push(file);
      }
    }

    if (files.length > 0) {
      e.preventDefault();
      addFiles(files);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const form = textareaRef.current?.form;
      if (form) {
        form.requestSubmit();
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = input.trim();
    const activeFiles = attachments.filter((att) => !att.uploading);
    
    if ((!query && activeFiles.length === 0) || !activeSessionId || streaming) return;

    setInput('');
    
    // Construct final query with references in markdown
    let finalContent = query;
    if (activeFiles.length > 0) {
      const links = activeFiles.map((att) => `[${att.name}](${att.url})`).join(', ');
      finalContent += `\n\n*(Attached file(s): ${links})*`;
    }

    // Cleanup state
    setAttachments([]);

    await sendMessage(
      activeSessionId, 
      finalContent, 
      useActiveDoc ? activeDocumentId : null
    );
  };

  return (
    <div className="w-full bg-zinc-950/80 border-l border-zinc-800 flex flex-col h-full select-none shrink-0">
      {/* Sidebar Header */}
      <div className="p-4 border-b border-zinc-800 space-y-3 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600/10 border border-indigo-500/20 p-1.5 rounded-lg">
              <Bot size={15} className="text-indigo-400" />
            </div>
            <span className="font-bold text-xs uppercase tracking-wider text-indigo-400">
              RAG Finance Agent
            </span>
          </div>

          {/* Model Display */}
          <span className="text-[10px] font-semibold font-mono bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded text-zinc-400 flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
            gemma4:e2b
          </span>
        </div>

        {/* Chat Sessions list dropdown */}
        <div className="flex items-center gap-1">
          <select
            className="flex-1 bg-zinc-900 border border-zinc-800 rounded-md px-2 py-1 text-xs text-zinc-300 focus:outline-none focus:border-zinc-700"
            value={activeSessionId || ''}
            onChange={(e) => {
              const val = e.target.value;
              setActiveSessionId(val ? Number(val) : null);
            }}
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}
              </option>
            ))}
          </select>
          <button
            title="New Chat Session"
            onClick={() => createSession('Session ' + (sessions.length + 1))}
            className="p-1.5 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded text-zinc-400 hover:text-zinc-200 cursor-pointer shrink-0"
          >
            <Plus size={13} />
          </button>
          {activeSessionId && (
            <button
              title="Delete Active Session"
              onClick={() => {
                if (confirm('Delete current conversational thread?')) {
                  deleteSession(activeSessionId);
                }
              }}
              className="p-1.5 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 rounded text-zinc-400 hover:text-red-400 cursor-pointer shrink-0"
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Main chat history list */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {loading ? (
          <div className="text-center text-xs text-zinc-500 py-8 italic">
            Retrieving thread ledger...
          </div>
        ) : messages.length === 0 && !streamingMessageContent ? (
          <div className="text-center py-12 px-4 select-none">
            <Sparkles size={24} className="text-zinc-800 mx-auto mb-3" />
            <p className="text-[11px] font-semibold text-zinc-500">Ask Financial Questions</p>
            <p className="text-[10px] text-zinc-600 mt-1 leading-relaxed">
              Query corporate cash rates, SaaS valuation formulas, stock metrics, or budget goals.
            </p>
          </div>
        ) : (
          <div className="space-y-5 select-text">
            {messages.map((msg) => (
              <div 
                key={msg.id} 
                className={`space-y-1.5 ${
                  msg.role === 'user' ? 'max-w-[85%] ml-auto' : 'w-full max-w-full mr-auto border-b border-zinc-900/40 pb-4'
                }`}
              >
                {msg.role === 'user' ? (
                  <div className="p-2.5 rounded-lg text-xs leading-relaxed bg-indigo-600/15 border border-indigo-500/20 text-indigo-200 rounded-tr-none">
                    {msg.content}
                  </div>
                ) : (
                  <div className="text-xs leading-relaxed text-zinc-300">
                    <div className="flex items-center gap-1.5 text-[9px] uppercase font-bold text-zinc-500 tracking-wider mb-1 select-none">
                      <Sparkles size={9} className="text-indigo-400" />
                      WiseFinance AI
                    </div>
                    <StreamdownRenderer content={msg.content} />
                  </div>
                )}

                {/* Citation source bubbles */}
                {msg.citations && msg.citations.length > 0 && (
                  <div className="flex flex-col gap-1 pl-1 mt-2 select-none">
                    <span className="text-[9px] uppercase font-bold text-zinc-500 tracking-wider">
                      References ({msg.citations.length})
                    </span>
                    {msg.citations.map((cit, idx) => (
                      <div 
                        key={idx}
                        onClick={() => onSelectDoc(cit.documentId)}
                        className="text-[10px] text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                      >
                        <FileText size={10} className="shrink-0" />
                        <span className="truncate max-w-[180px]">[{idx + 1}] {cit.title}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {/* SSE Streaming Indicator Bubble */}
            {streamingMessageContent && (
              <div className="space-y-1.5 w-full max-w-full mr-auto py-1">
                <div className="text-xs leading-relaxed text-zinc-300">
                  <div className="flex items-center gap-1.5 text-[9px] uppercase font-bold text-zinc-500 tracking-wider mb-1 select-none">
                    <Sparkles size={9} className="text-indigo-400 animate-pulse" />
                    WiseFinance AI (Streaming)
                  </div>
                  <StreamdownRenderer content={streamingMessageContent} />
                  <span className="inline-block w-1.5 h-3.5 bg-indigo-400 ml-1 animate-pulse" />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {error && (
        <div className="bg-red-950/40 border-t border-red-800 text-red-400 text-[10px] p-2 select-text">
          {error}
        </div>
      )}

      {/* Input Submit box */}
      <div className="p-3 border-t border-zinc-800 bg-zinc-950 space-y-2 shrink-0">
        {/* Active Doc Switch context indicator */}
        {activeDocumentId && (
          <label className="flex items-center gap-1.5 text-[10px] font-semibold text-zinc-500 cursor-pointer hover:text-zinc-400 select-none">
            <input 
              type="checkbox"
              checked={useActiveDoc}
              onChange={() => setUseActiveDoc(!useActiveDoc)}
              className="accent-indigo-500 rounded border-zinc-800"
            />
            Attach Active Document Context
          </label>
        )}

        {/* Hidden File input */}
        <input 
          type="file" 
          ref={fileInputRef} 
          onChange={(e) => {
            if (e.target.files) addFiles(e.target.files);
            e.target.value = '';
          }} 
          className="hidden" 
          multiple
        />

        {/* Premium Composer Container */}
        <form 
          onSubmit={handleSubmit} 
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragOver(false);
            if (e.dataTransfer?.files) addFiles(e.dataTransfer.files);
          }}
          className={`flex flex-col gap-2 p-2 bg-zinc-900 border rounded-lg transition-all ${
            isDragOver 
              ? 'border-indigo-500 ring-1 ring-indigo-500/20 bg-zinc-900/80' 
              : 'border-zinc-800 focus-within:border-indigo-500/50 focus-within:ring-1 focus-within:ring-indigo-500/20'
          }`}
        >
          {/* File Attachment Previews */}
          {attachments.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pb-1.5 border-b border-zinc-800/60 max-h-24 overflow-y-auto">
              {attachments.map((att) => (
                <div 
                  key={att.id} 
                  className="relative group flex items-center gap-1.5 p-1 bg-zinc-950 border border-zinc-850 rounded text-[10px] max-w-[130px] shrink-0"
                >
                  {att.type.startsWith('image/') ? (
                    <img src={att.url} className="w-6 h-6 rounded object-cover shrink-0" />
                  ) : (
                    <div className="w-6 h-6 rounded bg-indigo-950/40 text-indigo-400 flex items-center justify-center shrink-0">
                      <FileText size={12} />
                    </div>
                  )}
                  <span className="truncate flex-1 pr-3 text-zinc-300 font-medium">
                    {att.name}
                  </span>
                  {att.uploading ? (
                    <div className="absolute right-1 top-1.5 w-1.5 h-1.5 border border-indigo-400 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <button
                      type="button"
                      onClick={() => removeAttachment(att.id)}
                      className="absolute top-0.5 right-0.5 p-0.5 text-zinc-500 hover:text-red-400 hover:bg-zinc-800 rounded transition-colors cursor-pointer"
                    >
                      <X size={8} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Message Textarea Input */}
          <textarea
            ref={textareaRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            disabled={!activeSessionId || streaming}
            placeholder={activeSessionId ? "Ask the AI assistant..." : "Select/create a chat session..."}
            className="w-full bg-transparent border-0 p-0 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:ring-0 resize-none max-h-32 min-h-[1.5rem] leading-relaxed"
          />

          {/* Action Toolbar segment */}
          <div className="flex items-center justify-between pt-1 border-t border-zinc-800/40 select-none">
            {/* Left elements: Attachments & Screen grabbers */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                title="Attach Files"
                disabled={!activeSessionId || streaming}
                onClick={() => fileInputRef.current?.click()}
                className="p-1 hover:bg-zinc-850 hover:text-zinc-200 border border-transparent hover:border-zinc-800 rounded text-zinc-400 cursor-pointer transition-all disabled:opacity-40"
              >
                <Plus size={12} />
              </button>

              <button
                type="button"
                title="Take Screenshot"
                disabled={!activeSessionId || streaming}
                onClick={handleScreenshotAttach}
                className="p-1 hover:bg-zinc-850 hover:text-zinc-200 border border-transparent hover:border-zinc-800 rounded text-zinc-400 cursor-pointer transition-all disabled:opacity-40"
              >
                <Monitor size={12} />
              </button>
            </div>

            {/* Right element: Send Submit button */}
            <button
              type="submit"
              disabled={!activeSessionId || (!input.trim() && attachments.length === 0) || streaming || attachments.some(a => a.uploading)}
              className="p-1 bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-850 text-white disabled:text-zinc-600 rounded flex items-center justify-center cursor-pointer transition-colors shadow shrink-0"
            >
              {streaming ? (
                <div className="w-3 h-3 border border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Send size={11} />
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
export default AiSidebar;
