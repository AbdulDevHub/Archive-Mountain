"""Download the images from one web page, or from a numbered series of pages.

Examples:
    uv run image-extract.py https://example.com/gallery
    uv run image-extract.py "https://example.com/items/{}.html" --start 1 --end 50
    uv run image-extract.py https://example.com/post --selector "article img" --name-selector h1
"""

import argparse
import re
import sys
import time
from pathlib import Path
from urllib.parse import unquote, urljoin, urlparse

import requests
from bs4 import BeautifulSoup, Tag

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
    )
}
LAZY_ATTRS = ("data-src", "data-lazy-src", "data-original")
MIME_EXTENSIONS = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/gif": ".gif",
    "image/webp": ".webp",
    "image/avif": ".avif",
    "image/svg+xml": ".svg",
    "image/bmp": ".bmp",
}


def sanitize_filename(name: str) -> str:
    """Remove characters that are invalid in file names and tidy whitespace."""
    cleaned = re.sub(r'[\\/*?:"<>|\x00-\x1f]', " ", name)
    return re.sub(r"\s+", " ", cleaned).strip(" .")[:120].strip(" .")


def largest_from_srcset(srcset: str) -> str:
    """Return the URL with the biggest width or density descriptor."""
    best_url, best_size = "", -1.0
    for url, size in re.findall(r"(\S*[^\s,])(?:\s+([\d.]+)[wx])?\s*(?:,|$)", srcset):
        value = float(size or 1)
        if value > best_size:
            best_url, best_size = url, value
    return best_url


def image_url(img: Tag, page_url: str) -> str | None:
    """Find an image's real URL, preferring lazy-load attributes and the largest srcset entry."""
    srcset = str(img.get("data-srcset") or img.get("srcset") or "")
    candidates = [largest_from_srcset(srcset), *(str(img.get(a) or "") for a in (*LAZY_ATTRS, "src"))]
    for candidate in candidates:
        if candidate.strip():
            url = urljoin(page_url, candidate.strip())
            if urlparse(url).scheme in {"http", "https"}:
                return url
    return None


def detect_extension(data: bytes, content_type: str) -> str | None:
    """Detect the type from the file header, then the Content-Type. None means it isn't an image."""
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return ".png"
    if data.startswith(b"\xff\xd8\xff"):
        return ".jpg"
    if data.startswith((b"GIF87a", b"GIF89a")):
        return ".gif"
    if data.startswith(b"RIFF") and data[8:12] == b"WEBP":
        return ".webp"
    return MIME_EXTENSIONS.get(content_type.lower().split(";")[0].strip())


def unique_path(folder: Path, name: str, ext: str) -> Path:
    path = folder / f"{name}{ext}"
    number = 2
    while path.exists():
        path = folder / f"{name} ({number}){ext}"
        number += 1
    return path


def extract_page(session: requests.Session, page_url: str, seen: set[str], args: argparse.Namespace) -> int:
    """Save every matching image on one page and return how many were saved."""
    response = session.get(page_url, timeout=args.timeout)
    response.raise_for_status()
    soup = BeautifulSoup(response.content, "html.parser")

    page_name = ""
    if args.name_selector:
        heading = soup.select_one(args.name_selector)
        page_name = heading.get_text(" ", strip=True) if heading else ""

    saved = 0
    for img in soup.select(args.selector):
        url = image_url(img, response.url)
        if not url or url in seen:
            continue
        seen.add(url)
        try:
            image = session.get(url, timeout=args.timeout, headers={"Referer": response.url})
            image.raise_for_status()
        except requests.RequestException as exc:
            print(f"  Failed: {url} ({exc})", file=sys.stderr)
            continue

        ext = detect_extension(image.content, image.headers.get("Content-Type", ""))
        if ext is None or len(image.content) < args.min_kb * 1024:
            continue
        raw_name = page_name or str(img.get("alt") or "") or Path(unquote(urlparse(url).path)).stem
        path = unique_path(args.out, sanitize_filename(raw_name) or "image", ext)
        path.write_bytes(image.content)
        print(f"  Saved: {path}")
        saved += 1
        time.sleep(args.delay)
    return saved


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("url", help="page URL; put {} where the page number goes to fetch a series")
    parser.add_argument("--start", type=int, default=1, help="first page number (default: 1)")
    parser.add_argument("--end", type=int, help="last page number, required when the URL contains {}")
    parser.add_argument("--selector", default="img", help="CSS selector for the <img> tags (default: img)")
    parser.add_argument("--name-selector", help="CSS selector whose text names the files, e.g. h1")
    parser.add_argument("--out", type=Path, default=Path("downloaded_images"), help="output folder")
    parser.add_argument("--min-kb", type=float, default=0, help="skip images smaller than this many KB")
    parser.add_argument("--delay", type=float, default=0.3, help="seconds between requests (default: 0.3)")
    parser.add_argument("--timeout", type=float, default=15, help="request timeout in seconds (default: 15)")
    args = parser.parse_args()
    if "{}" in args.url and (args.end is None or args.end < args.start):
        parser.error("a URL with {} needs --end, and it can't be lower than --start")
    return args


def main() -> int:
    args = parse_args()
    if "{}" in args.url:
        pages = [args.url.replace("{}", str(n)) for n in range(args.start, args.end + 1)]
    else:
        pages = [args.url]
    args.out.mkdir(parents=True, exist_ok=True)

    seen: set[str] = set()
    saved = failed = 0
    with requests.Session() as session:
        session.headers.update(HEADERS)
        for index, page_url in enumerate(pages):
            if index:
                time.sleep(args.delay)
            print(page_url)
            try:
                saved += extract_page(session, page_url, seen, args)
            except requests.RequestException as exc:
                failed += 1
                print(f"  Page failed: {exc}", file=sys.stderr)

    print(f"\nSaved {saved} image(s) to {args.out.resolve()}; {failed} page(s) failed.")
    return 1 if failed == len(pages) else 0


if __name__ == "__main__":
    raise SystemExit(main())
