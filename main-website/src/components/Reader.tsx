import React, { useMemo } from 'react';
import { StreamdownRenderer } from './StreamdownRenderer.js';
import { DocumentWithTags } from '../../../cms-panel/src/stores/documentStore.js';
import { 
  BookOpen, 
  ChevronRight, 
  Tag as TagIcon, 
  Layers,
  Award
} from 'lucide-react';

interface ReaderProps {
  document: DocumentWithTags | null;
  loading: boolean;
  onSelectDoc: (id: number) => void;
  flatDocs: any[];
}

export const Reader: React.FC<ReaderProps> = ({ 
  document, 
  loading, 
  onSelectDoc, 
  flatDocs 
}) => {
  // 1. Calculate Breadcrumbs path
  const breadcrumbs = useMemo(() => {
    if (!document) return [];
    
    const crumbs = [];
    let currentParentId = document.parentId;

    while (currentParentId) {
      const parent = flatDocs.find((d) => d.id === currentParentId);
      if (parent) {
        crumbs.unshift(parent);
        currentParentId = parent.parentId;
      } else {
        break;
      }
    }
    return crumbs;
  }, [document, flatDocs]);

  // 2. Extract Table of Contents (TOC) headings
  const tocItems = useMemo(() => {
    if (!document || !document.content) return [];
    
    const regex = /^(#{1,3})\s+(.*?)$/gm;
    const items = [];
    let match;

    while ((match = regex.exec(document.content)) !== null) {
      const level = match[1].length;
      const text = match[2].trim();
      const id = text.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      items.push({ level, text, id });
    }
    return items;
  }, [document]);

  // 3. Find related subpages
  const subpages = useMemo(() => {
    if (!document) return [];
    return flatDocs.filter((d) => d.parentId === document.id);
  }, [document, flatDocs]);

  if (loading) {
    return (
      <div className="flex-1 bg-zinc-900/40 flex items-center justify-center text-zinc-500 select-none">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
          <span className="text-xs font-semibold text-zinc-400">Loading Finance Ledger...</span>
        </div>
      </div>
    );
  }

  if (!document) {
    return (
      <div className="flex-1 bg-zinc-900/40 flex flex-col items-center justify-center text-zinc-500 p-8 select-none">
        <BookOpen size={48} className="text-zinc-800 mb-4" />
        <span className="font-semibold text-sm">No Document Loaded</span>
        <p className="text-xs text-zinc-600 mt-2 max-w-xs text-center">
          Select an article from the explorer hierarchy tree or search using **Cmd+K** to launch the index search.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 bg-zinc-900/40 flex overflow-hidden">
      {/* Scrollable Document Canvas */}
      <div className="flex-1 overflow-y-auto px-8 py-6 select-text selection:bg-indigo-600/40">
        <div className="max-w-2xl mx-auto space-y-6">
          {/* Breadcrumbs Navigation */}
          <div className="flex items-center gap-1.5 text-xs text-zinc-500 select-none font-medium">
            <span className="hover:text-zinc-300 cursor-pointer">Wiki</span>
            <ChevronRight size={12} />
            {breadcrumbs.map((crumb) => (
              <React.Fragment key={crumb.id}>
                <span 
                  onClick={() => onSelectDoc(crumb.id)}
                  className="hover:text-zinc-300 cursor-pointer max-w-[120px] truncate"
                >
                  {crumb.title}
                </span>
                <ChevronRight size={12} />
              </React.Fragment>
            ))}
            <span className="text-indigo-400 font-semibold truncate max-w-[150px]">
              {document.title}
            </span>
          </div>

          {/* Master Heading */}
          <div className="space-y-3">
            <h1 className="text-3.5xl font-extrabold text-zinc-100 tracking-tight leading-tight">
              {document.title}
            </h1>
            
            {/* Tags Ribbon */}
            {document.tags && document.tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1 select-none">
                <TagIcon size={12} className="text-zinc-500" />
                {document.tags.map((tag) => (
                  <span 
                    key={tag.id}
                    className="bg-indigo-950/40 border border-indigo-900/40 text-indigo-300 text-[10px] px-2 py-0.5 rounded-full font-mono font-medium"
                  >
                    {tag.name}
                  </span>
                ))}
              </div>
            )}
          </div>

          <hr className="border-zinc-800" />

          {/* Structured Document Content */}
          <div className="min-h-[300px]">
            <StreamdownRenderer content={document.content} />
          </div>

          {/* Subpages Section */}
          {subpages.length > 0 && (
            <div className="mt-12 pt-6 border-t border-zinc-800 space-y-3 select-none">
              <h3 className="text-xs uppercase font-bold tracking-widest text-zinc-500 flex items-center gap-1.5">
                <Layers size={13} className="text-zinc-500" />
                Nested Subpages
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {subpages.map((sub) => (
                  <div
                    key={sub.id}
                    onClick={() => onSelectDoc(sub.id)}
                    className="p-3 bg-zinc-950/40 hover:bg-zinc-900 border border-zinc-850 hover:border-zinc-800 rounded-lg cursor-pointer transition-all duration-150 flex items-center justify-between group"
                  >
                    <div className="min-w-0">
                      <h4 className="text-xs font-semibold text-zinc-300 group-hover:text-indigo-400 truncate">
                        {sub.title}
                      </h4>
                      <p className="text-[10px] text-zinc-500 truncate mt-1">
                        {sub.summary || 'Click to read nesting documentation.'}
                      </p>
                    </div>
                    <ChevronRight size={14} className="text-zinc-600 group-hover:text-indigo-400 shrink-0" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Mini Table of Contents (TOC) Sidebar */}
      {tocItems.length > 0 && (
        <div className="w-56 border-l border-zinc-800 bg-zinc-950/20 py-8 px-4 hidden lg:flex flex-col select-none shrink-0 overflow-y-auto">
          <div className="space-y-4">
            <h4 className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 flex items-center gap-1.5">
              <Award size={13} className="text-indigo-400" />
              On this page
            </h4>
            <ul className="space-y-2">
              {tocItems.map((item) => (
                <li 
                  key={item.id}
                  style={{ paddingLeft: `${(item.level - 1) * 8}px` }}
                >
                  <a 
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      const element = window.document.getElementById(item.id);
                      if (element) {
                        element.scrollIntoView({ behavior: 'smooth' });
                      }
                    }}
                    className="text-[11px] font-medium text-zinc-400 hover:text-indigo-400 transition-colors duration-150 block truncate leading-normal"
                    title={item.text}
                  >
                    {item.text}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};
