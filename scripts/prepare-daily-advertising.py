"""Select an issue-dated advertisement without changing historical issues."""
import argparse
import datetime as dt
from html import escape
import json
from pathlib import Path
import re
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
STYLE_ID = "daily-ad-fullbleed-20261203"
FULL_BLEED_STYLE = """<style id="daily-ad-fullbleed-20261203">
.issue-ad.issue-ad-fullbleed{width:100%!important;max-width:none!important;margin:0!important;padding:0!important;border:0!important;box-shadow:none!important;border-radius:0!important}
.issue-ad.issue-ad-fullbleed>figure{display:block!important;width:100%!important;max-width:none!important;margin:0!important;padding:0!important;border:0!important;box-shadow:none!important;border-radius:0!important;line-height:0!important}
.issue-ad.issue-ad-fullbleed>figure>img{display:block!important;width:100%!important;max-width:100%!important;height:auto!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;box-shadow:none!important}
</style>"""
SPACING_STYLE_ID = "daily-ad-two-lines-20261203"

def poster_spacing_style(version):
    blank = int(version.get("trim_bottom_blank_px", 0))
    lines = int(version.get("vertical_gap_lines", 0))
    if blank == 0 and lines == 0:
        return ""
    if not 0 <= blank < int(version["height"]) or lines < 0:
        raise ValueError("Invalid advertisement spacing metadata")
    gap = lines * 1.2
    crop = blank / int(version["width"]) * 100
    return (f'<style id="{SPACING_STYLE_ID}">\n'
            f'.issue-ad.issue-ad-fullbleed>figure{{overflow:hidden!important;margin-top:{gap:g}rem!important}}\n'
            f'.issue-ad.issue-ad-fullbleed>figure>img{{margin-bottom:-{crop:.9f}%!important}}\n'
            f'.issue-ad.issue-ad-fullbleed+nav[aria-label="刊期导航"]{{padding-top:{gap:g}rem!important}}\n'
            '</style>')

AD_SECTION = re.compile(r'<section\b(?=[^>]*\bclass=["\'][^"\']*\bissue-ad\b)[^>]*>.*?</section>', re.S)

def select_version(issue_date, manifest):
    day = dt.date.fromisoformat(issue_date)
    available = [v for v in manifest["versions"]
                 if dt.date.fromisoformat(v["effective_from"]) <= day
                 and (not v.get("effective_through")
                      or day <= dt.date.fromisoformat(v["effective_through"]))]
    if not available:
        raise ValueError("No advertisement version for " + issue_date)
    return max(available, key=lambda v: v["effective_from"])

def prepare_advertisement(page, issue_date, manifest):
    version = select_version(issue_date, manifest)
    sections = list(AD_SECTION.finditer(page))
    if len(sections) != 1:
        raise ValueError("Expected one issue-ad section")
    block = sections[0]
    header = re.search(r'<header\b[^>]*>.*?</header>', block[0], re.S)
    if not header or "特别刊登" not in header[0] or "SPECIAL ADVERTISING" not in header[0]:
        raise ValueError("Missing approved advertising header")
    full_bleed = version.get("layout") == "full-bleed"
    if full_bleed and issue_date < "2026-12-03":
        raise ValueError("Full-bleed poster must not affect earlier issues")
    classes = "issue-ad issue-ad-fullbleed" if full_bleed else "issue-ad issue-ad-unframed"
    alt = version.get("alt", "特别刊登")
    figure = (f'<figure style="border:0;box-shadow:none"><img src="../{escape(version["asset"], quote=True)}" '
              f'width="{int(version["width"])}" height="{int(version["height"])}" loading="lazy" decoding="async" '
              f'alt="{escape(alt, quote=True)}"></figure>')
    replacement = f'<section class="{classes}" aria-label="特别刊登">{header[0]}{figure}</section>'
    result = page[:block.start()] + replacement + page[block.end():]
    result = re.sub(r'<style\b[^>]*\bid=["\']' + STYLE_ID + r'["\'][^>]*>.*?</style>\s*', "", result, flags=re.S)
    result = re.sub(r'<style\b[^>]*\bid=["\']' + SPACING_STYLE_ID + r'["\'][^>]*>.*?</style>\s*', "", result, flags=re.S)
    if full_bleed:
        if "</head>" not in result:
            raise ValueError("Missing head closing tag")
        result = result.replace("</head>", FULL_BLEED_STYLE + "\n" + poster_spacing_style(version) + "\n</head>", 1)
    return result

def assert_not_historical(issue_date, today):
    if dt.date.fromisoformat(issue_date) < today:
        raise ValueError("Refusing to rewrite a historical issue: " + issue_date)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Validate without writing")
    parser.add_argument("editions", nargs="+", type=Path)
    args = parser.parse_args()
    manifest = json.loads((ROOT / "docs/daily-advertising-versions.json").read_text(encoding="utf-8"))
    today = dt.datetime.now(ZoneInfo("America/New_York")).date()
    for path in args.editions:
        match = re.fullmatch(r"(\d{4}-\d{2}-\d{2})(?:-ny)?\.html", path.name)
        if not match:
            raise ValueError("Unexpected daily issue filename: " + path.name)
        issue_date = match[1]
        if not args.check:
            assert_not_historical(issue_date, today)
        version = select_version(issue_date, manifest)
        if not (ROOT / version["asset"]).is_file():
            raise FileNotFoundError(version["asset"])
        before = path.read_text(encoding="utf-8")
        after = prepare_advertisement(before, issue_date, manifest)
        if args.check and before != after:
            raise ValueError("Advertisement needs preparation: " + str(path))
        if not args.check and before != after:
            path.write_text(after, encoding="utf-8")
        print(f'{path.name}: {version["asset"]} ({version.get("layout", "inset-unframed")})')

if __name__ == "__main__":
    main()
