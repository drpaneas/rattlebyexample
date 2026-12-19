"""Reproduce the recorded comparisons from the extracted examples directory."""
import argparse
import difflib
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parent
RATTLE = ROOT.parent / 'rattle' / 'rattle'
FLAGS = ['--jobs=2', '--sandbox_default_allow_network=false', '--color=no',
         '--curses=no', '--noshow_progress', '--show_result=0']


def sha(data):
    return hashlib.sha256(data).hexdigest()


def replace_once(text, before, after):
    """The displayed fragment is dedented. Restore its original indentation."""
    candidates = []
    for indent in ['', '    ', '        ', '            ']:
        old = before.replace('\n', '\n' + indent)
        if old in text:
            candidates.append((old, after.replace('\n', '\n' + indent)))
        if '\n' not in before:
            break
    if len(candidates) != 1 or text.count(candidates[0][0]) != 1:
        raise ValueError(f'Expected a unique match for {before!r}')
    changed = text.replace(*candidates[0])
    if text == changed:
        raise ValueError('The edit must change the file')
    return changed


def call(args):
    result = subprocess.run(args, cwd=ROOT, stdin=subprocess.DEVNULL,
                            capture_output=True, timeout=3600, encoding='utf8')
    return dict(command=args, status=result.returncode, stdout=result.stdout, stderr=result.stderr)


def check(label, edit):
    action = ['test', '--test_output=all', '--nocache_test_results'] if edit.get('test') else ['build']
    checks = [call(['bazel', *action, *FLAGS, label])]
    if edit.get('run') and checks[0]['status'] == 0:
        checks.append(call(['bazel-bin/' + label.removeprefix('//').replace(':', '/')]))
    return checks


def copy_crate(source, dest, target):
    # Dereference the vec example's symlink. Never write through to the original.
    for name in ['src', 'specs', 'proofs', 'output', 'BUILD.bazel']:
        item = source / name
        if item.is_dir():
            shutil.copytree(item, dest / name, symlinks=False)
        elif item.is_file():
            shutil.copyfile(item, dest / name)
    if target == '@rattle//examples/exprc:exprc':
        # The logic is private to exprc. Its public-to-subpackages target can
        # be reused directly from the scratch package, including its cache.
        path = dest / 'BUILD.bazel'
        rule = path.read_text().split('\nrattle_library(\n', 1)[1]
        path.write_text('load("//bazel:rules.bzl", "rattle_library")\n\nrattle_library(\n'
                        + rule.replace('":with_x86"', '"//examples/exprc:with_x86"'))


def experiment(edit):
    target = edit['target']
    repo, label = target.split('//')
    package, name = label.split(':')
    if repo not in ('', '@rattle') or not re.fullmatch(r'[a-z0-9_-]+(?:/[a-z0-9_-]+)*:[a-z0-9_]+', label):
        raise ValueError('Invalid tutorial target')
    if repo and edit.get('run'):
        raise ValueError('Only tutorial binaries can be executed directly')
    if not re.fullmatch(r'(src|proofs|specs)/[a-zA-Z0-9_]+\.(rt|antt)', edit['file']):
        raise ValueError('Invalid tutorial path')
    base = RATTLE if repo else ROOT
    source = base / package
    raw = (source / edit['file']).read_bytes()
    text = raw.decode()
    original = replace_once(text, *edit['prepare']) if 'prepare' in edit else text
    changed = replace_once(original, edit['before'], edit['after'])
    result = dict(fingerprint=edit['fingerprint'], source=sha(raw),
                  control=sha(original.encode()), edited=sha(changed.encode()))
    # Keep upstream probes in a subpackage for Bazel visibility, including zlib.
    with tempfile.TemporaryDirectory(dir=source if repo else ROOT, prefix='probe-') as tmp:
        dest = Path(tmp)
        copy_crate(source, dest, target)
        path = dest / edit['file']
        scratch = f'{repo}//{dest.relative_to(base)}:{name}'
        if edit.get('test'):
            target += '_test'
            scratch += '_test'
        result['package'] = dest.name
        result['baseline'] = check(target, edit)
        if any(c['status'] for c in result['baseline']):
            return result
        if 'prepare' in edit or target == '@rattle//examples/exprc:exprc':
            path.write_text(original)
            result['prepared'] = check(scratch, edit)
            if any(c['status'] for c in result['prepared']):
                return result
        path.write_text(changed)
        result['patch'] = ''.join(difflib.unified_diff(
            original.splitlines(True), changed.splitlines(True), edit['file'], edit['file']))
        result['probe'] = check(scratch, edit)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cases', nargs='*', help='Edit names. Default to every edit.')
    parser.add_argument('--out', type=Path, default=ROOT / 'edit-runs')
    parser.add_argument('--list', action='store_true', help='List edits without building.')
    args = parser.parse_args()
    manifest = json.loads((ROOT / 'edits.json').read_text())
    if args.list:
        for key, edit in manifest.items():
            print(f"{key:24} {edit['target']}  {edit['file']}")
        return
    compiler = sha((RATTLE / 'build/rattle').read_bytes())
    args.out.mkdir(exist_ok=True, parents=True)
    incomplete = []
    for key in args.cases or manifest:
        if key not in manifest or not re.fullmatch('[a-z0-9-]+', key):
            raise SystemExit(f'Unknown edit {key!r}')
        print(f'Checking {key}', flush=True)
        result = experiment(manifest[key])
        result['compiler'] = compiler
        (args.out / (key + '.json')).write_text(json.dumps(result, indent=2, ensure_ascii=False) + '\n')
        if 'probe' not in result:
            print('Original or control failed. Skipping edit.', flush=True)
            incomplete.append(key)
            continue
        command = result['probe'][-1]
        print(key, 'edited command status', command['status'], flush=True)
        if args.cases:
            print(command['stdout'], command['stderr'], sep='', flush=True)
    if incomplete:
        raise SystemExit('Failed controls: ' + ', '.join(incomplete))


if __name__ == '__main__':
    main()
