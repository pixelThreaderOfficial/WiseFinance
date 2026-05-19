import React, { useState } from 'react';
import { useDocumentStore, DocumentNode } from '../stores/documentStore.js';
import { 
  Folder, 
  FileText, 
  Plus, 
  Trash2, 
  ChevronDown, 
  ChevronRight, 
  Search, 
  Settings, 
  Database,
  Layers,
  BookOpen
} from 'lucide-react';

interface SidebarItemProps {
  node: DocumentNode;
  depth: number;
  activeId?: number;
  onSelect: (node: DocumentNode) => void;
  onAddSubpage: (parentId: number) => void;
  onDelete: (id: number) => void;
}

const SidebarItem: React.FC<SidebarItemProps> = ({ 
  node, 
  depth, 
  activeId, 
  onSelect, 
  onAddSubpage, 
  onDelete 
}) => {
  const [isOpen, setIsOpen] = useState(true);
  const hasChildren = node.children && node.children.length > 0;
  const isSelected = activeId === node.id;

  return (
    <div>
      <div 
        className={`group flex items-center justify-between py-1 px-2 rounded-md cursor-pointer transition-colors duration-150 ${
          isSelected 
            ? 'bg-indigo-600/25 text-indigo-300 border-l-2 border-indigo-500' 
            : 'hover:bg-zinc-800/60 text-zinc-300'
        }`}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
        onClick={() => onSelect(node)}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <button 
            className="p-0.5 rounded hover:bg-zinc-700/50 text-zinc-400 cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(!isOpen);
            }}
          >
            {hasChildren ? (
              isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />
            ) : (
              <span className="w-4 h-4 block" />
            )}
          </button>
          
          {hasChildren ? (
            <Folder size={14} className="text-amber-500 shrink-0" />
          ) : (
            <FileText size={14} className="text-zinc-400 shrink-0" />
          )}
          
          <span className="text-[13px] font-medium truncate">{node.title}</span>
          
          {node.isPublished === 0 && (
            <span className="text-[9px] bg-zinc-800 text-zinc-400 px-1 py-0.2 rounded border border-zinc-700 shrink-0">
              Draft
            </span>
          )}
        </div>

        {/* Floating Actions on Hover */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            title="Create Subpage"
            className="p-0.5 hover:bg-zinc-700 rounded text-zinc-400 hover:text-emerald-400 cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              onAddSubpage(node.id);
            }}
          >
            <Plus size={13} />
          </button>
          <button
            title="Delete Page"
            className="p-0.5 hover:bg-zinc-700 rounded text-zinc-400 hover:text-red-400 cursor-pointer"
            onClick={(e) => {
              e.stopPropagation();
              if (confirm(`Are you sure you want to delete "${node.title}" and all its subpages?`)) {
                onDelete(node.id);
              }
            }}
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {hasChildren && isOpen && (
        <div className="mt-0.5">
          {node.children!.map((child) => (
            <SidebarItem
              key={child.id}
              node={child}
              depth={depth + 1}
              activeId={activeId}
              onSelect={onSelect}
              onAddSubpage={onAddSubpage}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
};

interface SidebarProps {
  activeTab: 'pages' | 'assets';
  setActiveTab: (tab: 'pages' | 'assets') => void;
  onSelectDoc: (node: DocumentNode) => void;
  onCreateRootPage: () => void;
  className?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  activeTab, 
  setActiveTab, 
  onSelectDoc, 
  onCreateRootPage,
  className = "w-64"
}) => {
  const { documents, createDocument, deleteDocument, activeDocument } = useDocumentStore();
  const [filterQuery, setFilterQuery] = useState('');

  const handleAddSubpage = async (parentId: number) => {
    const title = prompt('Enter subpage title:');
    if (!title) return;
    await createDocument({
      title,
      parentId,
      content: `# ${title}\n\nStart writing structured documentation...`,
      summary: `Documentation page for ${title}.`,
      isPublished: 0,
      tags: [],
    });
  };

  const handleDeletePage = async (id: number) => {
    await deleteDocument(id);
  };

  const filterTree = (nodes: DocumentNode[]): DocumentNode[] => {
    return nodes
      .map((node) => {
        const matches = node.title.toLowerCase().includes(filterQuery.toLowerCase());
        const filteredChildren = node.children ? filterTree(node.children) : [];
        if (matches || filteredChildren.length > 0) {
          return {
            ...node,
            children: filteredChildren,
          } as DocumentNode;
        }
        return null;
      })
      .filter((node): node is DocumentNode => node !== null);
  };

  const displayTree = filterQuery ? filterTree(documents) : documents;

  return (
    <div className={`${className} bg-zinc-950 border-r border-zinc-800 flex flex-col h-screen select-none`}>
      {/* Brand Header */}
      <div className="p-4 border-b border-zinc-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <div className="bg-indigo-600 p-1.5 rounded-lg">
            <Layers size={16} className="text-white" />
          </div>
          <span className="font-bold text-sm tracking-wider uppercase text-indigo-400">
            WiseFinance CMS
          </span>
        </div>
        <a 
          href="http://localhost:5173" 
          target="_blank" 
          rel="noreferrer"
          title="Open Main Website"
          className="p-1 hover:bg-zinc-800 rounded text-zinc-400 hover:text-indigo-400 cursor-pointer"
        >
          <BookOpen size={16} />
        </a>
      </div>

      {/* Tabs */}
      <div className="px-2 pt-2 flex gap-1 shrink-0">
        <button
          className={`flex-1 py-1.5 text-xs font-semibold rounded-md flex items-center justify-center gap-1.5 cursor-pointer transition-colors duration-150 ${
            activeTab === 'pages' 
              ? 'bg-zinc-800 text-zinc-100' 
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
          onClick={() => setActiveTab('pages')}
        >
          <FileText size={13} />
          Pages
        </button>
        <button
          className={`flex-1 py-1.5 text-xs font-semibold rounded-md flex items-center justify-center gap-1.5 cursor-pointer transition-colors duration-150 ${
            activeTab === 'assets' 
              ? 'bg-zinc-800 text-zinc-100' 
              : 'text-zinc-400 hover:text-zinc-200'
          }`}
          onClick={() => setActiveTab('assets')}
        >
          <Database size={13} />
          Media
        </button>
      </div>

      {/* Navigation Filter Search */}
      {activeTab === 'pages' && (
        <div className="p-2 shrink-0">
          <div className="relative">
            <Search className="absolute left-2.5 top-2 text-zinc-500" size={14} />
            <input
              type="text"
              placeholder="Search wiki tree..."
              className="w-full bg-zinc-900 border border-zinc-800 text-xs rounded-md pl-8 pr-2 py-1.5 text-zinc-300 placeholder-zinc-500 focus:outline-none focus:border-zinc-700"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
            />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto px-2 py-2">
        {activeTab === 'pages' ? (
          <div className="space-y-1">
            <div className="flex items-center justify-between px-2 py-1 shrink-0">
              <span className="text-[10px] uppercase font-bold tracking-widest text-zinc-500">
                Hierarchy Tree
              </span>
              <button
                title="Create Root Page"
                className="p-0.5 hover:bg-zinc-800 rounded text-zinc-400 hover:text-indigo-400 cursor-pointer"
                onClick={onCreateRootPage}
              >
                <Plus size={13} />
              </button>
            </div>
            
            {displayTree.length === 0 ? (
              <div className="text-[11px] text-zinc-600 text-center py-4 italic">
                No pages found.
              </div>
            ) : (
              displayTree.map((node) => (
                <SidebarItem
                  key={node.id}
                  node={node}
                  depth={0}
                  activeId={activeDocument?.id}
                  onSelect={onSelectDoc}
                  onAddSubpage={handleAddSubpage}
                  onDelete={handleDeletePage}
                />
              ))
            )}
          </div>
        ) : (
          <div className="text-[11px] text-zinc-500 p-2 italic text-center">
            Switch to the Media tab to browse files.
          </div>
        )}
      </div>

      {/* Footer Settings */}
      <div className="p-3 border-t border-zinc-800 bg-zinc-950/60 text-xs flex items-center justify-between text-zinc-500 shrink-0">
        <span className="truncate">WISEFINANCE CMS v0.1</span>
        <Settings size={14} className="hover:text-zinc-300 cursor-pointer" />
      </div>
    </div>
  );
};
