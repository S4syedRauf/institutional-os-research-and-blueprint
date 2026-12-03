#!/usr/bin/env python3
"""Current-task diagnostic batch only. No CI reruns, repairs or concurrent fixture writers."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
from datetime import datetime, timezone

ROOT = Path('/home/ubuntu/newrepo/platform')
BASE = Path('/home/ubuntu/institutionos-review/b0-f02')
parser = argparse.ArgumentParser()
parser.add_argument('--start', type=int, default=1)
parser.add_argument('--runs', type=int, default=5)
parser.add_argument('--mismatches', type=int, default=1)
parser.add_argument('--full', action='store_true')
args = parser.parse_args()
source_paths = [ROOT / 'scripts/restore-drill-check.ts', ROOT / 'scripts/restore-probe-diagnostics.ts', ROOT / 'scripts/restore-probe-diagnostics.test.ts', ROOT / 'scripts/drill-seed.ts', ROOT / 'db/test/restore-drill.test.ts']
source_hashes = {str(p.relative_to(ROOT)): hashlib.sha256(p.read_bytes()).hexdigest() for p in source_paths}
found = []
summary = []
for i in range(args.start, args.start + args.runs):
    run = BASE / f'reproduction-{i:02d}'
    run.mkdir(exist_ok=False)
    if any(hashlib.sha256(p.read_bytes()).hexdigest() != source_hashes[str(p.relative_to(ROOT))] for p in source_paths):
        raise RuntimeError('Diagnostic source changed inside a serial reproduction batch')
    env = dict(os.environ, IOS_RESTORE_DIAGNOSTICS_DIR=str(run))
    command = ['pnpm', 'exec', 'vitest', 'run']
    if not args.full:
        command += ['db/test/restore-drill.test.ts']
    command += ['--reporter=verbose', '--reporter=json', f'--outputFile.json={run / "root.json"}']
    commands = [command]
    if args.full:
        commands.append(['pnpm', '--filter', '@ios/web', 'exec', 'vitest', 'run', '--reporter=verbose', '--reporter=json', f'--outputFile.json={run / "web.json"}'])
    print(f'RUN {i:02d} START full={args.full} {datetime.now(timezone.utc).isoformat()}', flush=True)
    exits = []
    for index, command in enumerate(commands):
        with (run / ('command.log' if index == 0 else 'web-command.log')).open('w') as log:
            result = subprocess.run(command, cwd=ROOT, env=env, stdout=log, stderr=subprocess.STDOUT, timeout=900)
        exits.append(result.returncode)
        print(f'RUN {i:02d} COMMAND {index + 1} exit={result.returncode}', flush=True)
    mismatches = []
    for path in sorted(run.glob('*-probe.json')):
        capture = json.loads(path.read_text())
        visible = int(capture['originalVisibleLatest'].get('seq') or 0)
        if visible != capture['expectedNextSeq']:
            triple = [capture['manifestHeadSeq'], capture['authoritativeCommittedPreProbe']['perTenant'][capture['tenantId']]['maxSeq'], capture['expectedNextSeq']]
            item = {'capture': str(path), 'manifest_restored_expectation': triple, 'original_visible_seq': visible,
                    'returned_seq': capture['probeInsert']['returnedSeq'], 'scratch': capture['scratchDatabase']}
            mismatches.append(item)
            found.append(item)
            print('GENUINE MISMATCH ' + json.dumps(item), flush=True)
    item = {'run': i, 'full_suite': args.full, 'exits': exits, 'mismatches': mismatches,
            'source_sha256': source_hashes, 'commands': commands}
    (run / 'execution.json').write_text(json.dumps(item, indent=2) + '\n')
    summary.append(item)
    print(f'RUN {i:02d} END exits={exits} mismatches={len(mismatches)}', flush=True)
    (BASE / f'batch-{args.start:02d}-summary.json').write_text(json.dumps(summary, indent=2) + '\n')
    if len(found) >= args.mismatches:
        break
print('BATCH COMPLETE ' + json.dumps({'runs': len(summary), 'genuine_mismatches': len(found)}), flush=True)
