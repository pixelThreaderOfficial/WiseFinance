export interface DocumentChunkInput {
  documentId: number;
  chunkIndex: number;
  chunkContent: string;
  tokenCount: number;
}

export class ChunkGenerator {
  /**
   * Splits a document's content into structured chunks.
   * Optimizes for paragraph splits and falls back to size-based window splits.
   */
  public static generateChunks(
    content: string,
    documentId: number,
    targetChunkLength = 600
  ): DocumentChunkInput[] {
    const paragraphs = content.split(/\n\s*\n/).filter((p) => p.trim().length > 10);
    const chunks: DocumentChunkInput[] = [];

    let currentChunk = '';
    let chunkIndex = 0;

    for (const para of paragraphs) {
      if ((currentChunk + '\n\n' + para).length > targetChunkLength && currentChunk.length > 0) {
        chunks.push({
          documentId,
          chunkIndex,
          chunkContent: currentChunk.trim(),
          tokenCount: Math.ceil(currentChunk.length / 4), // Simple token estimate: ~4 chars per token
        });
        chunkIndex++;
        currentChunk = para;
      } else {
        currentChunk = currentChunk ? currentChunk + '\n\n' + para : para;
      }
    }

    if (currentChunk.trim().length > 0) {
      chunks.push({
        documentId,
        chunkIndex,
        chunkContent: currentChunk.trim(),
        tokenCount: Math.ceil(currentChunk.length / 4),
      });
    }

    return chunks;
  }
}
