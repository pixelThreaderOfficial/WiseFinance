import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

// 1. Documents Table (with infinite nesting parentId self-reference)
export const documents = sqliteTable('documents', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  slug: text('slug').notNull().unique(),
  content: text('content').notNull(),
  summary: text('summary').notNull(),
  parentId: integer('parent_id'), // Self-reference for hierarchical structure
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
  updatedAt: text('updated_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
  isPublished: integer('is_published').default(0).notNull(), // 0 = draft, 1 = published
  coverImage: text('cover_image'),
  metadataJson: text('metadata_json'), // Custom metadata fields (e.g. SEO, keywords, page options)
});

// 2. Tags Table
export const documentTags = sqliteTable('document_tags', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
});

// 3. Document-Tag Relations Table
export const documentTagRelations = sqliteTable('document_tag_relations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  documentId: integer('document_id')
    .notNull()
    .references(() => documents.id, { onDelete: 'cascade' }),
  tagId: integer('tag_id')
    .notNull()
    .references(() => documentTags.id, { onDelete: 'cascade' }),
});

// 4. Document Chunks Table (for keyword ranking & Ollama RAG pipeline)
export const documentChunks = sqliteTable('document_chunks', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  documentId: integer('document_id')
    .notNull()
    .references(() => documents.id, { onDelete: 'cascade' }),
  chunkIndex: integer('chunk_index').notNull(),
  chunkContent: text('chunk_content').notNull(),
  tokenCount: integer('token_count').notNull(),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// 5. Uploaded Assets Table (for Multer files)
export const uploadedAssets = sqliteTable('uploaded_assets', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  filename: text('filename').notNull(),
  originalName: text('original_name').notNull(),
  mimeType: text('mime_type').notNull(),
  size: integer('size').notNull(),
  path: text('path').notNull(),
  uploadedAt: text('uploaded_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// 6. Chat Sessions Table
export const chatSessions = sqliteTable('chat_sessions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  title: text('title').notNull(),
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
});

// 7. Chat Messages Table (storing assistant role, content, and chunk references)
export const chatMessages = sqliteTable('chat_messages', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  sessionId: integer('session_id')
    .notNull()
    .references(() => chatSessions.id, { onDelete: 'cascade' }),
  role: text('role').notNull(), // 'user' | 'assistant'
  content: text('content').notNull(),
  referencesJson: text('references_json'), // Array of referenced chunks/pages details
  createdAt: text('created_at').default(sql`CURRENT_TIMESTAMP`).notNull(),
});
