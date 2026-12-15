# ZimEquip

Industrialisation marketplace for Zimbabwe. **Don’t just buy a machine. Build a manufacturing business.**

## Stack
Vite, React, TypeScript, Tailwind CSS, Supabase Auth/PostgreSQL/Storage/RLS, Vercel.

## Run
```bash
npm install
cp .env.example .env.local
npm run dev
```
Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY. Never expose a service-role key in frontend code.

## Supabase
Apply supabase/migrations/202612150001_initial_zimequip.sql to the existing Supabase project. Review staff role assignment and RLS against the final operating model before production.

## Integrity
No fictitious products, commercial prices, supplier claims, enquiries, quotations or orders are seeded. Catalogues show empty states until verified records are published.

## Deployment
Import into Vercel, configure the two Supabase environment variables and deploy. vercel.json provides SPA route rewrites.
