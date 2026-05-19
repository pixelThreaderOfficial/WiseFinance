import { Router, Request, Response } from 'express';
import { db } from '../../db/index.js';
import { documentTags } from '../../db/schema.js';
import { eq } from 'drizzle-orm';

const router = Router();

// Helper to make slugs
function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// 1. Get all tags
router.get('/', async (req: Request, res: Response) => {
  try {
    const tags = await db.select().from(documentTags);
    res.json(tags);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Create Tag
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Tag name is required.' });
    }

    const slug = slugify(name);
    // Avoid duplicates
    const existing = await db.select().from(documentTags).where(eq(documentTags.slug, slug));
    if (existing.length > 0) {
      return res.json(existing[0]);
    }

    const result = await db.insert(documentTags).values({
      name,
      slug,
    }).returning();

    res.status(201).json(result[0]);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Delete Tag
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await db.delete(documentTags).where(eq(documentTags.id, Number(id)));
    res.json({ success: true, message: `Tag ${id} deleted.` });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
