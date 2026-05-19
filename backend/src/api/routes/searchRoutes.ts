import { Router, Request, Response } from 'express';
import { RetrievalPipeline } from '../../search/retrieval/RetrievalPipeline.js';

const router = Router();
const pipeline = new RetrievalPipeline();

// 1. Core search endpoint
router.get('/', async (req: Request, res: Response) => {
  try {
    const query = req.query.q as string;
    const limit = req.query.limit ? Number(req.query.limit) : 5;

    if (!query || query.trim().length === 0) {
      return res.json({ chunks: [], documents: [] });
    }

    const results = await pipeline.retrieve(query, limit);
    res.json(results);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
