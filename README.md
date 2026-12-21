# Vijayank Solar and Electricals

Clean Energy, Smarter Savings — website with a consultation visit form and a site visit admin page.

## Run (Node 18+, no packages to install)
    ADMIN_PASSWORD=choose-a-strong-one npm start
Windows PowerShell: `$env:ADMIN_PASSWORD="choose-a-strong-one"; npm start`

Website: http://localhost:3000. Admin: http://localhost:3000/admin

## Supabase
Run `supabase/schema.sql` in the Supabase SQL editor. This creates the `visits` table with RLS enabled.

Set these server environment variables (never expose the service-role key to browser code):

Windows PowerShell:
```powershell
$env:SUPABASE_URL="https://YOUR_PROJECT.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY="YOUR_SUPABASE_SERVICE_ROLE_KEY"
$env:ADMIN_PASSWORD="choose-a-strong-one"
npm start
```

Use **Project Settings > API** to get the project URL and **service_role** key. Do not commit or share the service-role key. `.env.example` lists the variables, but Node does not load `.env` files unless you add a loader or export the variables in your shell/platform.

## Push to GitHub
Create an empty repo on GitHub, then:

    git remote add origin https://github.com/YOUR-USERNAME/va-solar.git
    git push -u origin main

## Deploying
Needs a Node host; GitHub Pages will not run the form or admin. Use HTTPS.

When Supabase variables are set, visits are stored in Supabase instead of `data/visits.json`. Without those variables, visits are saved in `data/visits.json`, so use a host with persistent storage for local-file storage.
