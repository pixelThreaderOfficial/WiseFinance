import React, { useEffect, useState } from 'react';
import { useDocumentStore, DocumentNode } from '../../../cms-panel/src/stores/documentStore.js';
import { Sidebar } from '../../../cms-panel/src/components/Sidebar.js';
import { Reader } from '../components/Reader.js';
import { AiSidebar } from '../components/AiSidebar.js';
import { CommandPalette } from '../components/CommandPalette.js';
import { Database } from 'lucide-react';

export const Explorer: React.FC = () => {
  const { 
    flatDocuments, 
    activeDocument, 
    loading, 
    fetchDocuments, 
    fetchDocumentById 
  } = useDocumentStore();

  const [activeTab, setActiveTab] = useState<'pages' | 'assets'>('pages');
  const [aiSidebarWidth, setAiSidebarWidth] = useState(320);
  const [isResizing, setIsResizing] = useState(false);

  useEffect(() => {
    // 1. Fetch documents tree
    fetchDocuments();
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing) return;
      // Calculate width from the right side of the viewport
      const newWidth = window.innerWidth - e.clientX;
      // Ideal constraints: min 240px, max 600px
      if (newWidth >= 240 && newWidth <= 600) {
        setAiSidebarWidth(newWidth);
      }
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    if (isResizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isResizing]);

  const handleSelectDoc = async (node: DocumentNode) => {
    setActiveTab('pages');
    await fetchDocumentById(node.id);
  };

  const handleSelectDocById = async (id: number) => {
    setActiveTab('pages');
    await fetchDocumentById(id);
  };

  const startResizing = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  };

  return (
    <div className="flex h-screen w-screen bg-zinc-950 text-zinc-100 font-sans antialiased overflow-hidden select-none">
      {/* Left Explorer Sidebar (Fixed Width ~ 256px) */}
      <div className="w-64 h-full shrink-0 border-r border-zinc-800 flex flex-col bg-zinc-950 overflow-hidden">
        <Sidebar 
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onSelectDoc={handleSelectDoc}
          onCreateRootPage={() => alert('Access CMS panel to manage and edit root pages.')}
          className="w-full h-full"
        />
      </div>

      {/* Center Reader Panel (Scales fluidly to take up exactly the remaining viewport space!) */}
      <div className="flex-1 h-full flex flex-col bg-zinc-900/10 min-w-0">
        {/* Global Header ribbon */}
        <div className="h-12 border-b border-zinc-800 bg-zinc-950/60 px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase font-bold tracking-widest text-zinc-500">
              Corporate Wiki Ledger
            </span>
          </div>
          
          {/* Command Palette search trigger */}
          <CommandPalette onSelectDoc={handleSelectDocById} />
        </div>

        {/* Structured Document Canvas */}
        <div className="flex-1 flex overflow-hidden">
          {activeTab === 'pages' ? (
            <Reader 
              document={activeDocument}
              loading={loading}
              onSelectDoc={handleSelectDocById}
              flatDocs={flatDocuments}
            />
          ) : (
            <div className="flex-1 bg-zinc-900/40 p-8 flex flex-col items-center justify-center text-center text-zinc-500 select-none">
              <Database size={36} className="text-zinc-800 mb-2" />
              <span className="text-xs font-semibold">Media catalog browsing is supported in the CMS admin dashboard.</span>
              <a 
                href="http://localhost:5174" 
                target="_blank" 
                rel="noreferrer"
                className="text-xs text-indigo-400 hover:text-indigo-300 underline mt-2"
              >
                Open CMS panel &rarr;
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Resizer Handle */}
      <div
        onMouseDown={startResizing}
        className={`w-1 cursor-col-resize hover:bg-indigo-500/50 active:bg-indigo-500 transition-colors shrink-0 h-full relative z-30 ${
          isResizing ? 'bg-indigo-500' : 'bg-zinc-800/80'
        }`}
      />

      {/* Right AI context RAG Panel (Draggable Width) */}
      <div 
        style={{ width: aiSidebarWidth }}
        className="h-full shrink-0 flex flex-col bg-zinc-950 overflow-hidden"
      >
        <AiSidebar 
          activeDocumentId={activeDocument?.id || null} 
          onSelectDoc={handleSelectDocById}
        />
      </div>
    </div>
  );
};
export default Explorer;
