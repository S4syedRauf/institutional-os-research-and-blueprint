#!/usr/bin/env bash
# ============================================================================
#  sync-spike-core.sh — copy the "Spike Admin UI System" core into apps/web
# ============================================================================
#  Source of truth for every screen: https://github.com/ssrauf/spike-admin-ui-system
#  ONLY the Spike Admin group is taken. Explicitly EXCLUDED (other groups):
#    src/modules/materialm/          (second design system: Materialm port)
#    src/modules/hugeicons-animated/ (source-pulled animated icons)
#    src/modules/extras/             (ThemeRevealToggle demo)
#    src/components/animated/        (ThemeRevealToggle component)
#    src/lib/                        (shadcn `cn` helper, used only by Hugeicons)
#    vendor/                         (Materialm + Hugeicons upstream sources)
#  Spike's own demo modules (dashboards, invoice, …) are NOT copied wholesale:
#  institution-os pages live in src/modules/<ios-*> and reuse the core blocks;
#  where a Spike module pattern is reused it is copied into the ios module with
#  a "Spike source:" line in the file header (see SPIKE-PROVENANCE.md).
#  Raster images cropped from the commercial template screenshots are NOT
#  copied (Spike README: "replace them with your own brand art before any
#  public use"); ImageSlot renders a sized placeholder instead.
#
#  Usage:  scripts/sync-spike-core.sh /path/to/spike-admin-ui-system
#  After a sync, re-apply the local adaptations with scripts/adapt-spike-core.py
#  (listed in SPIKE-PROVENANCE.md §3), then run typecheck, lint, test and build.
# ----------------------------------------------------------------------------
set -euo pipefail
SRC="${1:?path to a spike-admin-ui-system checkout}"
DEST="$(cd "$(dirname "$0")/.." && pwd)"

[ -f "$SRC/AGENT_GUIDE.md" ] || { echo "not a Spike checkout: $SRC" >&2; exit 1; }
COMMIT="$(git -C "$SRC" rev-parse HEAD)"

# Core source tree (everything under src/ except modules, lib, animated).
( cd "$SRC/src" && find . -type f \
    ! -path './modules/*' ! -path './lib/*' ! -path './components/animated/*' \
    -print0 ) | while IFS= read -r -d '' f; do
  install -D -m 0644 "$SRC/src/$f" "$DEST/src/$f"
done

# Build tooling (Vite + TS + ESLint + Solar subset bundler) and offline flags.
for f in index.html vite.config.ts tsconfig.json tsconfig.app.json tsconfig.node.json \
         eslint.config.js .prettierrc .editorconfig scripts/build-solar-subset.mjs \
         public/images/flags/en.svg public/images/flags/zh.svg \
         public/images/flags/fr.svg public/images/flags/ar.svg; do
  [ -f "$SRC/$f" ] && install -D -m 0644 "$SRC/$f" "$DEST/$f"
done

echo "$COMMIT" > "$DEST/SPIKE_COMMIT"
echo "Synced Spike Admin core @ $COMMIT into $DEST"
