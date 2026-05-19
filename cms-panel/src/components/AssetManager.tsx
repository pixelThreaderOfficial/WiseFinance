import React, { useRef, useEffect } from 'react';
import { useUploadStore } from '../stores/uploadStore.js';
import { 
  UploadCloud, 
  File, 
  Copy, 
  Trash2, 
  Check, 
  Paperclip
} from 'lucide-react';

export const AssetManager: React.FC = () => {
  const { assets, fetchAssets, uploadFile, deleteAsset, loading, error } = useUploadStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [copiedId, setCopiedId] = React.useState<number | null>(null);

  useEffect(() => {
    fetchAssets();
  }, []);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      try {
        await uploadFile(e.target.files[0]);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleCopyLink = (id: number, relativePath: string) => {
    const fullUrl = `http://localhost:5000${relativePath}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const formatSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <div className="flex-1 bg-zinc-900 overflow-y-auto p-8 select-none">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h2 className="text-xl font-bold text-zinc-100 flex items-center gap-2">
            <Paperclip size={18} className="text-indigo-400" />
            Media & Downloadable Assets
          </h2>
          <p className="text-xs text-zinc-500 mt-1">
            Upload images, CSV sheets, PDF reference files, and copy their static URLs to reference inside markdown documents.
          </p>
        </div>

        {/* Upload Box Dropzone */}
        <div 
          className="border-2 border-dashed border-zinc-800 hover:border-indigo-500/50 bg-zinc-950/40 rounded-lg p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-colors duration-150 group"
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            onChange={handleFileChange}
          />
          <UploadCloud size={32} className="text-zinc-600 group-hover:text-indigo-400 mb-3 transition-colors" />
          <span className="text-xs font-semibold text-zinc-300">
            {loading ? 'Uploading transaction assets...' : 'Click to upload files'}
          </span>
          <span className="text-[10px] text-zinc-500 mt-1 block">
            Supports PDFs, CSV spreadsheets, sheets and images (up to 10MB)
          </span>
        </div>

        {error && (
          <div className="bg-red-950/40 border border-red-800 text-red-400 text-xs p-3 rounded-md">
            {error}
          </div>
        )}

        {/* Asset Catalog Listing */}
        <div className="space-y-3">
          <div className="text-[10px] uppercase font-bold tracking-widest text-zinc-500">
            Uploaded Catalog ({assets.length} items)
          </div>

          {assets.length === 0 ? (
            <div className="bg-zinc-950/40 border border-zinc-850 p-8 rounded-lg text-center text-xs text-zinc-600 italic">
              No assets uploaded yet. Upload tables or screenshots to display them here.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {assets.map((asset) => {
                const isImage = asset.mimeType.startsWith('image/');
                const isCopied = copiedId === asset.id;
                const fileUrl = `http://localhost:5000${asset.path}`;

                return (
                  <div 
                    key={asset.id} 
                    className="bg-zinc-950/60 border border-zinc-850/80 hover:border-zinc-800 rounded-lg p-3 flex gap-3 transition-all duration-150"
                  >
                    {/* Media thumbnail preview */}
                    <div className="w-16 h-16 rounded bg-zinc-900 border border-zinc-800 shrink-0 overflow-hidden flex items-center justify-center">
                      {isImage ? (
                        <img 
                          src={fileUrl} 
                          alt={asset.originalName} 
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <File size={20} className="text-zinc-500" />
                      )}
                    </div>

                    {/* Metadata details */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                      <div className="min-w-0">
                        <h4 className="text-[12px] font-semibold text-zinc-200 truncate" title={asset.originalName}>
                          {asset.originalName}
                        </h4>
                        <span className="text-[10px] text-zinc-500 font-mono block uppercase">
                          {asset.mimeType.split('/')[1]} • {formatSize(asset.size)}
                        </span>
                      </div>

                      {/* Operations */}
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <button
                          onClick={() => handleCopyLink(asset.id, asset.path)}
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 border transition-all cursor-pointer ${
                            isCopied 
                              ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-400' 
                              : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                          }`}
                        >
                          {isCopied ? <Check size={10} /> : <Copy size={10} />}
                          {isCopied ? 'Copied' : 'Copy URL'}
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Remove asset file "${asset.originalName}"?`)) {
                              deleteAsset(asset.id);
                            }
                          }}
                          className="p-1 hover:bg-zinc-800 rounded text-zinc-500 hover:text-red-400 cursor-pointer transition-colors"
                          title="Delete File"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
