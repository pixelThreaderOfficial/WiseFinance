import React, { useEffect, useState } from 'react';
import { useSearchStore } from '../stores/searchStore.js';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from './ui/dialog.js';
import { Search, FileText, ChevronRight, CornerDownLeft } from 'lucide-react';

interface CommandPaletteProps {
  onSelectDoc: (id: number) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ onSelectDoc }) => {
  const [isOpen, setIsOpen] = useState(false);
  const { query, chunks, documents, loading, triggerSearch, clearSearch } = useSearchStore();

  // 1. Keyboard trigger Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Reset search when dialog closes
  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      clearSearch();
    }
  };

  const handleSelect = (docId: number) => {
    onSelectDoc(docId);
    handleOpenChange(false);
  };

  return (
    <>
      {/* Floating Status Bar Button Indicator */}
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-md text-xs text-zinc-400 select-none cursor-pointer transition-colors shadow shrink-0"
      >
        <Search size={13} />
        <span>Search Ledger...</span>
        <kbd className="font-mono text-[9px] bg-zinc-950 border border-zinc-850 px-1 py-0.2 rounded text-zinc-500 font-semibold uppercase">
          Ctrl+K
        </kbd>
      </button>

      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        <DialogContent className="bg-zinc-950 border border-zinc-800 text-zinc-100 max-w-lg p-0 overflow-hidden shadow-2xl rounded-lg">
          <DialogHeader className="p-4 border-b border-zinc-850 bg-zinc-950/60 shrink-0">
            <DialogTitle className="text-sm font-semibold flex items-center gap-2 text-indigo-400">
              <Search size={15} />
              Unified Retrieval Index
            </DialogTitle>
            <DialogDescription className="text-[10px] text-zinc-500">
              Locate specific text segments, cash-flow metrics, formulas, or documentation tags.
            </DialogDescription>
          </DialogHeader>

          {/* Search Input Box */}
          <div className="p-3 bg-zinc-900/40 border-b border-zinc-850 flex items-center gap-2">
            <Search size={14} className="text-zinc-500" />
            <input
              type="text"
              placeholder="Search keyword, formula, or tags..."
              className="flex-1 bg-transparent text-xs text-zinc-200 placeholder-zinc-650 focus:outline-none"
              value={query}
              onChange={(e) => triggerSearch(e.target.value)}
              autoFocus
            />
            {loading && (
              <div className="w-3.5 h-3.5 border border-indigo-500 border-t-transparent animate-spin rounded-full shrink-0" />
            )}
          </div>

          {/* Results Grid Scroll Box */}
          <div className="max-h-80 overflow-y-auto p-2 space-y-2 select-none">
            {query.trim().length === 0 ? (
              <div className="text-center py-12 text-zinc-600 text-[11px] italic">
                Type something to crawl the RAG search indexes...
              </div>
            ) : chunks.length === 0 && documents.length === 0 && !loading ? (
              <div className="text-center py-12 text-zinc-600 text-[11px] italic">
                No matching financial logs found.
              </div>
            ) : (
              <div className="space-y-4">
                {/* 1. Scored Chunk Matches */}
                {chunks.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[9px] uppercase font-bold text-zinc-500 tracking-widest pl-2">
                      Matching Snippets ({chunks.length})
                    </span>
                    {chunks.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => handleSelect(item.documentId)}
                        className="group bg-zinc-900/30 hover:bg-indigo-950/20 border border-zinc-850/80 hover:border-indigo-900/40 p-2.5 rounded-lg cursor-pointer transition-all duration-150 flex gap-3 items-start"
                      >
                        <FileText size={15} className="text-zinc-500 group-hover:text-indigo-400 shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-zinc-300 group-hover:text-indigo-300 truncate">
                              {item.documentTitle}
                            </span>
                            <span className="text-[9px] font-bold font-mono bg-zinc-950 border border-zinc-850 px-1 py-0.2 rounded text-indigo-400 shrink-0">
                              Score: {item.score.toFixed(1)}
                            </span>
                          </div>
                          <p className="text-[10px] text-zinc-400 leading-normal mt-1 line-clamp-2 italic">
                            "{item.chunkContent}"
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 2. Documents Matches */}
                {documents.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[9px] uppercase font-bold text-zinc-500 tracking-widest pl-2">
                      Matching Pages ({documents.length})
                    </span>
                    {documents.map((doc) => (
                      <div
                        key={doc.id}
                        onClick={() => handleSelect(doc.id)}
                        className="group bg-zinc-900/30 hover:bg-indigo-950/20 border border-zinc-850/80 hover:border-indigo-900/40 px-3 py-2 rounded-lg cursor-pointer transition-all duration-150 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText size={13} className="text-zinc-500 group-hover:text-indigo-400 shrink-0" />
                          <span className="text-[11px] font-medium text-zinc-300 group-hover:text-indigo-300 truncate">
                            {doc.title}
                          </span>
                        </div>
                        <ChevronRight size={13} className="text-zinc-600 group-hover:text-indigo-400 shrink-0" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer Shortcuts */}
          <div className="p-3 border-t border-zinc-850 bg-zinc-950/60 text-[9px] text-zinc-500 flex justify-between select-none shrink-0 font-medium font-mono uppercase tracking-wider">
            <span>↑↓ to navigate</span>
            <span className="flex items-center gap-1">
              <CornerDownLeft size={8} /> select
            </span>
            <span>esc to close</span>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
export default CommandPalette;
