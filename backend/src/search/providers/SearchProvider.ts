import { db } from '../../db/index.js';
import { documents, documentChunks, documentTags, documentTagRelations } from '../../db/schema.js';
import { eq } from 'drizzle-orm';

export interface ChunkWithMetadata {
  id: number;
  documentId: number;
  chunkIndex: number;
  chunkContent: string;
  tokenCount: number;
  documentTitle: string;
  documentSlug: string;
  tags: string[];
}

export interface SearchProvider {
  getAllChunks(): Promise<ChunkWithMetadata[]>;
  getDocuments(): Promise<any[]>;
  getDocumentById(id: number): Promise<any>;
}

export class LocalSQLiteSearchProvider implements SearchProvider {
  /**
   * Fetches all chunks in the system joined with parent document details and tags for rich index scoring.
   */
  public async getAllChunks(): Promise<ChunkWithMetadata[]> {
    // 1. Fetch chunks
    const chunks = await db.select().from(documentChunks);
    
    // 2. Fetch documents
    const docs = await db.select().from(documents);
    const docMap = new Map(docs.map((d) => [d.id, d]));

    // 3. Fetch tags associated with each document
    const relations = await db.select().from(documentTagRelations);
    const tags = await db.select().from(documentTags);
    const tagMap = new Map(tags.map((t) => [t.id, t.name]));

    const docTagsMap = new Map<number, string[]>();
    for (const rel of relations) {
      const tagName = tagMap.get(rel.tagId);
      if (tagName) {
        const current = docTagsMap.get(rel.documentId) || [];
        current.push(tagName);
        docTagsMap.set(rel.documentId, current);
      }
    }

    // 4. Map chunks with full metadata
    return chunks.map((chunk) => {
      const doc = docMap.get(chunk.documentId);
      return {
        id: chunk.id,
        documentId: chunk.documentId,
        chunkIndex: chunk.chunkIndex,
        chunkContent: chunk.chunkContent,
        tokenCount: chunk.tokenCount,
        documentTitle: doc?.title || '',
        documentSlug: doc?.slug || '',
        tags: docTagsMap.get(chunk.documentId) || [],
      };
    });
  }

  public async getDocuments(): Promise<any[]> {
    return db.select().from(documents);
  }

  public async getDocumentById(id: number): Promise<any> {
    const doc = await db.select().from(documents).where(eq(documents.id, id));
    return doc[0] || null;
  }
}
