# Technical Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend                              │
│    Next.js App Router + TypeScript + Tailwind + shadcn/ui   │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      Supabase Layer                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐    │
│  │   Auth   │  │ Postgres │  │ Storage  │  │  Edge    │    │
│  │          │  │  + RLS   │  │ (Media)  │  │Functions │    │
│  └──────────┘  └──────────┘  └──────────┘  └──────────┘    │
│                      │                                       │
│               ┌──────┴──────┐                               │
│               │  pgvector   │                               │
│               │ (Embeddings)│                               │
│               └─────────────┘                               │
└─────────────────────────────────────────────────────────────┘
```

## Frontend Architecture

### App Router Structure

```
src/app/
├── (auth)/
│   ├── login/page.tsx
│   ├── signup/page.tsx
│   └── layout.tsx
├── (dashboard)/
│   ├── page.tsx              # /app - Dashboard
│   ├── tree/[treeId]/
│   │   └── page.tsx          # Tree view
│   ├── person/[personId]/
│   │   └── page.tsx          # Person profile
│   ├── event/[eventId]/
│   │   └── page.tsx          # Event detail
│   ├── media/
│   │   └── page.tsx          # Media library
│   ├── interviews/
│   │   └── page.tsx          # Interview sources
│   └── search/
│       └── page.tsx          # Search & Q&A
├── api/
│   └── ...                   # API routes if needed
├── layout.tsx
└── page.tsx                  # Landing page
```

### Component Organization

```
src/components/
├── ui/                       # shadcn/ui primitives
│   ├── button.tsx
│   ├── card.tsx
│   ├── dialog.tsx
│   └── ...
├── tree/                     # Family tree components
│   ├── TreeView.tsx
│   ├── PersonNode.tsx
│   ├── RelationshipEdge.tsx
│   └── PedigreeChart.tsx
├── evidence/                 # Evidence system
│   ├── MediaUploader.tsx
│   ├── SourceCard.tsx
│   ├── CitationForm.tsx
│   └── EvidenceAttachment.tsx
├── person/                   # Person-related
│   ├── PersonCard.tsx
│   ├── PersonForm.tsx
│   └── PersonTimeline.tsx
├── search/                   # Search & RAG
│   ├── SearchBar.tsx
│   ├── SearchResults.tsx
│   └── AIAnswer.tsx
└── shared/                   # Shared components
    ├── PageHeader.tsx
    ├── LoadingState.tsx
    └── ErrorBoundary.tsx
```

## Backend Architecture

### Supabase Configuration

```
supabase/
├── config.toml              # Local config
├── migrations/
│   ├── 00001_initial_schema.sql
│   ├── 00002_enable_rls.sql
│   ├── 00003_create_policies.sql
│   └── 00004_enable_pgvector.sql
├── functions/
│   ├── embed-text/          # Generate embeddings
│   ├── search-chunks/       # Vector similarity search
│   └── ask-question/        # RAG pipeline
└── seed.sql                 # Test data (dev only)
```

### Row Level Security Strategy

Every table has RLS enabled with policies following this pattern:

```sql
-- Users can only see their own trees
CREATE POLICY "Users can view own trees"
ON trees FOR SELECT
USING (auth.uid() = owner_id);

-- Users can only see people in their trees
CREATE POLICY "Users can view people in own trees"
ON people FOR SELECT
USING (
  tree_id IN (
    SELECT id FROM trees WHERE owner_id = auth.uid()
  )
);
```

## AI/RAG Pipeline

### Embedding Flow

```
┌──────────────┐     ┌───────────────┐     ┌──────────────┐
│ Upload       │────▶│ Extract Text  │────▶│ Chunk Text   │
│ Transcript   │     │ (if needed)   │     │ (~500 tokens)│
└──────────────┘     └───────────────┘     └──────────────┘
                                                   │
                                                   ▼
┌──────────────┐     ┌───────────────┐     ┌──────────────┐
│ Store in     │◀────│ Generate      │◀────│ Send to      │
│ pgvector     │     │ Embedding     │     │ OpenAI API   │
└──────────────┘     └───────────────┘     └──────────────┘
```

### Query Flow

```
┌──────────────┐     ┌───────────────┐     ┌──────────────┐
│ User Query   │────▶│ Embed Query   │────▶│ Vector       │
│              │     │               │     │ Similarity   │
└──────────────┘     └───────────────┘     └──────────────┘
                                                   │
                                                   ▼
┌──────────────┐     ┌───────────────┐     ┌──────────────┐
│ Return       │◀────│ Generate      │◀────│ Retrieve     │
│ with Sources │     │ Answer (LLM)  │     │ Top-K Chunks │
└──────────────┘     └───────────────┘     └──────────────┘
```

### RAG Prompt Template

```
You are a family history assistant. Answer questions ONLY using
the provided context. Never invent or assume information.

Context (from user's family archive):
{retrieved_chunks}

Rules:
1. Only use information from the context above
2. If the answer is not in the context, say "This information
   does not exist in your archive yet."
3. Always cite which source the information came from
4. Never make up dates, names, or relationships

Question: {user_question}
```

## Data Flow Examples

### Creating a Person

```
User Input
    │
    ▼
PersonForm Component
    │
    ├── Validate input
    ├── Check tree access (RLS handles this)
    │
    ▼
Supabase Client
    │
    ├── INSERT into people table
    ├── RLS policy checks owner
    │
    ▼
Return new person
    │
    ▼
Update UI (optimistic or refetch)
```

### Asking a Question

```
User Question
    │
    ▼
Search Component
    │
    ▼
Edge Function: ask-question
    │
    ├── Embed question (OpenAI)
    ├── Search pgvector (scoped to tree_id)
    ├── Retrieve top-5 chunks
    ├── Build prompt with chunks
    ├── Call LLM for answer
    ├── Log chunk_ids used
    │
    ▼
Return {answer, sources, chunk_ids}
    │
    ▼
Display with citations
```

## Security Considerations

1. **Authentication**: Supabase Auth with email/password
2. **Authorization**: RLS on all tables, no exceptions
3. **API Keys**: Server-side only, never exposed to client
4. **File Uploads**: Validated types, size limits, scanned paths
5. **AI Safety**: Prompts explicitly forbid invention

## Performance Considerations

1. **Lazy Loading**: Tree nodes loaded on demand
2. **Pagination**: Lists paginated (people, media, events)
3. **Caching**: React Query for client-side cache
4. **Embeddings**: Batch processing for bulk uploads
5. **Indexes**: pgvector HNSW index for fast similarity search
