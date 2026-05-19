import React, { useState, useEffect, useRef } from 'react';
import { useAiStore } from '../stores/aiStore.js';
import { 
  Bot, 
  Send, 
  Trash2, 
  Plus, 
  FileText, 
  Sparkles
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
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchSessions();
    fetchModels();
  }, []);

  // Autoscroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingMessageContent]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !activeSessionId || streaming) return;

    const query = input.trim();
    setInput('');
    await sendMessage(
      activeSessionId, 
      query, 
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

        <form onSubmit={handleSubmit} className="flex gap-1.5">
          <input
            type="text"
            placeholder={activeSessionId ? "Ask the AI assistant..." : "Create a chat session..."}
            disabled={!activeSessionId || streaming}
            className="flex-1 bg-zinc-900 border border-zinc-800 rounded-md px-2.5 py-1.5 text-xs text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-zinc-700 disabled:opacity-50"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button
            type="submit"
            disabled={!activeSessionId || !input.trim() || streaming}
            className="p-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-zinc-800 text-white disabled:text-zinc-500 rounded-md flex items-center justify-center cursor-pointer transition-colors shadow shrink-0"
          >
            <Send size={12} />
          </button>
        </form>
      </div>
    </div>
  );
};
export default AiSidebar;
