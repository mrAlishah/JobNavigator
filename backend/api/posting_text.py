"""The text of a posting, for the Feed's reader (fork-owned).

Every stored job should have something to read, also when its site refuses to be framed:
the stored page if there is one, else the description the source sent with the job. A page
that plain HTTP cannot read is rendered once in the backend's browser.
"""
import html
import re
import time

MIN_TEXT = 200            # below this a stored page is an app shell or a notice, not a posting
RETRY_AFTER = 3600        # seconds before a page that could not be rendered is tried again

_TAGS = re.compile(r"</(?:p|div|li|ul|ol|strong|b|h[1-6]|span|section)>", re.IGNORECASE)
_BULLET = re.compile(r"^\s*[*+•·–-]\s+(.*)$")
_HEADING = re.compile(r"^\s*(#{1,6})\s+(.*?)\s*#*$")
_UNDERLINE = re.compile(r"^\s*(?:-{3,}|={3,})\s*$")
_LINK = re.compile(r"\[([^\]\n]+)\]\((https?://[^\s)]+)\)")
_tried: dict[str, float] = {}


def _inline(text: str) -> str:
    out = html.escape(re.sub(r"\\([^\w\s])", r"\1", text.strip()))
    out = _LINK.sub(r'<a href="\2" target="_blank">\1</a>', out)
    return re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", out).replace("**", "")


def description_html(text: str) -> str:
    """A description as HTML. Sources send plain text, Markdown (Indeed) or, rarely, HTML."""
    if _TAGS.search(text):
        from backend.api.routes_applications import _extract_clean_content
        return _extract_clean_content(text)[0]
    out: list[str] = []
    lines = text.replace("\r\n", "\n").split("\n")
    in_list = False
    for i, line in enumerate(lines):
        bullet = _BULLET.match(line)
        if in_list and not bullet and line.strip():
            out.append("</ul>")
            in_list = False
        if not line.strip() or _UNDERLINE.match(line):
            continue
        heading = _HEADING.match(line)
        if heading or (i + 1 < len(lines) and _UNDERLINE.match(lines[i + 1])):
            out.append(f"<h3>{_inline(heading.group(2) if heading else line)}</h3>")
        elif bullet:
            if not in_list:
                out.append("<ul>")
                in_list = True
            out.append(f"<li>{_inline(bullet.group(1))}</li>")
        else:
            out.append(f"<p>{_inline(line)}</p>")
    if in_list:
        out.append("</ul>")
    return "\n".join(out)


def stored_text(job) -> tuple[str, str] | None:
    """(body HTML, the line above it) for what is stored of this posting, or None."""
    description = (job.description or "").strip()
    page, text = job.cached_page_html, (job.cached_page_text or "").strip()
    if page and (len(text) >= MIN_TEXT or not (text or description)):
        cached_at = job.page_cached_at.strftime("%b %d, %Y") if job.page_cached_at else "Unknown"
        return page, f"Cached on {cached_at}"
    if description:
        return description_html(description), "Text sent by the job's source"
    return None


async def render_and_store(db, job, url: str) -> bool:
    """Read the page in the backend's browser and store its text. False when that gave nothing."""
    from backend.api.routes_applications import _cache_job_page
    key = str(job.id)
    if job.cached_page_html or time.monotonic() - _tried.get(key, -RETRY_AFTER) < RETRY_AFTER:
        return False
    if len(_tried) > 5000:
        _tried.clear()
    _tried[key] = time.monotonic()
    db.rollback()                    # rendering can take a minute: give the connection back
    await _cache_job_page(key, url)
    db.refresh(job)
    return len((job.cached_page_text or "").strip()) >= MIN_TEXT
