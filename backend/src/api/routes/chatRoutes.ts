import { Router, Request, Response } from 'express';
import { db } from '../../db/index.js';
import { chatSessions, chatMessages, documents } from '../../db/schema.js';
import { eq, desc } from 'drizzle-orm';
import { RetrievalPipeline } from '../../search/retrieval/RetrievalPipeline.js';
import { ContextAssembler } from '../../search/retrieval/ContextAssembler.js';
import { OllamaClient } from '../../ai/ollama/OllamaClient.js';

const router = Router();
const pipeline = new RetrievalPipeline();

// 1. Get all chat sessions
router.get('/sessions', async (req: Request, res: Response) => {
  try {
    const sessions = await db
      .select()
      .from(chatSessions)
      .orderBy(desc(chatSessions.createdAt));
    res.json(sessions);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Create chat session
router.post('/sessions', async (req: Request, res: Response) => {
  try {
    const { title } = req.body;
    const result = await db.insert(chatSessions).values({
      title: title || 'New Financial Session',
    }).returning();
    res.status(201).json(result[0]);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 3. Delete session
router.delete('/sessions/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await db.delete(chatSessions).where(eq(chatSessions.id, Number(id)));
    res.json({ success: true, message: `Session ${id} deleted.` });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 4. Get messages in a session
router.get('/sessions/:id/messages', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const messages = await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.sessionId, Number(id)));
    res.json(messages);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 5. Get available Ollama models
router.get('/models', async (req: Request, res: Response) => {
  try {
    const models = await OllamaClient.listModels();
    res.json({ models, defaultModel: 'gemma4:e2b' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 6. Post message and stream Ollama RAG response
router.post('/sessions/:id/messages', async (req: Request, res: Response) => {
  const { id } = req.params;
  const sessionId = Number(id);
  const { content, activeDocumentId } = req.body;

  if (!content) {
    return res.status(400).json({ error: 'Message content is required.' });
  }

  try {
    // 1. Fetch active document context if provided
    let activeDoc = null;
    if (activeDocumentId) {
      const activeDocRes = await db
        .select()
        .from(documents)
        .where(eq(documents.id, Number(activeDocumentId)));
      if (activeDocRes[0]) {
        activeDoc = activeDocRes[0];
      }
    }

    // 2. Perform search retrieval query based on user question
    const retrieval = await pipeline.retrieve(content, 3);

    // 3. Assemble full context (active doc + search chunks)
    const { assembledText, references } = ContextAssembler.assemble(
      retrieval.chunks,
      activeDoc,
      2500
    );

    // 4. Store user's message in the database
    await db.insert(chatMessages).values({
      sessionId,
      role: 'user',
      content,
      createdAt: new Date().toISOString(),
    });

    // 5. Fetch previous messages to construct conversational thread
    const history = await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.sessionId, sessionId));
    
    const thread = history.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

    // 6. Set up event stream headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    let assistantReply = '';

    // 7. Stream completion from Ollama (or fallback)
    await OllamaClient.streamChat(
      thread,
      assembledText,
      (chunk) => {
        assistantReply += chunk;
        res.write(JSON.stringify({ type: 'chunk', content: chunk }) + '\n');
      },
      async () => {
        // Stream completed successfully! Save assistant reply in DB
        const savedRes = await db.insert(chatMessages).values({
          sessionId,
          role: 'assistant',
          content: assistantReply,
          referencesJson: JSON.stringify(references),
          createdAt: new Date().toISOString(),
        }).returning();

        // Write final packet with reference citation mappings and saved record details
        res.write(
          JSON.stringify({
            type: 'done',
            messageId: savedRes[0].id,
            references,
          }) + '\n'
        );
        res.end();
      },
      (err) => {
        res.write(JSON.stringify({ type: 'error', error: err.message }) + '\n');
        res.end();
      }
    );
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
