# ZimEquip

**Don’t just buy a machine. Build a manufacturing business.**

ZimEquip is an industrialisation marketplace for Zimbabwe, operated by Cuttinglyne Freight & Logistics. It connects manufacturing opportunities, machinery procurement, factory planning, engineering services and after-sales support.

## Technology

- Vite + React + TypeScript
- Tailwind CSS
- Supabase (Auth, PostgreSQL, Storage, RLS)
- Vercel deployment

## Local development

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` and configure the Supabase project URL and publishable/anon key. The public application remains usable in catalogue-preview mode without credentials; authentication and persisted workflows require Supabase configuration.

## Data integrity

No fictitious inventory, prices, customer enquiries, quotations or orders are seeded. Empty states are intentional until authorised commercial data is entered.

## Deployment

Import this repository into Vercel. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the project environment. Apply SQL migrations in `supabase/migrations` to the connected Supabase project.