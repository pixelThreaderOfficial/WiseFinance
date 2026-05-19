import { Router, Request, Response } from 'express';
import { upload } from '../../storage/multer.js';
import { db } from '../../db/index.js';
import { uploadedAssets } from '../../db/schema.js';
import { eq } from 'drizzle-orm';
import path from 'path';
import fs from 'fs';

const router = Router();

// 1. Upload single file
router.post('/upload', (req: Request, res: Response) => {
  upload.single('file')(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    try {
      const { filename, originalname, mimetype, size, path: filePath } = req.file;

      // Map to an absolute/relative serving URL path
      // E.g. static path like '/uploads/images/filename.png'
      const relativePath = filePath.replace(path.resolve('storage'), '/uploads');

      const result = await db.insert(uploadedAssets).values({
        filename,
        originalName: originalname,
        mimeType: mimetype,
        size,
        path: relativePath,
      }).returning();

      res.status(201).json(result[0]);
    } catch (dbError: any) {
      res.status(500).json({ error: dbError.message });
    }
  });
});

// 2. Get list of assets
router.get('/', async (req: Request, res: Response) => {
  try {
    const assets = await db.select().from(uploadedAssets);
    res.json(assets);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Delete asset
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const assetId = Number(id);

    const assetResult = await db.select().from(uploadedAssets).where(eq(uploadedAssets.id, assetId));
    const asset = assetResult[0];

    if (!asset) {
      return res.status(404).json({ error: 'Asset not found.' });
    }

    // Try deleting physical file from disk
    const physicalPath = path.join(path.resolve('storage'), asset.path.replace('/uploads', ''));
    if (fs.existsSync(physicalPath)) {
      fs.unlinkSync(physicalPath);
    }

    // Delete DB record
    await db.delete(uploadedAssets).where(eq(uploadedAssets.id, assetId));

    res.json({ success: true, message: `Asset ${assetId} deleted.` });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
