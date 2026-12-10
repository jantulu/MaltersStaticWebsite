#!/usr/bin/env python3
"""Build safe news page entries from a GitHub News update issue."""
from datetime import date
from html import escape
import json
import os
from pathlib import Path
import re
import urllib.error
import urllib.parse
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
MAX_IMAGE_BYTES = 10 * 1024 * 1024
ALLOWED_HOSTS = {
    "github.com",
    "user-images.githubusercontent.com",
    "private-user-images.githubusercontent.com",
}
IMAGE_TYPES = {"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif"}


def sections(body):
    found = {}
    current = None
    lines = []
    for line in body.splitlines():
        match = re.match(r"^###\s+(.+?)\s*$", line)
        if match:
            if current is not None:
                value = "\n".join(lines).strip()
                found[current] = "" if value == "_No response_" else value
            current, lines = match.group(1).strip(), []
        elif current is not None:
            lines.append(line)
    if current is not None:
        value = "\n".join(lines).strip()
                found[current] = "" if value == "_No response_" else value
    return found


def required(fields, key):
    value = fields.get(key, "").strip()
    if not value or value == "_No response_":
        raise ValueError(f"Missing required field: {key}")
    return value


def safe_url(value, hosts=None):
    parsed = urllib.parse.urlparse(value.strip())
    if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
        raise ValueError("Links must be HTTPS URLs without embedded credentials.")
    if hosts is not None and parsed.hostname.lower() not in hosts:
        raise ValueError("Photo must use an approved GitHub issue attachment URL.")
    return value.strip()


def paragraphs(value):
    blocks = [part.strip() for part in re.split(r"\n\s*\n", value.strip()) if part.strip()]
    return "".join("<p>" + escape(part).replace("\n", "<br>") + "</p>" for part in blocks)


def download_photo(url, issue_number):
    request = urllib.request.Request(url, headers={"User-Agent": "MantyMaltersNewsPublisher/1.0"})
    with urllib.request.urlopen(request, timeout=30) as response:
        final_host = urllib.parse.urlparse(response.geturl()).hostname or ""
        if final_host.lower() not in ALLOWED_HOSTS:
            raise ValueError("Photo redirected to an unapproved host.")
        mime = response.headers.get_content_type().lower()
        if mime not in IMAGE_TYPES:
            raise ValueError("Photo must be JPEG, PNG, WebP, or GIF.")
        length = response.headers.get("Content-Length")
        if length and int(length) > MAX_IMAGE_BYTES:
            raise ValueError("Photo must be 10 MB or smaller.")
        data = response.read(MAX_IMAGE_BYTES + 1)
        if len(data) > MAX_IMAGE_BYTES:
            raise ValueError("Photo must be 10 MB or smaller.")
    extension = IMAGE_TYPES[mime]
    destination = ROOT / "assets" / "news" / f"issue-{issue_number}{extension}"
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_bytes(data)
    return destination.relative_to(ROOT).as_posix()


def main():
    event = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text(encoding="utf-8"))
    issue = event["issue"]
    issue_number = int(issue["number"])
    title = issue["title"].strip()
    if not title.startswith("News update:"):
        raise ValueError("Issue title must start with 'News update:'.")
    fields = sections(issue.get("body") or "")
    headline = required(fields, "Headline")
    summary = required(fields, "Summary")
    story = required(fields, "Story")
    date_text = required(fields, "Publish date")
    published = date.fromisoformat(date_text)
    if published.isoformat() != date_text:
        raise ValueError("Publish date must use YYYY-MM-DD.")
    if len(headline) > 120 or len(summary) > 500 or len(story) > 20000:
        raise ValueError("Headline, summary, or story exceeds the allowed length.")
    if "[x]" not in fields.get("Publication", "").lower():
        raise ValueError("Publication confirmation is required.")
    related_url = fields.get("Related link URL", "").strip()
    related_text = fields.get("Related link text", "").strip()
    if bool(related_url) != bool(related_text):
        raise ValueError("Provide both the related link URL and link text, or neither.")
    if related_url:
        related_url = safe_url(related_url)
        if len(related_text) > 120:
            raise ValueError("Related link text is too long.")
    photo_url = fields.get("Photo attachment URL", "").strip()
    alt = fields.get("Photo alt text", "").strip()
    caption = fields.get("Photo caption", "").strip()
    credit = fields.get("Photo credit", "").strip()
    image_markup = ""
    if photo_url:
        if not alt:
            raise ValueError("Photo alt text is required when a photo is included.")
        if len(alt) > 250 or len(caption) > 250 or len(credit) > 150:
            raise ValueError("Photo alt text, caption, or credit is too long.")
        safe_url(photo_url, ALLOWED_HOSTS)
        local_path = download_photo(photo_url, issue_number)
        image_markup = f'<figure class="news-issue-photo"><img src="{escape(local_path, quote=True)}" alt="{escape(alt, quote=True)}">'
        if caption or credit:
            details = " — ".join(part for part in (caption, credit) if part)
            image_markup += f"<figcaption>{escape(details)}</figcaption>"
        image_markup += "</figure>"
    elif alt or caption or credit:
        raise ValueError("Photo details require a photo attachment URL.")

    slug_source = re.sub(r"[^a-z0-9]+", "-", headline.lower()).strip("-")[:70].strip("-")
    slug = f"news-issue-{slug_source or 'update'}-{issue_number}"
    marker = f"<!-- NEWS ISSUE #{issue_number} -->"
    link = f"news-archive.html#{slug}"
    card = (
        marker + f'<article class="archive-item"><time datetime="{date_text}">{escape(published.strftime("%b %-d, %Y"))}</time>'
        f'<h2><a href="{link}">{escape(headline)}</a></h2><span class="archive-status">News</span></article>'
    )
    article = (
        marker + f'<article class="news-article" id="{slug}"><time datetime="{date_text}">{escape(published.strftime("%B %-d, %Y"))}</time>'
        f'<h2>{escape(headline)}</h2><p class="lead">{escape(summary)}</p>{image_markup}{paragraphs(story)}'
    )
    if related_url:
        article += f'<p><a class="inline-link" href="{escape(related_url, quote=True)}" rel="noopener noreferrer">{escape(related_text)}</a></p>'
    article += "</article>"

    for filename, insertion, block in (
        ("news.html", '<div class="archive-list">', card),
        ("news-archive.html", '<div class="news-archive-articles">', article),
    ):
        path = ROOT / filename
        content = path.read_text(encoding="utf-8")
        if marker in content:
            raise ValueError(f"Issue #{issue_number} already appears in {filename}.")
        if insertion not in content:
            raise ValueError(f"Insertion point missing in {filename}.")
        content = content.replace(insertion, insertion + block, 1)
        path.write_text(content, encoding="utf-8")


if __name__ == "__main__":
    main()
