# AYDUN - Supabase Authentication

## Files
- `index.html` - AYDUN login, registration, password reset and welcome UI.
- `style.css` - responsive dark/purple styling and light theme.
- `script.js` - Supabase Auth integration. No direct localStorage/sessionStorage use.
- `supabase-setup.sql` - profiles table, RLS policies and automatic profile trigger.

## 1. Create the Supabase project
1. Open https://supabase.com/ and create a project.
2. Open Project Settings > API (or Data API / API Keys, depending on dashboard layout).
3. Copy the Project URL and the anon/public or publishable key.
4. In `script.js`, replace:
   - `YOUR_SUPABASE_PROJECT_URL`
   - `YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY`
   Use the public/anon key only. NEVER use the `service_role` or secret key in frontend code.

## 2. Create the database
1. In Supabase, open SQL Editor.
2. Create a new query.
3. Paste all contents of `supabase-setup.sql`.
4. Run it.
This creates `public.profiles`, enables Row Level Security, restricts profile reads/updates to the signed-in owner, and creates a profile automatically after signup.

## 3. Configure Auth URLs
In Supabase Dashboard > Authentication > URL Configuration:
- Set Site URL to the origin where you host the site, e.g. your Vercel domain.
- Add the exact deployed URL/path to Redirect URLs, e.g. `https://your-domain.vercel.app/**`.
- For local testing, add the local URL you use, such as `http://localhost:5500/**`.
The email verification and password recovery links must be allowed by this list.

## 4. Email confirmation
In Authentication > Providers > Email, configure email confirmation as desired. With confirmation enabled, a new user must click the verification link before signing in. Configure SMTP for reliable production email delivery; the default service may have sending limits.

## 5. Run locally
Do not open `index.html` as a `file://` URL. Run a local web server from this folder, for example:
- VS Code: install/use Live Server and choose "Open with Live Server".
- Or run `python -m http.server 5500` in this folder, then visit `http://localhost:5500`.

## 6. Deploy to Vercel
Upload/push these files to your GitHub repository and deploy the project in Vercel. Add the deployed domain to Supabase Auth Redirect URLs. This is a static frontend, so no separate Node.js server is needed for this Supabase Auth setup.

## Security notes
- The Supabase public/anon key is intended for browser use; database security must come from RLS policies.
- Never expose a Supabase `service_role` or secret key in `script.js`, HTML, GitHub, or Vercel frontend environment variables.
- Passwords are handled by Supabase Auth, not stored in the `profiles` table.
- Browser storage is deliberately disabled (`persistSession: false`). The signed-in session exists only in page memory and is lost on refresh/close. A persistent "Remember me" option is therefore not included.
- Do not disable RLS on `profiles`.
