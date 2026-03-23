# Approved Content Variant Generator (POC)

Internal POC for generating channel-appropriate content variants from approved source material. Uses Next.js, Supabase (auth + DB), and n8n (+ LLM) for generation with comprehensive review workflow.

## What's in the repo

- **Library** – Store and manage approved source content (CRUD).
- **Generate** – Pick content + channel/audience/tone; app calls n8n webhook; variants saved as drafts. Includes generation presets for quick setup.
- **Review** – List variants with filtering and search, review with feedback and scoring, approve/reject, and regenerate content based on feedback.
- **Export** – List approved variants with filtering; copy or download (TXT/CSV).

## Key Features

### Review Workflow

- **Multi-round review**: Variants can go through multiple review cycles
- **Feedback system**: Reviewers can provide detailed feedback and quality scores (1-5)
- **Review history**: Complete audit trail of all review actions (approved, rejected, regenerated)
- **Content regeneration**: Rejected variants can be regenerated with feedback incorporated
- **Brand context**: Regeneration includes brand guidelines for consistency

### User Experience

- **Generation presets**: Save and reuse common generation configurations
- **Bulk actions**: Review multiple variants at once
- **Advanced filtering**: Filter by status, channel, audience, and tone
- **Search**: Quick search across content
- **Content preview**: Full-screen preview with review forms and history

## Setup

### 1. Env

Copy `.env.example` to `.env.local` and set:

- `NEXT_PUBLIC_SUPABASE_URL` – Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` – anon key
- `N8N_WEBHOOK_URL` – n8n webhook URL for variant generation (see [docs/N8N_CONTRACT.md](docs/N8N_CONTRACT.md))
- Optional: `SUPABASE_SERVICE_ROLE_KEY` for the seed script

### 2. Database

In the [Supabase SQL Editor](https://supabase.com/dashboard), run the scripts in order:

1. `supabase/schema.sql` - Base schema
2. `supabase/20250218_add_review_flow.sql` - Review workflow additions

This creates `approved_content`, `content_variants`, `variant_review_events`, `brands`, `brand_members`, enums, and RLS.

### 3. Seed (optional)

Create a test user and mock approved content:

```bash
npm run seed
```

Sign in with the email/password printed (default `test@example.com` / `test-password-seed` unless you set `SEED_USER_EMAIL` / `SEED_USER_PASSWORD`).

### 4. Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Sign in (or sign up), then use Library, Generate, Review, and Export.

## n8n contract

The app POSTs to `N8N_WEBHOOK_URL` with:
```json
{
  "baseContent": "...",
  "targetAudience": "hcp",
  "channel": "email",
  "tone": "professional",
  "brandContext": {
    "name": "Brand Name",
    "description": "...",
    "targetAudience": "...",
    "tone": "...",
    "categories": ["..."]
  },
  "previousFeedback": "Make it more concise"
}
```

And expects either `{ variants: [ { text } ] }` or a single `{ text }` / `{ output }` / `{ result }`.

See [docs/N8N_CONTRACT.md](docs/N8N_CONTRACT.md) for the full contract and guardrails.

## Review Workflow

### How it works

1. **Generate**: Create content variants from approved source material
2. **Review**: Reviewers examine variants, provide feedback and scores
3. **Approve/Reject**: Variants are approved for use or rejected for improvement
4. **Regenerate**: Rejected content is regenerated with feedback incorporated
5. **Re-review**: Regenerated content goes through review again until approved

### API Endpoints

- `POST /api/variants/[id]/regenerate` - Regenerate content with feedback

### Review Actions

- `updateVariantStatusAction` - Update single variant status with feedback
- `updateVariantStatusBulkAction` - Update multiple variants at once

## Testing

Run the test suite:

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

See [docs/TESTING.md](docs/TESTING.md) for detailed testing documentation.

## Documentation

- [N8N Contract](docs/N8N_CONTRACT.md) - API contract between app and n8n workflow
- [Improvements](docs/IDEAS.md) - Feature ideas and roadmap
- [Testing Guide](docs/TESTING.md) - Comprehensive testing documentation

## Stack

- Next.js (App Router), React, TypeScript
- Supabase (auth, Postgres, RLS)
- shadcn/ui, Tailwind
- n8n + LLM (e.g. Requesty) for variant generation
- Jest + React Testing Library for testing
