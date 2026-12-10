# Manty Malters

A responsive static website for the Manty Malters homebrew club. It uses plain HTML, CSS, and JavaScript. The same files can be served on GitHub Pages or from Caddy behind Traefik.

## Pages and editing

- The homepage links to meetings, membership information, club resources, news, recipes, and photos.
- The recipe library displays BeerXML details in a browser dialog and keeps the original XML download available.
- Contributors can propose changes in GitHub using repository permissions and pull requests. They do not need access to the host machine.

## Local preview

Open `index.html` in a browser. For local preview of fetched BeerXML detail views, serve the repository with any static HTTP server; browsers restrict `fetch()` when opening files directly. No package installation or build step is required.

## Serve with Caddy behind Traefik

1. Create a `.env` file from `.env.example` and set the public domain, Traefik network, entrypoint, and certificate resolver to match your existing proxy.
2. Ensure the named external Docker network already exists. It is normally created when Traefik is installed.
3. From this repository directory, start the site with `docker compose up -d`.
4. Traefik terminates HTTPS and routes the hostname to Caddy on the internal Docker network. The site container exposes no host ports, runs as UID/GID 10001, has a read-only filesystem and repository mount, drops Linux capabilities, and uses a writable temporary directory only.

The compose file is for serving the site after a repository checkout. A deployment process still needs permission to update that checkout when approved GitHub changes are merged. That can be set up independently with a read-only deploy credential or deployment automation; contributors only need GitHub access. Do not store deployment credentials in this public repository.

Caddy's file server hides Git metadata and repository setup files. Do not place secrets in the repository.

## Content status

The site has 13 local BeerXML recipes and 26 historical news posts with full article text wired from the news index. The photo archive and current officer information have been imported. The original About The Manty Malters section and archived member biographies are also preserved. Historical article images remain embedded from their original public image hosts. The membership pamphlet is available locally at `assets/documents/Manty-Malters-Pamphlet.pdf`. The separate legacy member recipe book is still migration work.

Only publish information intended for the public. Preserve recipe attribution and photo credits when migrating content. Do not invent current meeting details, officers, venues, or calendar identifiers.

## Submit a news update

1. Open a **News update** issue from the repository's Issues page and fill in the form. Use plain text for the story; separate paragraphs with blank lines.
2. A club maintainer reviews the issue. When it is ready, a repository owner, member, or collaborator comments exactly `/publish`.
3. GitHub Actions creates a **draft pull request** that adds the item to `news.html` and `news-archive.html`, then posts its link on the issue. Review and merge the pull request to publish. The issue closes when its linked pull request is merged.

Before first use, a repository administrator must enable **Allow GitHub Actions to create and approve pull requests** in **Settings → Actions → General**; the workflow uses the repository's built-in token.

The form supports an optional related HTTPS link and an optional photo attachment. For a photo, attach it to the GitHub issue and paste the resulting GitHub attachment URL into the form; add descriptive alt text and preserve photo credit. The workflow stores accepted photos in `assets/news/`. Only publish content intended for the public.
