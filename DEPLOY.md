# Putting Natal Sky 3D on your own server

The finished app is a folder of plain files. Nothing runs on the server: there is no database, no PHP and no Node.js. Any web host that can serve ordinary web pages will do.

## 1. Get the files

Either:

- **Download the ready-made folder.** On GitHub, open the repository's **Actions** tab, click the latest green **Test and publish** run, and download **github-pages** under *Artifacts*. Unzip it twice: the first zip holds `artifact.tar`, which holds the site.
- **Or build it yourself.** Install [Node.js](https://nodejs.org/) 20 or later, then in the project folder run:

  ```sh
  npm install
  npm run build
  ```

  The site is now in the `dist` folder.

The folder holds `index.html`, `favicon.svg`, `.htaccess`, an `assets` folder and an `ephe` folder, about 3.5 MB in all.

## 2. Upload it

Upload **everything inside** the folder, including the hidden `.htaccess` file, to a folder on your server. For example, to show the app at `https://example.com/astro/`, upload into `public_html/astro/`.

- **cPanel File Manager:** open `public_html`, create the `astro` folder, open it, click *Upload*, then select all the files. To keep the sub-folders, zip the folder's contents on your computer first, upload the zip, then use *Extract*.
- **FTP (FileZilla or similar):** connect, go to `public_html`, create `astro`, and drag the contents of the folder into it. In FileZilla, turn on *Server › Force showing hidden files* so `.htaccess` is sent too.

The app works in any folder, and at the top level of a site too.

## 3. Check it

Open the address in a browser. The sample chart should appear within a few seconds. If the wheel never appears:

- Make sure the `ephe` and `assets` folders uploaded with all their files.
- On a server that is not Apache (for example nginx), ask the host to serve `.wasm` files as `application/wasm`. The app still works without this, but loads a little slower.

## Updating

Repeat steps 1 and 2 and overwrite the old files. Browsers fetch the new version on their next visit.

## Licence notes for a public site

The Swiss Ephemeris inside the app is licensed under the AGPL, which asks a public site to offer its source code to visitors. The **Source code** link in the page footer does this by pointing to the GitHub repository. Keep that link if you change the app, and point it at your own copy if you publish changes.

The place search uses OpenStreetMap's free Nominatim service. Its [usage policy](https://operations.osmfoundation.org/policies/nominatim/) allows light use like this. A very busy site should switch to a paid geocoding service.

## Opening the files straight from your computer does not work

Double-clicking `index.html` opens it as a `file://` page. Browsers block the
scripts, styles and ephemeris files of such pages for security, so the page shows
unstyled and nothing calculates. Open it from a web server instead. To try it on
your own computer first, run one of these in the unzipped folder and open
http://localhost:8000 :

- Python: `python -m http.server 8000`
- Node.js: `npx serve -l 8000`
