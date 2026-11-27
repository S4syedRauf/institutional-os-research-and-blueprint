#!/usr/bin/env python3
"""
snap.py — screenshot institution-os pages from the running dev server.
----------------------------------------------------------------------------
Spike source: spike-admin-ui-system scripts/dev/snap.py (same idea: seed the
customizer state in localStorage before load, then capture). Simplified for
institution-os: no reference comparison (our screens are not Spike replicas),
but every route can be captured in light, dark and RTL in one run.

Usage
  python3 scripts/snap.py                       # all routes, light+dark+rtl
  python3 scripts/snap.py --routes / /audit --modes dark
  python3 scripts/snap.py --click "button:has-text('Verify chain')" --routes /audit
Options
  --base   dev server (default http://127.0.0.1:5173)
  --out    output dir (default .cache/snaps)
  --width/--height viewport (default 1440 x 900)  --full-page
Requires: pip install playwright ; chromium at /usr/bin/chromium (or PW's own)
"""
import argparse
import json
import os
import shutil
from pathlib import Path

from playwright.sync_api import sync_playwright

STORAGE_KEY = 'institution-os:customizer:v1'  # src/config/theme.config.ts
ROUTES = ['/', '/org/structure', '/people', '/relationships', '/access', '/audit', '/auth/sign-in', '/attendance']
MODES = {
    'light': {'mode': 'light', 'direction': 'ltr'},
    'dark': {'mode': 'dark', 'direction': 'ltr'},
    'rtl': {'mode': 'light', 'direction': 'rtl'},
}


def slug(route: str) -> str:
    return 'root' if route == '/' else route.strip('/').replace('/', '-')


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', default='http://127.0.0.1:5173')
    ap.add_argument('--out', default='.cache/snaps')
    ap.add_argument('--routes', nargs='*', default=ROUTES)
    ap.add_argument('--modes', nargs='*', default=list(MODES))
    ap.add_argument('--width', type=int, default=1440)
    ap.add_argument('--height', type=int, default=900)
    ap.add_argument('--click', action='append', default=[])
    ap.add_argument('--wait', type=int, default=900)
    ap.add_argument('--full-page', action='store_true')
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    exe = shutil.which('chromium') or shutil.which('chromium-browser')
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=exe, args=['--no-sandbox']) if exe else p.chromium.launch()
        for mode in a.modes:
            ctx = browser.new_context(viewport={'width': a.width, 'height': a.height}, device_scale_factor=1)
            extra = json.dumps(MODES[mode])
            ctx.add_init_script(
                f"""(() => {{
                  const k = {json.dumps(STORAGE_KEY)};
                  const cur = JSON.parse(localStorage.getItem(k) || '{{}}');
                  localStorage.setItem(k, JSON.stringify(Object.assign(cur, {extra})));
                  sessionStorage.setItem('institution-os:welcome-shown', '1');
                }})();"""
            )
            page = ctx.new_page()
            errors: list[str] = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            for route in a.routes:
                page.goto(a.base + route, wait_until='networkidle')
                for sel in a.click:
                    page.click(sel)
                page.wait_for_timeout(a.wait)
                path = out / f'{slug(route)}-{mode}.png'
                page.screenshot(path=str(path), full_page=a.full_page)
                print(f'{path}  errors={len(errors)}')
            for e in errors:
                print('  console/page error:', e[:300])
            ctx.close()
        browser.close()


if __name__ == '__main__':
    os.environ.setdefault('PLAYWRIGHT_BROWSERS_PATH', os.environ.get('PLAYWRIGHT_BROWSERS_PATH', ''))
    main()
