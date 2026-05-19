import { SearchProvider, LocalSQLiteSearchProvider } from '../providers/SearchProvider.js';
import { RankingEngine, ScoredChunk } from '../ranking/RankingEngine.js';

export interface SearchResult {
  chunks: ScoredChunk[];
  documents: {
    id: number;
    title: string;
    slug: string;
    score: number;
    tags: string[];
  }[];
}

export class RetrievalPipeline {
  private provider: SearchProvider;

  constructor(provider?: SearchProvider) {
    this.provider = provider || new LocalSQLiteSearchProvider();
  }

  /**
   * Performs a comprehensive retrieval across the knowledge base.
   * Scores chunks and aggregates document relevance.
   */
  public async retrieve(query: string, limit = 5): Promise<SearchResult> {
    if (!query || query.trim().length === 0) {
      return { chunks: [], documents: [] };
    }

    // 1. Get all text chunks
    const allChunks = await this.provider.getAllChunks();

    // 2. Score chunks using Ranking Engine
    const rankedChunks = RankingEngine.rank(allChunks, query);

    // 3. Aggregate unique documents from matches
    const docScores = new Map<number, { title: string; slug: string; score: number; tags: string[] }>();
    for (const chunk of rankedChunks) {
      const current = docScores.get(chunk.documentId) || {
        title: chunk.documentTitle,
        slug: chunk.documentSlug,
        score: 0,
        tags: chunk.tags,
      };
      // Aggregate chunk scores into the parent document score
      current.score += chunk.score;
      docScores.set(chunk.documentId, current);
    }

    const aggregatedDocs = Array.from(docScores.entries()).map(([id, details]) => ({
      id,
      ...details,
    })).sort((a, b) => b.score - a.score);

    return {
      chunks: rankedChunks.slice(0, limit),
      documents: aggregatedDocs,
    };
  }
}
