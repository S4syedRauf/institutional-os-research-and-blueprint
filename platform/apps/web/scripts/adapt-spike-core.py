#!/usr/bin/env python3
"""
adapt-spike-core.py — apply institution-os adaptations to the vendored Spike core.

Every edit is an exact string replacement and FAILS if the anchor text is not
found, so a future `sync-spike-core.sh` followed by this script either
reproduces the same app or stops at the first drifted file. Each edit follows
the Spike "Make it yours" table (README.md) and AGENT_GUIDE "Change the brand".
Files replaced wholesale (MenuItems, header data, routes, registry) are owned by
institution-os and listed in SPIKE-PROVENANCE.md instead.
Usage: python3 scripts/adapt-spike-core.py   (run from apps/web)
"""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent.parent

EDITS = [
    # Brand, storage key and first-load defaults (Spike: "Make it yours").
    ("src/config/theme.config.ts", "export const STORAGE_KEY = 'spike-ui-system:customizer:v1';",
     "export const STORAGE_KEY = 'institution-os:customizer:v1';"),
    ("src/config/theme.config.ts", "  showImageSpecs: true,\n};", "  showImageSpecs: false,\n};"),
    ("src/config/theme.config.ts", """  name: 'Spike Admin', //          [brand] product name next to the logo
  shortName: 'Spike',
  supportEmail: 'info@spike.com',""", """  name: 'Institution OS', //       [brand] codename until the naming gate (blueprint v3 §2)
  shortName: 'Institution OS',
  supportEmail: 'support@institution-os.example',"""),
    ("src/config/theme.config.ts", """    firstName: 'Mike',
    fullName: 'Mike Nielsen',
    role: 'Admin',
    email: 'info@spike.com',""", """    firstName: 'Asha',
    fullName: 'Asha Rao',
    role: 'Group Admin',
    email: 'asha.rao@sunrise.example',"""),
    # Document titles follow BRAND instead of the literal template name.
    ("src/components/shared/index.tsx", "import { Link as RouterLink } from 'react-router';",
     "import { Link as RouterLink } from 'react-router';\nimport { BRAND } from '@/config/theme.config';"),
    ("src/components/shared/index.tsx", "document.title = `${title} | Spike Admin UI System`;",
     "document.title = `${title} | ${BRAND.name}`;"),
    ("src/routes/Router.tsx", "import { lazyPage } from './lazyPage';",
     "import { BRAND } from '@/config/theme.config';\nimport { lazyPage } from './lazyPage';"),
    ("src/routes/Router.tsx", "document.title = `${title} | Spike Admin UI System`;",
     "document.title = `${title} | ${BRAND.name}`;"),
    # Logo mark: own mark, same props contract as SpikeLogoMark (AGENT_GUIDE "Change the brand").
    ("src/icons/index.ts", "export { default as SpikeLogoMark } from './custom/SpikeLogoMark';",
     "export { default as SpikeLogoMark } from './custom/SpikeLogoMark';\nexport { default as IosLogoMark } from './custom/IosLogoMark';"),
    ("src/layouts/full/shared/logo/Logo.tsx", "import { SpikeLogoMark } from '@/icons';", "import { IosLogoMark } from '@/icons';"),
    ("src/layouts/full/shared/logo/Logo.tsx", "    <SpikeLogoMark size={32} />", "    <IosLogoMark size={32} />"),
    # Welcome toast: honest copy about demo data.
    ("src/layouts/full/shared/welcome/WelcomeSnackbar.tsx", "const SESSION_KEY = 'spike-ui-system:welcome-shown';",
     "const SESSION_KEY = 'institution-os:welcome-shown';"),
    ("src/layouts/full/shared/welcome/WelcomeSnackbar.tsx", "color: 'inherit' }}>Easy to customize the Template!!!</Typography>",
     "color: 'inherit' }}>Demo tenant: data is illustrative until the API is connected.</Typography>"),
    # Header: an institution console has no shopping cart (component kept, not rendered).
    ("src/layouts/full/vertical/header/Header.tsx", "import Cart from './Cart';\n", ""),
    ("src/layouts/full/vertical/header/Header.tsx", "        <Cart />\n", ""),
    # Sign-out goes to the institution sign-in page.
    ("src/layouts/full/vertical/header/Profile.tsx", 'to="/auth/auth1/login"', 'to="/auth/sign-in"'),
    # Placeholder copy for menu entries that are planned but not built yet.
    ("src/pages/NotCaptured.tsx", """              This page is in the navigation of the reference UI but was not included in the screenshot set, so no
              pixel-exact replica exists yet. Use the shared components (ParentCard, DashboardCard, BlankCard …) to
              build it inside a module under <code>src/modules/</code>.""",
     """              This screen is on the roadmap but has not been built yet. It will be delivered in its gate
              (see platform/spec/capability-map.md) using the same Spike Admin building blocks."""),
    ("src/pages/NotCaptured.tsx", "              Back to Dashboard", "              Back to Overview"),
    # HTML shell.
    ("index.html", '<meta name="description" content="Spike Admin UI System — personal design system and component reference." />',
     '<meta name="description" content="Institution OS — open-source operating system for schools, colleges and universities." />'),
    ("index.html", "<title>Spike Admin UI System</title>", "<title>Institution OS</title>"),
    # The Spike `leaf` helper is only used by the demo menu; strict TS flags it once unused.
    ("src/layouts/full/vertical/sidebar/MenuItems.ts", "/* Helper for leaf children (rendered with a small dot instead of an icon). */\nconst leaf = (id: string, title: string, href: string): NavItemDef => ({ id, title, href });\n\n", ""),
    # Notifications footer goes to the audit ledger.
    ("src/layouts/full/vertical/header/Notifications.tsx", 'to="/apps/email"', 'to="/audit"'),
    # Shell avatars: original initial-SVGs instead of template crops.
    ("src/assets/shellImages.ts", "  src: `/images/shell/${id.split('.').slice(1).join('-')}.png`,",
     "  src: `/images/shell/${id.split('.').slice(1).join('-')}.svg`,"),
    ("src/assets/shellImages.ts", "  suggestedPath: `public/images/shell/${id.split('.').slice(1).join('-')}.png`,",
     "  suggestedPath: `public/images/shell/${id.split('.').slice(1).join('-')}.svg`,"),
    ("src/assets/shellImages.ts", "'Signed-in user (Mike Nielsen) — 3D character with cap and glasses'", "'Signed-in user (Asha Rao) — initials avatar'"),
    # Lint: Spike @9d6b5f2 itself fails react-hooks v7 `refs` / `set-state-in-effect` in two
    # vendored shell files (same plugin version upstream). Keep those files verbatim and the
    # rules strict everywhere else: downgrade to warnings for exactly these two files.
    # Recorded in SPIKE-PROVENANCE.md "Upstream debt"; remove once fixed upstream.
    ("eslint.config.js", """      'react-refresh/only-export-components': 'off',
    },
  },
);""", """      'react-refresh/only-export-components': 'off',
    },
  },
  {
    // institution-os: upstream Spike debt (see SPIKE-PROVENANCE.md "Upstream debt").
    files: ['src/layouts/full/horizontal/HorizontalNav.tsx', 'src/layouts/full/vertical/sidebar/NavItems.tsx'],
    rules: { 'react-hooks/refs': 'warn', 'react-hooks/set-state-in-effect': 'warn' },
  },
);"""),
    # Vite: pre-bundle only the libraries institution-os installs.
    ("vite.config.ts", "    include: [\n      'apexcharts',\n      'react-apexcharts',\n      '@mui/x-charts',\n      '@mui/x-tree-view',\n      '@mui/x-date-pickers',\n      '@mui/x-date-pickers/AdapterDayjs',\n      '@mui/lab',\n      'dayjs',\n      '@tanstack/react-table',\n      'react-big-calendar',\n      '@tiptap/react',\n      '@tiptap/starter-kit',\n      '@dnd-kit/core',\n      '@dnd-kit/sortable',\n      '@dnd-kit/utilities',\n      'formik',\n      'yup',\n      'jsvectormap',\n      'simplebar-react',\n    ],", "    // institution-os: only libraries this app installs (Spike's demo-only libs removed).\n    include: [\n      'apexcharts',\n      'react-apexcharts',\n      '@mui/x-tree-view',\n      '@mui/x-date-pickers',\n      '@mui/x-date-pickers/AdapterDayjs',\n      'dayjs',\n      '@tanstack/react-table',\n      'simplebar-react',\n    ],"),
    # App: one PlatformApi for every page (demo or live adapter, chosen by src/data-access/select.ts).
    ("src/App.tsx", "import { router } from '@/routes/Router';",
     "import { router } from '@/routes/Router';\nimport { ApiProvider } from '@/data-access/api';\nimport { createConfiguredApi } from '@/data-access/select';"),
    ("src/App.tsx", "const App = () => (",
     "/* institution-os: live adapter when VITE_API_URL is set, demo adapter otherwise (src/data-access/select.ts). */\nconst api = createConfiguredApi();\nconst App = () => ("),
    ("src/App.tsx", "      <RouterProvider router={router} />",
     "      <ApiProvider api={api}>\n        <RouterProvider router={router} />\n      </ApiProvider>"),
]

# institution-os modules wired into the Spike registries (order = route priority).
IOS_MODULES = ["ios-overview", "ios-org", "ios-people", "ios-access", "ios-audit", "ios-auth"]
def _camel(m: str) -> str:
    parts = m.split("-")
    return parts[0] + "".join(x.capitalize() for x in parts[1:])
IOS_ROUTE_IMPORTS = "".join(f"import {_camel(m)}Routes from '@/modules/{m}/routes';\n" for m in IOS_MODULES)
IOS_ROUTE_SPREAD = "".join(f"  ...{_camel(m)}Routes,\n" for m in IOS_MODULES)
IOS_IMAGE_IMPORTS = "".join(f"import {_camel(m)}Images from '@/modules/{m}/images';\n" for m in IOS_MODULES)
IOS_IMAGE_SPREAD = "".join(f"  ...{_camel(m)}Images,\n" for m in IOS_MODULES)

# Block edits: replace everything from START up to (not including) END.
BLOCKS = [
    ("src/layouts/full/vertical/sidebar/MenuItems.ts", "const MenuItems: MenuEntry[] = [", "export default MenuItems;",
     "/* institution-os: the menu content lives in src/config/navigation.ts. */\nconst MenuItems: MenuEntry[] = IOS_MENU;\n"),
    ("src/layouts/full/vertical/header/data.ts", "export const NOTIFICATIONS: NotificationItem[] = [", "/* ── Profile dropdown links",
     "/* institution-os: content lives in src/config/header.ts. */\nexport const NOTIFICATIONS: NotificationItem[] = IOS_NOTIFICATIONS;\n"),
    ("src/layouts/full/vertical/header/data.ts", "export const PROFILE_LINKS: ProfileLink[] = [", "/* ── Languages",
     "export const PROFILE_LINKS: ProfileLink[] = IOS_PROFILE_LINKS;\n"),
    # Registries: only institution-os modules (Spike demo modules are not shipped).
    ("src/routes/moduleRoutes.ts", "import dashboardsRoutes from '@/modules/dashboards/routes';", "export const moduleRoutes: AppRoute[] = [",
     "/* institution-os modules (Spike demo modules are not shipped; see SPIKE-PROVENANCE.md). */\n" + IOS_ROUTE_IMPORTS),
    ("src/routes/moduleRoutes.ts", "export const moduleRoutes: AppRoute[] = [\n  ...dashboardsRoutes,", "];",
     "export const moduleRoutes: AppRoute[] = [\n" + IOS_ROUTE_SPREAD),
    ("src/assets/imageRegistry.ts", "import dashboardsImages from '@/modules/dashboards/images';", "export const ALL_IMAGE_SPECS: ImageSpec[] = [",
     "/* institution-os modules (Spike demo modules are not shipped; see SPIKE-PROVENANCE.md). */\n" + IOS_IMAGE_IMPORTS),
    ("src/assets/imageRegistry.ts", "export const ALL_IMAGE_SPECS: ImageSpec[] = [\n  ...shellImages,\n  ...dashboardsImages,", "];",
     "export const ALL_IMAGE_SPECS: ImageSpec[] = [\n  ...shellImages,\n" + IOS_IMAGE_SPREAD),
]
IMPORTS = [
    ("src/layouts/full/vertical/sidebar/MenuItems.ts", "export type NavColor =", "import { IOS_MENU } from '@/config/navigation';\n"),
    ("src/layouts/full/vertical/header/data.ts", "import type { LanguageCode }", "import { IOS_NOTIFICATIONS, IOS_PROFILE_LINKS } from '@/config/header';\n"),
]

def main() -> int:
    failed = 0
    for rel, old, new in EDITS:
        p = ROOT / rel
        text = p.read_text()
        # Already applied? Three cases keep re-runs idempotent:
        #   new ⊇ old (insertion)  → applied when `new` is present;
        #   new == "" (removal)    → applied when `old` is gone;
        #   otherwise (rewrite)    → applied when `old` is gone and `new` present.
        if old in new:
            already = new in text
        else:
            already = old not in text and (new == "" or new in text)
        if already:
            continue
        if text.count(old) != 1:
            print(f"ANCHOR NOT FOUND ONCE: {rel}: {old[:60]!r}", file=sys.stderr)
            failed += 1
            continue
        p.write_text(text.replace(old, new))
    for rel, start, end, new in BLOCKS:
        p = ROOT / rel
        text = p.read_text()
        if new in text:
            continue
        i, j = text.find(start), text.find(end, text.find(start) + 1)
        if i < 0 or j < 0:
            print(f"BLOCK NOT FOUND: {rel}: {start[:50]!r}", file=sys.stderr)
            failed += 1
            continue
        p.write_text(text[:i] + new + ("\n" if not new.endswith("\n\n") else "") + text[j:])
    for rel, anchor, line in IMPORTS:
        p = ROOT / rel
        text = p.read_text()
        if line in text:
            continue
        if text.count(anchor) != 1:
            print(f"IMPORT ANCHOR NOT FOUND: {rel}", file=sys.stderr)
            failed += 1
            continue
        p.write_text(text.replace(anchor, line + anchor, 1))
    total = len(EDITS) + len(BLOCKS) + len(IMPORTS)
    print(f"{total - failed}/{total} edits applied or already present")
    return 1 if failed else 0

if __name__ == "__main__":
    sys.exit(main())
