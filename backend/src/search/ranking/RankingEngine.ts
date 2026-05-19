import { ChunkWithMetadata } from '../providers/SearchProvider.js';

export interface ScoredChunk extends ChunkWithMetadata {
  score: number;
  matchReasons: string[];
}

export class RankingEngine {
  /**
   * Scores and ranks document chunks against a user keyword query.
   * Features title boosting, tag boosting, and content term frequency scoring.
   */
  public static rank(chunks: ChunkWithMetadata[], query: string): ScoredChunk[] {
    const terms = query
      .toLowerCase()
      .split(/[\s,.-]+/)
      .filter((t) => t.length > 1);

    if (terms.length === 0) {
      return chunks.map((c) => ({ ...c, score: 0, matchReasons: [] }));
    }

    const scored: ScoredChunk[] = [];

    for (const chunk of chunks) {
      let score = 0;
      const matchReasons: string[] = [];

      const docTitleLower = chunk.documentTitle.toLowerCase();
      const contentLower = chunk.chunkContent.toLowerCase();
      const tagsLower = chunk.tags.map((t) => t.toLowerCase());

      for (const term of terms) {
        let termMatches = 0;

        // 1. Title Boosting: High value if search term is in document title
        if (docTitleLower.includes(term)) {
          score += 15;
          termMatches++;
          if (!matchReasons.includes(`Title match: "${term}"`)) {
            matchReasons.push(`Title match: "${term}"`);
          }
        }

        // 2. Tag Boosting: Moderate value if term matches assigned tag
        for (const tag of tagsLower) {
          if (tag.includes(term)) {
            score += 8;
            termMatches++;
            if (!matchReasons.includes(`Tag match: "${tag}"`)) {
              matchReasons.push(`Tag match: "${tag}"`);
            }
          }
        }

        // 3. Content matching: Term frequency inside the chunk content
        const occurrences = contentLower.split(term).length - 1;
        if (occurrences > 0) {
          score += occurrences * 2;
          termMatches++;
          if (!matchReasons.includes(`Content occurrences (${occurrences}): "${term}"`)) {
            matchReasons.push(`Content occurrences (${occurrences}): "${term}"`);
          }
        }
      }

      if (score > 0) {
        scored.push({
          ...chunk,
          score,
          matchReasons,
        });
      }
    }

    // Sort by score in descending order
    return scored.sort((a, b) => b.score - a.score);
  }
}
