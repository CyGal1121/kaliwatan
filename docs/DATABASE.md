# Database Schema

## Overview

The database uses PostgreSQL via Supabase with Row Level Security (RLS) enabled on all tables. The schema is designed around the evidence-first principle, treating citations as first-class entities.

## Entity Relationship Diagram

```
┌─────────┐       ┌─────────┐       ┌─────────┐
│  users  │──────▶│  trees  │◀──────│ people  │
└─────────┘       └─────────┘       └─────────┘
     │                 │                 │
     │                 │                 │
     ▼                 ▼                 ▼
┌─────────┐       ┌─────────┐       ┌─────────┐
│profiles │       │ events  │◀─────▶│relation-│
└─────────┘       └─────────┘       │  ships  │
                       │            └─────────┘
                       ▼
                  ┌─────────┐
                  │ places  │
                  └─────────┘

Evidence Layer:
┌─────────────┐     ┌─────────┐     ┌──────────┐
│ media_items │────▶│ sources │────▶│ citations│
└─────────────┘     └─────────┘     └──────────┘
                         │
                         ▼
                  ┌──────────────────┐
                  │ transcript_chunks│
                  │  (with vectors)  │
                  └──────────────────┘
```

## Core Tables

### profiles

User profile information (extends Supabase auth.users).

```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### trees

Family trees owned by users.

```sql
CREATE TABLE trees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  is_public BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### people

Individual person records within a tree.

```sql
CREATE TABLE people (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tree_id UUID NOT NULL REFERENCES trees(id) ON DELETE CASCADE,

  -- Names
  given_names TEXT,
  surnames TEXT,
  birth_name TEXT,
  nickname TEXT,

  -- Dates (nullable, partial dates allowed)
  birth_date DATE,
  birth_date_approx BOOLEAN DEFAULT FALSE,
  death_date DATE,
  death_date_approx BOOLEAN DEFAULT FALSE,

  -- Status
  is_living BOOLEAN DEFAULT TRUE,
  gender TEXT CHECK (gender IN ('male', 'female', 'other', 'unknown')),

  -- Notes
  notes TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### relationships

Connections between people.

```sql
CREATE TABLE relationships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tree_id UUID NOT NULL REFERENCES trees(id) ON DELETE CASCADE,

  -- Relationship type
  type TEXT NOT NULL CHECK (type IN ('parent_child', 'spouse', 'partner')),

  -- For parent_child: person1 is parent, person2 is child
  -- For spouse/partner: order doesn't matter
  person1_id UUID NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  person2_id UUID NOT NULL REFERENCES people(id) ON DELETE CASCADE,

  -- Optional details
  start_date DATE,           -- Marriage date, etc.
  end_date DATE,             -- Divorce date, etc.
  notes TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),

  CONSTRAINT different_people CHECK (person1_id != person2_id)
);
```

### events

Life events linked to people.

```sql
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tree_id UUID NOT NULL REFERENCES trees(id) ON DELETE CASCADE,

  -- Event type
  type TEXT NOT NULL,        -- birth, death, marriage, migration, custom
  custom_type TEXT,          -- If type = 'custom'

  -- When
  date DATE,
  date_approx BOOLEAN DEFAULT FALSE,

  -- Where
  place_id UUID REFERENCES places(id),
  place_text TEXT,           -- Freeform if no place record

  -- Description
  title TEXT,
  description TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Junction table for event participants
CREATE TABLE event_people (
  event_id UUID REFERENCES events(id) ON DELETE CASCADE,
  person_id UUID REFERENCES people(id) ON DELETE CASCADE,
  role TEXT,                 -- e.g., 'principal', 'witness', 'officiant'
  PRIMARY KEY (event_id, person_id)
);
```

### places

Location records for reuse.

```sql
CREATE TABLE places (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tree_id UUID NOT NULL REFERENCES trees(id) ON DELETE CASCADE,

  name TEXT NOT NULL,
  full_name TEXT,            -- "Manila, Philippines"

  -- Coordinates (optional)
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),

  notes TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

## Evidence Tables

### media_items

Uploaded files (photos, documents, audio).

```sql
CREATE TABLE media_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tree_id UUID NOT NULL REFERENCES trees(id) ON DELETE CASCADE,
  uploaded_by UUID NOT NULL REFERENCES profiles(id),

  -- File info
  filename TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size INTEGER,

  -- Metadata
  title TEXT,
  description TEXT,
  date_taken DATE,

  -- Privacy
  visibility TEXT DEFAULT 'private'
    CHECK (visibility IN ('private', 'shared_link', 'family')),

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### sources

Interview records, document references.

```sql
CREATE TABLE sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tree_id UUID NOT NULL REFERENCES trees(id) ON DELETE CASCADE,

  -- Source type
  type TEXT NOT NULL CHECK (type IN ('interview', 'document', 'photo', 'other')),

  -- Details
  title TEXT NOT NULL,
  description TEXT,
  date DATE,                 -- When interview conducted, document dated

  -- For interviews
  interviewee TEXT,
  interviewer TEXT,

  -- Linked media
  media_id UUID REFERENCES media_items(id),

  -- Transcript (for interviews)
  transcript TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### citations

Specific references to sources.

```sql
CREATE TABLE citations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id UUID NOT NULL REFERENCES sources(id) ON DELETE CASCADE,

  -- The excerpt or reference
  excerpt TEXT,              -- Quoted text
  locator TEXT,              -- Page number, timestamp, etc.

  -- Confidence
  confidence_note TEXT,      -- e.g., "stated by interviewee", "uncertain"

  -- What this citation supports
  cited_table TEXT NOT NULL, -- 'people', 'events', 'relationships'
  cited_id UUID NOT NULL,
  cited_field TEXT,          -- Which field this supports (optional)

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for looking up citations by entity
CREATE INDEX idx_citations_cited ON citations(cited_table, cited_id);
```

### transcript_chunks

Chunked transcripts with embeddings for RAG.

```sql
-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE transcript_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id UUID NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  tree_id UUID NOT NULL REFERENCES trees(id) ON DELETE CASCADE,

  -- Chunk content
  content TEXT NOT NULL,
  chunk_index INTEGER NOT NULL,

  -- Position in original
  start_char INTEGER,
  end_char INTEGER,

  -- Embedding vector (1536 dimensions for OpenAI ada-002)
  embedding vector(1536),

  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Vector similarity index
CREATE INDEX idx_chunks_embedding ON transcript_chunks
  USING hnsw (embedding vector_cosine_ops);

-- Index for tree scoping
CREATE INDEX idx_chunks_tree ON transcript_chunks(tree_id);
```

## Row Level Security Policies

### Example Policies

```sql
-- Enable RLS on all tables
ALTER TABLE trees ENABLE ROW LEVEL SECURITY;
ALTER TABLE people ENABLE ROW LEVEL SECURITY;
ALTER TABLE relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE media_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE citations ENABLE ROW LEVEL SECURITY;
ALTER TABLE transcript_chunks ENABLE ROW LEVEL SECURITY;

-- Trees: owner access
CREATE POLICY "trees_owner_all" ON trees
  FOR ALL USING (auth.uid() = owner_id);

-- People: access via tree ownership
CREATE POLICY "people_via_tree" ON people
  FOR ALL USING (
    tree_id IN (SELECT id FROM trees WHERE owner_id = auth.uid())
  );

-- Similar policies for all other tables...
```

## Useful Queries

### Get person with citations

```sql
SELECT
  p.*,
  json_agg(
    json_build_object(
      'id', c.id,
      'excerpt', c.excerpt,
      'source_title', s.title
    )
  ) as citations
FROM people p
LEFT JOIN citations c ON c.cited_table = 'people' AND c.cited_id = p.id
LEFT JOIN sources s ON s.id = c.source_id
WHERE p.id = $1
GROUP BY p.id;
```

### Vector similarity search

```sql
SELECT
  tc.content,
  tc.source_id,
  s.title as source_title,
  1 - (tc.embedding <=> $1) as similarity
FROM transcript_chunks tc
JOIN sources s ON s.id = tc.source_id
WHERE tc.tree_id = $2
ORDER BY tc.embedding <=> $1
LIMIT 5;
```

## Migration Order

1. `00001_initial_schema.sql` - Core tables
2. `00002_evidence_tables.sql` - Evidence layer
3. `00003_enable_rls.sql` - RLS policies
4. `00004_enable_pgvector.sql` - Vector extension and indexes
5. `00005_functions.sql` - Database functions
