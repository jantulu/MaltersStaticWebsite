# Manty Malters

A responsive static website for the Manty Malters homebrew club. It uses plain HTML, CSS, and JavaScript and has no build step or server runtime. The same site files can be hosted on GitHub Pages or served from an unprivileged web container behind Traefik.

## Preview

Open `index.html` in a browser, or serve the repository root with any static HTTP server. No package installation is required.

## Pages and content

- `index.html`: club overview and main paths into the site.
- `events.html`: links to the public club calendar and meeting guidance.
- `news.html`: dated index of 26 historical WordPress posts; full articles remain on the source site for now.
- `recipes.html`: searchable local index of 13 BeerXML downloads, with links to legacy member and competition recipes.
- `club-info.html`: dues, published club contacts/resources, pamphlet, and Wisconsin homebrewing links.
- `about.html`: public club introduction.
- `photos.html`: link to the original gallery while local photo migration continues.

The repository keeps imported BeerXML files under `recipes/beerxml/`. Continue moving article bodies, legacy recipe files, and gallery images into GitHub, preserving recipe attribution and image captions/credits. Do not use remote WordPress image URLs as permanent image sources. Do not publish member-only details or private contact/calendar information.

## Editing through GitHub

Contributors can edit files in GitHub or submit a branch/pull request for review. They only need repository permissions; they do not need shell or root access to the Linux host. Keep content in the repository and use relative paths for local assets so the site works at both a domain root and a GitHub Pages project path.

## Hosting behind Traefik

No Traefik-specific code is needed in the site. A deployment can serve these static files from a small web-server container attached to Traefik’s network. For GitHub-based updates, configure the host or deployment automation to fetch approved changes from the repository using a read-only deploy credential and run the web container as an unprivileged user. Keep Docker/Traefik configuration and deployment secrets outside the public website repository. The exact compose labels, domain, TLS resolver, and update mechanism depend on the host setup and are intentionally not hard-coded here.

## Calendar

The current public calendar and subscribe links are on `events.html`. The homepage calendar embed remains configurable in `script.js` through `CALENDAR_EMBED_URL`. Only use a public club calendar URL; never commit credentials or a private calendar identifier.

## Migration notes

The new site currently indexes the 26 source posts and includes 13 local recipe downloads. The original WordPress archive is still the source for full post bodies, several recipe collections, and all historical gallery images. Reconcile content and media against WordPress before switching the primary domain.
