# Kaliwatan

**Evidence-first genealogy for families who value truth.**

Kaliwatan is a private, manual-entry genealogy application focused on preserving family history through interviews, documents, photos, and facts—not DNA analysis or AI-generated guesses.

## Features

- **Manual Family Trees** - Create people, relationships, and events by hand
- **Evidence System** - Upload photos, documents, audio interviews, and transcripts
- **Citations** - Link every fact to its source with excerpts and locators
- **AI Search** - Ask questions and get answers sourced from your own archive
- **Privacy Controls** - Living people hidden by default, granular sharing options

## Philosophy

> "A private, evidence-based family history archive where every story can be traced back to who said it."

### What We Do
- Store family trees with full user control
- Attach evidence (media, interviews, documents) to people and events
- Provide AI-powered search that only uses your uploaded content
- Maintain citation chains for transparency

### What We Don't Do
- DNA matching or analysis
- Automated ancestor discovery
- AI-generated biographies or inferred facts
- Face recognition or speculative matching

## Tech Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: Supabase (Auth, Postgres, RLS, Storage)
- **AI/RAG**: pgvector embeddings, retrieval-augmented generation
- **Visualization**: React Flow / D3

## Getting Started

### Prerequisites

- Node.js 18+
- npm or pnpm
- Supabase CLI (for local development)

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/kaliwatan.git
cd kaliwatan

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your Supabase credentials

# Start local Supabase (optional)
npx supabase start

# Run development server
npm run dev
```

### Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
OPENAI_API_KEY=your_openai_key  # For embeddings
```

## Project Structure

```
kaliwatan/
├── src/
│   ├── app/           # Next.js pages and routes
│   ├── components/    # React components
│   ├── lib/           # Utilities and helpers
│   ├── types/         # TypeScript definitions
│   └── hooks/         # Custom React hooks
├── supabase/
│   ├── migrations/    # Database migrations
│   └── functions/     # Edge functions
├── public/            # Static assets
└── docs/              # Documentation
```

## Documentation

- [CLAUDE.md](./CLAUDE.md) - AI development guidelines
- [docs/SKILLS.md](./docs/SKILLS.md) - Feature capabilities
- [docs/BRAND.md](./docs/BRAND.md) - Brand guidelines
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) - Technical architecture
- [docs/DATABASE.md](./docs/DATABASE.md) - Database schema

## Contributing

This is a private family project. Contributions are by invitation only.

## License

Private - All rights reserved.

---

*Kaliwatan* - Visayan (Cebuano) for "ancestors"
