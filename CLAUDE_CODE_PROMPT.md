This folder is my PlatePrice web app (a static site in site/). Push it to GitHub and deploy it to Netlify:

1. Run ./deploy.sh from this folder. It logs in to GitHub with the gh CLI, creates a public repo named "plateprice" under my account, pushes the code, links my existing Netlify project "plateprice-app" (site ID bdb61b4d-3c77-4692-9ab4-2c05a026ffb2) and deploys to production.
2. If git, gh, or Node/npx is missing, install it for my OS first. If a login opens in the browser, wait for me to finish it.
3. If the script fails, read the error, fix the cause, and re-run it. Don't create a new Netlify project; use plateprice-app.
4. When it finishes, open https://plateprice-app.netlify.app and confirm the landing page loads and "Try the demo kitchen" opens the Menu health dashboard.
5. Tell me the GitHub repo URL and the live URL, and remind me to turn off "Team login" under Netlify > plateprice-app > Project configuration > Access & security > Visitor access, so my professor can open the link without signing in.
