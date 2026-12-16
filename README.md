# Vijayank Solar and Electricals

Clean Energy, Smarter Savings — website with a consultation visit form and a site visit admin page.

## Run (Node 18+, no packages to install)
    ADMIN_PASSWORD=choose-a-strong-one npm start
Windows PowerShell: `$env:ADMIN_PASSWORD="choose-a-strong-one"; npm start`

Website: http://localhost:3000. Admin: http://localhost:3000/admin

## Push to GitHub
Create an empty repo on GitHub, then:

    git remote add origin https://github.com/YOUR-USERNAME/va-solar.git
    git push -u origin main

## Deploying
Needs a Node host; GitHub Pages will not run the form or admin. Use HTTPS. Visits are saved in `data/visits.json`, so use a host with persistent storage.
