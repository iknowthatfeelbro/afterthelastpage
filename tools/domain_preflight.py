#!/usr/bin/env python3
"""Read-only check of sitemap URLs, public page metadata and old-host references."""
import argparse
from html.parser import HTMLParser
from pathlib import Path
import re
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET

LEGACY_HOST = 'after-the-last-page.pages.dev'
ROOT = Path(__file__).resolve().parents[1]
HOST = re.compile(r'(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,62}$')


class Head(HTMLParser):
    def __init__(self):
        super().__init__()
        self.canonical = []
        self.meta = {}
        self.scripts = []
        self.in_head = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'head':
            self.in_head = True
        if not self.in_head:
            return
        if tag == 'link' and a.get('rel') == 'canonical':
            self.canonical.append(a.get('href'))
        elif tag == 'meta':
            name = a.get('property') or a.get('name')
            if name:
                self.meta.setdefault(name, []).append(a.get('content') or '')
        elif tag == 'script' and a.get('src'):
            self.scripts.append(a['src'])

    def handle_endtag(self, tag):
        if tag == 'head':
            self.in_head = False


def inspect(root, host):
    site = root / 'after-the-last-page'
    origin = 'https://' + host
    issues = []
    urls = [n.text or '' for n in ET.parse(site / 'sitemap.xml').findall('.//{*}loc')]
    if not urls:
        issues.append('Sitemap is empty.')
    if len(urls) != len(set(urls)):
        issues.append('Sitemap contains duplicate URLs.')
    for url in urls:
        u = urlsplit(url)
        route = u.path
        if (u.scheme != 'https' or u.netloc != host or u.query or u.fragment
                or not re.fullmatch(r'/(?:[a-z0-9-]+/)*[a-z0-9-]*', route)):
            issues.append(f'Unexpected sitemap URL: {url}')
            continue
        file = site / ('index.html' if route == '/' else route.lstrip('/') + '.html')
        if not file.is_file():
            issues.append(f'{route}: missing static HTML')
            continue
        head = Head()
        head.feed(file.read_text(encoding='utf-8'))
        if head.canonical != [url]:
            issues.append(f'{route}: expected exactly one canonical {url}')
        if head.meta.get('og:url') != [url]:
            issues.append(f'{route}: expected exactly one og:url {url}')
        for key in ('description', 'og:title', 'og:description', 'og:image'):
            values = head.meta.get(key, [])
            if len(values) != 1 or not values[0].strip():
                issues.append(f'{route}: missing or duplicate {key}')
        images = head.meta.get('og:image', [])
        if len(images) == 1:
            image = urlsplit(images[0])
            if image.scheme != 'https' or image.netloc != host:
                issues.append(f'{route}: social image must use {origin}')
            elif '..' in image.path.split('/') or not (site / image.path.lstrip('/')).is_file():
                issues.append(f'{route}: social image asset missing')
        if any('noindex' in v.lower() for v in head.meta.get('robots', [])):
            issues.append(f'{route}: noindex page listed in sitemap')
        if sum(urlsplit(s).path == '/gtm.js' for s in head.scripts) != 1:
            issues.append(f'{route}: expected one existing GTM loader')
    robots = (site / 'robots.txt').read_text(encoding='utf-8')
    for path in ('/sitemap.xml', '/publication-sitemap'):
        if f'Sitemap: {origin}{path}' not in robots.splitlines():
            issues.append(f'robots.txt: missing Sitemap: {origin}{path}')
    return len(urls), issues


def inventory(root, old_host):
    """Report public/generator file paths only, never file contents or credentials."""
    found = {}
    pattern = re.compile(r'(?<![a-z0-9.-])' + re.escape(old_host) + r'(?![a-z0-9.-])', re.I)
    groups = {'after-the-last-page': {'.html', '.js', '.xml', '.txt', '.css', '.webmanifest'},
              'tools': {'.py', '.mjs'}, 'content': {'.json'}}
    for directory, suffixes in groups.items():
        for file in sorted((root / directory).rglob('*')):
            if (not file.is_file() or file.is_symlink() or file.suffix not in suffixes
                    or any(part.startswith('.') for part in file.relative_to(root).parts)
                    or file.name in ('domain_preflight.py', 'domain_preflight.test.py')):
                continue
            try:
                count = len(pattern.findall(file.read_text(encoding='utf-8')))
            except UnicodeDecodeError:
                continue
            if count:
                found[file.relative_to(root).as_posix()] = count
    return found


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--host', default=LEGACY_HOST, help='Expected public HTTPS hostname')
    parser.add_argument('--legacy-host', default=LEGACY_HOST, help='Hostname to inventory')
    parser.add_argument('--root', type=Path, default=ROOT, help='Repository root')
    args = parser.parse_args()
    for host in (args.host, args.legacy_host):
        if not HOST.fullmatch(host):
            parser.error('Use a lowercase hostname only, without scheme, port or path.')
    try:
        count, issues = inspect(args.root, args.host)
    except (OSError, ET.ParseError, ValueError) as exc:
        parser.exit(1, f'Preflight could not read sitemap or metadata: {exc}\n')
    print(f'{count} sitemap pages checked against https://{args.host}.')
    for issue in issues:
        print('FAIL:', issue)
    found = inventory(args.root, args.legacy_host)
    print(f'\nReview {len(found)} files referencing {args.legacy_host} ({sum(found.values())} occurrences):')
    for name, count in found.items():
        print(f'{count:5}  {name}')
    print('\nLegacy references are informational; preserve calendar UIDs and RSS item IDs when migrating.')
    print('Metadata check:', 'FAIL' if issues else 'PASS')
    return int(bool(issues))


if __name__ == '__main__':
    raise SystemExit(main())
