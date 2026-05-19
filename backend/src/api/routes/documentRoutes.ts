import { Router, Request, Response } from 'express';
import { db } from '../../db/index.js';
import { documents, documentTagRelations, documentTags, documentChunks } from '../../db/schema.js';
import { eq, and } from 'drizzle-orm';
import { ChunkGenerator } from '../../search/chunking/ChunkGenerator.js';

const router = Router();

// Helper to make slugs
function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Helper to calculate a clean nested hierarchy structure of pages.
 */
function buildTree(items: any[], parentId: number | null = null): any[] {
  return items
    .filter((item) => item.parentId === parentId)
    .map((item) => ({
      ...item,
      children: buildTree(items, item.id),
    }));
}

// 1. Get nested documents tree
router.get('/', async (req: Request, res: Response) => {
  try {
    const allDocs = await db.select().from(documents);
    const tree = buildTree(allDocs, null);
    res.json(tree);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Get flat list of documents (for indexing)
router.get('/flat', async (req: Request, res: Response) => {
  try {
    const allDocs = await db.select().from(documents);
    res.json(allDocs);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Get single document by ID or slug with its tags
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    let doc;
    
    if (isNaN(Number(id))) {
      // Slug match
      const docResult = await db.select().from(documents).where(eq(documents.slug, id));
      doc = docResult[0];
    } else {
      // ID match
      const docResult = await db.select().from(documents).where(eq(documents.id, Number(id)));
      doc = docResult[0];
    }

    if (!doc) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Fetch associated tags
    const relations = await db.select().from(documentTagRelations).where(eq(documentTagRelations.documentId, doc.id));
    const tagList = [];
    for (const rel of relations) {
      const tagResult = await db.select().from(documentTags).where(eq(documentTags.id, rel.tagId));
      if (tagResult[0]) {
        tagList.push(tagResult[0]);
      }
    }

    res.json({
      ...doc,
      tags: tagList,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 4. Create document
router.post('/', async (req: Request, res: Response) => {
  try {
    const { title, content, summary, parentId, isPublished, coverImage, tags, metadataJson } = req.body;
    const slug = slugify(title);

    const result = await db.insert(documents).values({
      title,
      slug,
      content: content || '',
      summary: summary || '',
      parentId: parentId ? Number(parentId) : null,
      isPublished: isPublished ? 1 : 0,
      coverImage: coverImage || null,
      metadataJson: metadataJson || null,
    }).returning();

    const newDoc = result[0];

    // Associate Tags (assuming tags is an array of strings like ["saas", "risk"])
    if (tags && Array.isArray(tags)) {
      for (const tagName of tags) {
        // Find or create tag
        const tagSlug = slugify(tagName);
        let tagRes = await db.select().from(documentTags).where(eq(documentTags.slug, tagSlug));
        let tag = tagRes[0];

        if (!tag) {
          const insertRes = await db.insert(documentTags).values({
            name: tagName,
            slug: tagSlug,
          }).returning();
          tag = insertRes[0];
        }

        await db.insert(documentTagRelations).values({
          documentId: newDoc.id,
          tagId: tag.id,
        });
      }
    }

    // Sync retrieval chunks
    const chunks = ChunkGenerator.generateChunks(content || '', newDoc.id);
    if (chunks.length > 0) {
      await db.insert(documentChunks).values(chunks);
    }

    res.status(201).json(newDoc);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 5. Update document and sync chunks
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const docId = Number(id);
    const { title, content, summary, parentId, isPublished, coverImage, tags, metadataJson } = req.body;

    const existing = await db.select().from(documents).where(eq(documents.id, docId));
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Document not found' });
    }

    const updatedSlug = title ? slugify(title) : existing[0].slug;

    await db.update(documents).set({
      title: title ?? existing[0].title,
      slug: updatedSlug,
      content: content ?? existing[0].content,
      summary: summary ?? existing[0].summary,
      parentId: parentId !== undefined ? (parentId ? Number(parentId) : null) : existing[0].parentId,
      isPublished: isPublished !== undefined ? (isPublished ? 1 : 0) : existing[0].isPublished,
      coverImage: coverImage ?? existing[0].coverImage,
      metadataJson: metadataJson ?? existing[0].metadataJson,
      updatedAt: new Date().toISOString(),
    }).where(eq(documents.id, docId));

    // Update tags if provided
    if (tags && Array.isArray(tags)) {
      // Clear old tag relations
      await db.delete(documentTagRelations).where(eq(documentTagRelations.documentId, docId));

      for (const tagName of tags) {
        const tagSlug = slugify(tagName);
        let tagRes = await db.select().from(documentTags).where(eq(documentTags.slug, tagSlug));
        let tag = tagRes[0];

        if (!tag) {
          const insertRes = await db.insert(documentTags).values({
            name: tagName,
            slug: tagSlug,
          }).returning();
          tag = insertRes[0];
        }

        await db.insert(documentTagRelations).values({
          documentId: docId,
          tagId: tag.id,
        });
      }
    }

    // Refresh retrieval chunks if content changed
    if (content !== undefined) {
      await db.delete(documentChunks).where(eq(documentChunks.documentId, docId));
      const chunks = ChunkGenerator.generateChunks(content, docId);
      if (chunks.length > 0) {
        await db.insert(documentChunks).values(chunks);
      }
    }

    const updatedDoc = await db.select().from(documents).where(eq(documents.id, docId));
    res.json(updatedDoc[0]);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 6. Delete document
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const docId = Number(id);

    const existing = await db.select().from(documents).where(eq(documents.id, docId));
    if (existing.length === 0) {
      return res.status(404).json({ error: 'Document not found' });
    }

    // Cascade deletes handle removing chunks and relations, delete parent record
    await db.delete(documents).where(eq(documents.id, docId));
    res.json({ success: true, message: `Document ${docId} deleted successfully.` });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
