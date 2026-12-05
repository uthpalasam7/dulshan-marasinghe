# Dulshan Marasinghe: personal website

A single-page site: plain HTML, CSS and JavaScript. There's no build step.

```
index.html          the page
css/styles.css      all styling
js/main.js          contact settings, theme switch, animations
js/game.js          the "Stack the floors" mini game
assets/img/         optimised photos (the originals stay in pics/)
assets/favicon.svg  browser tab icon
```

## 1. Add contact details

Open `js/main.js` and fill in the block at the top:

```js
const CONTACT = {
  phone: "+94741560248",                // Call buttons
  whatsapp: "94741560248",              // country code + number, digits only
  email: "",                            // e.g. "dulshan@example.com"
  fiverr: "",                           // e.g. "https://www.fiverr.com/yourname"
};
```

A field left as `""` stays hidden. When you fill one in, its button appears in the Contact section.
- **Phone:** a Call button appears in Contact and on the consultancy and car hire cards.
- **WhatsApp:** the Honda Vezel card books on WhatsApp with a ready-made message. Leave it empty and it falls back to Instagram.
- **Fiverr:** the freelancing card links to the gigs.

## 2. Preview locally

```bash
python3 -m http.server 4173
```

Then open http://localhost:4173.

## 3. Live site

**https://uthpalasam7.github.io/dulshan-marasinghe/** (GitHub Pages, from the `main` branch).
To update it, commit and push to `main`; GitHub republishes in about a minute.

## Other free hosts

- **Netlify Drop:** go to https://app.netlify.com/drop and drag this whole folder in. You get a live link in seconds.
- **GitHub Pages:** push the folder to a repository, then under Settings → Pages choose the main branch.
- **Vercel:** `npx vercel` in this folder.

A custom domain such as `dulshanmarasinghe.com` can be added on any of these later.

After it's live, put the link in the Instagram bio and the LinkedIn "Contact info".

## Changing things

- **Text:** everything is in `index.html`, section by section.
- **Colours:** the variables at the top of `css/styles.css`. `--yellow` and `--ink` are the brand colours; the `[data-theme="dark"]` and `[data-theme="light"]` blocks set each mode.
- **Dark / light mode:** the sun/moon button in the nav. The first visit follows the device setting, and the visitor's choice is remembered.
- **Game:** the best score is saved in the visitor's browser. Speed and widths are at the top of `js/game.js`.
- **New photos:** drop them in `assets/img/` and change the `src` in `index.html`. Resize big phone photos first, for example:

  ```bash
  sips -Z 1600 photo.jpg
  ```
