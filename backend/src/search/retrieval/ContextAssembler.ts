import { ScoredChunk } from '../ranking/RankingEngine.js';

export interface PromptContext {
  assembledText: string;
  references: {
    id: number;
    documentId: number;
    title: string;
    slug: string;
    chunkIndex: number;
    preview: string;
  }[];
}

export class ContextAssembler {
  /**
   * Assembles the context payload for LLM consumption.
   * Compiles the active document content (if present) and the retrieved reference chunks.
   */
  public static assemble(
    retrievedChunks: ScoredChunk[],
    activeDocument?: { id: number; title: string; content: string; slug: string } | null,
    maxTokens = 2000
  ): PromptContext {
    let assembledText = '';
    const references: PromptContext['references'] = [];
    let estimatedTokens = 0;

    // 1. Inject Active Page Context first if available
    if (activeDocument) {
      assembledText += `=== ACTIVE DOCUMENT: ${activeDocument.title} ===\n`;
      assembledText += `Slug: ${activeDocument.slug}\n`;
      assembledText += `Content:\n${activeDocument.content}\n\n`;
      estimatedTokens += Math.ceil(activeDocument.content.length / 4) + 20;

      references.push({
        id: -1, // Special ID for active doc
        documentId: activeDocument.id,
        title: activeDocument.title,
        slug: activeDocument.slug,
        chunkIndex: -1,
        preview: activeDocument.content.substring(0, 150) + '...',
      });
    }

    // 2. Inject related retrieved RAG chunks
    assembledText += `=== RELATED RETRIEVED REFERENCE CHUNKS ===\n`;
    
    for (const chunk of retrievedChunks) {
      // Don't duplicate active doc contents in related chunks to save tokens
      if (activeDocument && chunk.documentId === activeDocument.id) {
        continue;
      }

      const chunkText = `[Doc: ${chunk.documentTitle}] (Chunk ${chunk.chunkIndex}):\n${chunk.chunkContent}\n\n`;
      const chunkTokens = Math.ceil(chunkText.length / 4);

      if (estimatedTokens + chunkTokens > maxTokens) {
        break; // Stop inserting to stay under the context token limit
      }

      assembledText += chunkText;
      estimatedTokens += chunkTokens;

      references.push({
        id: chunk.id,
        documentId: chunk.documentId,
        title: chunk.documentTitle,
        slug: chunk.documentSlug,
        chunkIndex: chunk.chunkIndex,
        preview: chunk.chunkContent.substring(0, 150) + '...',
      });
    }

    return {
      assembledText: assembledText.trim(),
      references,
    };
  }
}
