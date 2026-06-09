# TODO

## SmartHouse AI — Fix login page error (missing SUPABASE_SERVICE_ROLE_KEY)

- [x] Identify cause: admin Supabase client initialization throws when `SUPABASE_SERVICE_ROLE_KEY` is missing.
- [x] Update `src/lib/auth.functions.ts` to remove `supabaseAdmin` usage and implement signup via normal Supabase Auth (publishable key flow) while storing `fullName` in `user_metadata`.
- [ ] (If needed) Adjust `src/routes/auth.tsx` only to ensure it matches the updated server function contract.
- [ ] Run dev server and confirm `/auth` (signin tab) loads without crashing.
- [ ] Verify signup + sign-in works end-to-end.

