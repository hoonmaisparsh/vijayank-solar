# Vijayank Solar and Electricals

Clean Energy, Smarter Savings — static website ready for GitHub Pages, connected directly to Supabase for consultation visit bookings and admin management.

## GitHub Pages Deployment
The static site lives in `public/` and deploys automatically via [.github/workflows/pages.yml](.github/workflows/pages.yml).

1. **Create an Admin User in Supabase**
   - Open **Authentication → Users** in your Supabase Dashboard (`zxghkheibfwhykodxuwp`) and click **Add user → Create new user** with your admin email and password.
   - In **SQL Editor**, authorize that user as an admin (replace the email with yours):
     ```sql
     insert into public.admin_users (user_id)
     select id from auth.users where email = 'your-admin@example.com';
     ```
   - *(Optional)* Under **Authentication → URL Configuration**, add your GitHub Pages URL (`https://<YOUR-USERNAME>.github.io/<YOUR-REPO>/`) to **Site URL** / **Redirect URLs**.

2. **Push to GitHub & Enable Pages**
   ```bash
   git add .
   git commit -m "Deploy Vijayank Solar and Electricals to GitHub Pages"
   git push -u origin main
   ```
   - On GitHub, go to **Settings → Pages**.
   - Under **Build and deployment → Source**, choose **GitHub Actions**.
   - Once the workflow finishes, your site is live at `https://<YOUR-USERNAME>.github.io/<YOUR-REPO>/` (and the admin page at `.../admin.html`).

## Local Preview (Optional)
You can preview the `public/` folder locally with any static server or with [server.js](server.js):
```powershell
npm start
```
Then open `http://localhost:3000/` and `http://localhost:3000/admin.html`.

## Security & Database
- Browser code in `public/supabase-config.js` uses only the public Supabase URL and publishable key (`sb_publishable_...`).
- Row Level Security (`supabase/schema.sql`) allows public visitors (`anon`) to **insert** new visit requests only (`status = 'New'`), while **select**, **update**, and **delete** require an authenticated user listed in `public.admin_users`.
