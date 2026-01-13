# Contributing to Kaliwatan

## Development Workflow

### Getting Started

1. Clone the repository
2. Install dependencies: `npm install`
3. Copy `.env.example` to `.env.local` and configure
4. Start local Supabase: `npx supabase start`
5. Run migrations: `npx supabase db push`
6. Start dev server: `npm run dev`

### Branch Naming

- `feature/` - New features
- `fix/` - Bug fixes
- `docs/` - Documentation updates
- `refactor/` - Code refactoring

### Commit Messages

Use conventional commits:

```
feat: add person profile page
fix: correct date formatting for partial dates
docs: update database schema documentation
refactor: extract citation component
```

## Code Standards

### TypeScript

- Strict mode enabled
- Explicit return types on functions
- No `any` types without justification

### Components

- Functional components only
- Props interfaces defined inline or in `.types.ts`
- Use shadcn/ui components where applicable

### Database

- All queries must respect RLS
- Use prepared statements / parameterized queries
- Test migrations locally before pushing

## Pull Request Process

1. Create feature branch from `main`
2. Make changes with clear commits
3. Test locally including RLS policies
4. Open PR with description of changes
5. Address review feedback
6. Squash merge when approved

## Scope Boundaries

Remember the core constraints:

- NO DNA features
- NO automated discovery
- NO AI-generated content
- All data is user-entered
- Citations are first-class entities
