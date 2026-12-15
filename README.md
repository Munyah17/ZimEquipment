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
Apply migrations in order to the existing Supabase project:\n\n1. `supabase/migrations/202612150001_initial_zimequip.sql`\n2. `supabase/migrations/202612150002_operational_planner.sql`\n3. `supabase/migrations/202612150003_customer_staff_policy_hardening.sql`\n4. `supabase/migrations/202612150004_staff_storage_permissions.sql`\n\nThe first migration creates the core schema, RLS policies and private/public storage buckets. The second adds saved planner budget ranges and operational indexes. The third hardens customer-versus-staff write permissions. The fourth enables authorised staff to manage private engineering files and public catalogue assets. Review staff role assignment and RLS against the final operating model before production.

## Current operational modules\n\n- Public manufacturing opportunity and machinery catalogues (published records only).\n- Five-step factory planner with transparent equipment matching and saved customer projects.\n- Customer My Factory workspace with private floor-plan uploads (PDF/JPG/PNG, up to 20 MB).\n- Staff-only administration workspace with live operational counts, draft equipment/opportunity creation, publication checks and enquiry status management.\n- GitHub Actions type-check and production build workflow.\n\nStaff accounts must be assigned an appropriate row in `public.user_roles` by an existing administrator using a secure administrative process. Never grant staff roles through the public client.\n\n## Integrity
No fictitious products, commercial prices, supplier claims, enquiries, quotations or orders are seeded. Catalogues show empty states until verified records are published.

## Deployment
Import into Vercel, configure the two Supabase environment variables and deploy. vercel.json provides SPA route rewrites.
