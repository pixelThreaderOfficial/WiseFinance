import React, { useEffect, useState } from 'react';
import { Sidebar } from '../components/Sidebar.js';
import { Editor } from '../components/Editor.js';
import { AssetManager } from '../components/AssetManager.js';
import { useDocumentStore, DocumentNode } from '../stores/documentStore.js';

export const Dashboard: React.FC = () => {
  const { fetchDocuments, fetchDocumentById, createDocument } = useDocumentStore();
  const [activeTab, setActiveTab] = useState<'pages' | 'assets'>('pages');

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleSelectDoc = async (node: DocumentNode) => {
    setActiveTab('pages');
    await fetchDocumentById(node.id);
  };

  const handleCreateRootPage = async () => {
    const title = prompt('Enter root page title:');
    if (!title) return;
    const newDoc = await createDocument({
      title,
      parentId: null,
      content: `# ${title}\n\nStart writing structured finance documentation...`,
      summary: `Documentation root page for ${title}.`,
      isPublished: 0,
      tags: [],
    });
    // Set as active
    await fetchDocumentById(newDoc.id);
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-zinc-950 text-zinc-100 font-sans antialiased">
      {/* Sidebar Explorer */}
      <Sidebar 
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onSelectDoc={handleSelectDoc}
        onCreateRootPage={handleCreateRootPage}
      />

      {/* Main Workspace Pane */}
      <div className="flex-1 flex overflow-hidden">
        {activeTab === 'pages' ? (
          <Editor />
        ) : (
          <AssetManager />
        )}
      </div>
    </div>
  );
};
export default Dashboard;
