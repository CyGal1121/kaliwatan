# CLAUDE.md - AI Development Guidelines for Kaliwatan

## Project Overview

**Kaliwatan** is an evidence-first genealogy application focused on preserving family history through interviews, documents, photos, and facts. The name comes from Visayan (Cebuano), meaning "ancestors."

## Core Principles (MUST FOLLOW)

1. **Manual First** – All people, relationships, events, and facts are created by users only
2. **Evidence-Based** – Every fact can be backed by a source (interview, document, photo)
3. **Transparency** – Users can always see where information came from
4. **Privacy-Aware** – Living people and sensitive media are private by default
5. **AI as Librarian, Not Author** – AI only answers questions using retrieved content

## Hard Constraints (NEVER VIOLATE)

- NO DNA matching or analysis
- NO automated ancestor discovery
- NO record hints or third-party historical databases
- NO AI-generated biographies or inferred facts
- NO face recognition or speculative matching
- AI must NEVER invent ancestors, dates, relationships, or stories

## Tech Stack

- **Frontend**: Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: Supabase (Auth, Postgres, RLS, Storage, Edge Functions)
- **AI/RAG**: pgvector for embeddings, retrieval-augmented generation
- **Tree Visualization**: React Flow or D3

## Project Structure

```
kaliwatan/
├── src/
│   ├── app/                 # Next.js App Router pages
│   ├── components/          # React components
│   │   ├── ui/             # shadcn/ui components
│   │   ├── tree/           # Family tree components
│   │   ├── evidence/       # Evidence/citation components
│   │   └── shared/         # Shared components
│   ├── lib/                # Utilities and helpers
│   │   ├── supabase/       # Supabase client and helpers
│   │   ├── ai/             # RAG and embedding logic
│   │   └── utils/          # General utilities
│   ├── types/              # TypeScript type definitions
│   └── hooks/              # Custom React hooks
├── supabase/
│   ├── migrations/         # Database migrations
│   └── functions/          # Edge functions
├── public/                 # Static assets
└── docs/                   # Documentation
```

## Database Entities

### Core Tables
- `profiles` - User profiles
- `trees` - Family trees (owned by users)
- `people` - Individual person records
- `relationships` - Parent/child, spouse connections
- `events` - Life events (birth, marriage, death, etc.)
- `places` - Location references

### Evidence & Provenance
- `media_items` - Uploaded files (photos, documents, audio)
- `sources` - Interview records, document references
- `citations` - Specific references with excerpts and locators
- `transcript_chunks` - Chunked transcripts with embeddings

## Key Implementation Rules

### Row Level Security (RLS)
- Enforce RLS on ALL tables from the start
- Users can only access their own trees and related data
- Shared access controlled via explicit permissions

### Citations as First-Class Entities
- Every factual claim should be linkable to a citation
- Citations include: source, excerpt, locator, confidence note
- Always preserve the chain of evidence

### AI/RAG Implementation
- Embed user query → retrieve top-K chunks (scoped to tree) → generate answer
- AI prompts MUST explicitly forbid invention
- Log retrieved chunk IDs for every AI answer
- Fallback: "This information does not exist in your archive yet."

### Privacy Defaults
- Living people: hidden by default
- Media visibility levels: Private, Shared by link, Shared to family group

## File Naming Conventions

- Components: PascalCase (`PersonCard.tsx`)
- Utilities: camelCase (`formatDate.ts`)
- Types: PascalCase with `.types.ts` suffix (`Person.types.ts`)
- Hooks: camelCase with `use` prefix (`usePersonData.ts`)

## Commands

```bash
# Development
npm run dev          # Start development server
npm run build        # Build for production
npm run lint         # Run ESLint
npm run type-check   # TypeScript checking

# Database
npx supabase start   # Start local Supabase
npx supabase db push # Push migrations
npx supabase gen types typescript --local > src/types/database.types.ts
```

## When Implementing Features

1. Check if the feature aligns with core principles
2. Ensure RLS policies are in place
3. Create proper TypeScript types
4. Include citation/source linking where applicable
5. Never add features outside the documented scope
