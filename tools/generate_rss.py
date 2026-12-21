from html.parser import HTMLParser
from pathlib import Path
import subprocess
import xml.etree.ElementTree as ET
from urllib.parse import urlsplit
from email.utils import format_datetime
from datetime import datetime
import re

ROOT = Path(__file__).resolve().parents[1]
DOMAIN = "https://finebpkg.com"
NS = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
ATOM = "http://www.w3.org/2005/Atom"
DC = "http://purl.org/dc/elements/1.1/"
ET.register_namespace("atom", ATOM)
ET.register_namespace("dc", DC)
GUIDES = {"guide.html", "faq.html", "process.html", "sample-price.html",
          "same-day-print.html", "weekend-print.html", "box-type-comparison.html",
          "sample-print-comparison.html", "grad2026.html", "sample.html"}

class Metadata(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title = ""
        self.description = ""
        self.canonical = ""
        self.in_title = False
        self.in_main = False
        self.skip = 0
        self.body = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "main":
            self.in_main = True
        if self.in_main and tag in {"script", "style", "svg", "noscript"}:
            self.skip += 1
        if self.in_main and not self.skip and tag in {"p", "h1", "h2", "h3", "h4", "li", "br", "tr", "section", "article", "div"}:
            self.body.append("\n")
        if tag == "title":
            self.in_title = True
        elif tag == "meta" and a.get("name", "").lower() == "description":
            self.description = a.get("content", "")
        elif tag == "link" and a.get("rel", "").lower() == "canonical":
            self.canonical = a.get("href", "")

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        if tag in {"script", "style", "svg", "noscript"} and self.skip:
            self.skip -= 1
        if tag == "main":
            self.in_main = False

    def handle_data(self, data):
        if self.in_title:
            self.title += data
        if self.in_main and not self.skip and data.strip():
            self.body.append(data.strip() + " ")

def main():
    items = []
    for node in ET.parse(ROOT / "sitemap.xml").findall("s:url", NS):
        url = node.findtext("s:loc", default="", namespaces=NS)
        parsed = urlsplit(url)
        name = parsed.path.lstrip("/")
        if parsed.scheme != "https" or parsed.netloc != "finebpkg.com" or "/" in name:
            continue
        if name not in GUIDES and not name.endswith(("-guide.html", "-comparison.html")):
            continue
        path = ROOT / name
        parser = Metadata()
        parser.feed(path.read_text(encoding="utf-8"))
        if not parser.title.strip() or not parser.description.strip() or parser.canonical != url:
            raise ValueError(f"Missing or inconsistent page metadata: {name}")
        lastmod = node.findtext("s:lastmod", default="", namespaces=NS)
        result = subprocess.run(["git", "log", "-1", "--format=%cs", "--", name],
                                cwd=ROOT, capture_output=True, text=True, check=False)
        date = max(lastmod[:10], result.stdout.strip())
        body = re.sub(r" *\n *", "\n", "".join(parser.body))
        body = re.sub(r"\n{2,}", "\n", body).strip()
        if not body:
            raise ValueError(f"No main body content: {name}")
        published = subprocess.run(["git", "log", "--follow", "--diff-filter=A", "--format=%aI", "--", name],
                                   cwd=ROOT, capture_output=True, text=True, check=False).stdout.strip().splitlines()
        pubdate = format_datetime(datetime.fromisoformat(published[-1])) if published else ""
        items.append((date, url, parser.title.strip(), body, pubdate))
    if not items:
        raise ValueError("No guide entries in sitemap")
    rss = ET.Element("rss", version="2.0")
    channel = ET.SubElement(rss, "channel")
    for tag, value in [("title", "FINE.B 파인비 제작 가이드"),
                       ("link", DOMAIN + "/"),
                       ("description", "패키지 제작, 박스 인쇄, 샘플 제작 비용과 실무 가이드"),
                       ("language", "ko")]:
        ET.SubElement(channel, tag).text = value
    ET.SubElement(channel, f"{{{ATOM}}}link", {"href": DOMAIN + "/rss.xml", "rel": "self", "type": "application/rss+xml"})
    for date, url, title, description, pubdate in sorted(items, key=lambda i: (-int(i[0].replace("-", "")) if i[0] else 0, i[1])):
        item = ET.SubElement(channel, "item")
        for tag, value in [("title", title), ("link", url), ("description", description), ("guid", url)]:
            el = ET.SubElement(item, tag)
            el.text = value
            if tag == "guid":
                el.set("isPermaLink", "true")
        if pubdate:
            ET.SubElement(item, "pubDate").text = pubdate
        if date:
            ET.SubElement(item, f"{{{DC}}}date").text = date
    ET.indent(rss)
    output = ROOT / "rss.xml"
    ET.ElementTree(rss).write(output, encoding="utf-8", xml_declaration=True)
    assert len(ET.parse(output).findall("./channel/item")) == len(items)
    print(f"RSS validated: {len(items)} entries")

if __name__ == "__main__":
    main()
