# Bubu & Dudu — Maan Jao & Dil Ki Baat Confession Website

A complete, GitHub Pages-ready interactive apology & confession website featuring animated Bubu & Dudu GIFs, a wax-sealed envelope opening, ambient music box audio, live Naraz-to-Smile meter, 6 flip cards, sealable promises, first-date builder, playful dodging button, keepsake PNG export, and live personalization.

## Project Structure

```text
pro-confession/
├── index.html          # Main entry point
├── .nojekyll            # Disables Jekyll processing on GitHub Pages
├── .gitignore
├── css/
│   └── styles.css      # Responsive styling & Bubu/Dudu GIF frames
├── js/
│   ├── config.js       # Easy personalization config (names, question, personal note)
│   └── app.js          # Interactive logic, Web Audio music, canvas hearts & keepsake PNG
└── assets/
    └── gifs/           # Bundled Bubu & Dudu GIFs (naraz, sorry, please, love, hug, happy-dance)
```

## Personalize Before Uploading to GitHub

1. Open `js/config.js` and edit `herName`, `yourName`, `questionText`, and `customNote`.
   - Or open `index.html` in your browser, click **✎ Personalize** in the bottom-right, preview your changes, and click **Download js/config.js** to replace `js/config.js`.
   - To hide the Personalize button prominently when she opens it, set `subtlePersonalize: true` in `js/config.js` (or share the live link with `?to=HerName&from=YourName`).

## Upload to GitHub & Host Free on GitHub Pages

1. Create a new repository on [GitHub](https://github.com/new) (e.g. `for-you`).
2. Inside this folder, run:
   ```bash
   git add .
   git commit -m "Personalize confession website"
   git branch -M main
   git remote add origin https://github.com/<YOUR-USERNAME>/<YOUR-REPO>.git
   git push -u origin main
   ```
3. On GitHub, go to **Settings → Pages**:
   - Under **Build and deployment**, set **Source** to **Deploy from a branch**
   - Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
4. Wait ~1 minute and send her your live link:
   `https://<YOUR-USERNAME>.github.io/<YOUR-REPO>/`
