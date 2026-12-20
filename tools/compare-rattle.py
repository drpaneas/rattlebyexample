"""Run the eight midpoint edits for Binary search in Rattle from examples/."""
from difflib import unified_diff
from hashlib import sha256
from pathlib import Path
import shutil
import subprocess
import tempfile

# Only edit a temporary package. Keep the target name, dependencies, proofs
# and build flags the same in both runs. Build the original before each edit.
EDITS = [
    ('rust-bug', 'let sum = low.wrapping_add(high);\n    println!("{}", sum / 2);',
     'println!("{}", midpoint(low, high));'),
    ('missed-by-tests', 'assert_eq!(midpoint(10, 20), 15);',
     'assert_eq!(midpoint(10, 20), 15);\n    assert_eq!(midpoint(2_147_483_643, 2_147_483_653), 2_147_483_648);'),
    ('weak-contract', '    low\n}', '    high\n}'),
    ('weak-contract', 'ensures { (low ≤ result) × (result ≤ high) }',
     'ensures { result ≡ (low + high) / 2 }'),
    ('first-contract', 'low + (high - low) / 2', 'low / 2 + high / 2'),
    ('first-failure', 'let half = (high - low) / 2;\n    prove! { low + half ≤ high };\n    low + half',
     '(low + high) / 2'),
    ('source-to-silicon', '    low.midpoint(high) + 1', '    low.midpoint(high)'),
    ('source-to-silicon', '    ensures exact { result ≡ (low + high) / 2 + 1 }\n', ''),
]


def record(command):
    print('$', *command, flush=True)
    result = subprocess.run(command, stdin=subprocess.DEVNULL, capture_output=True, timeout=3600)
    print(f'exit {result.returncode}')
    for name, stream in [('stdout', result.stdout), ('stderr', result.stderr)]:
        if stream:
            print(name)
            print(stream.decode('utf-8', 'replace').rstrip('\n'))
    return result.returncode


def capture(slug, path):
    crate = slug.replace('-', '_')
    target = f'//{path.name}:{crate}'
    options = ['--jobs=2', '--sandbox_default_allow_network=false', '--color=no',
               '--curses=no', '--noshow_progress']
    if slug == 'missed-by-tests':
        return record(['bazel', 'test', '--test_output=all', '--nocache_test_results',
                       *options, target + '_test'])
    status = record(['bazel', 'build', *options, target])
    if status == 0 and (path / 'src/main.rt').exists():
        return record([f'bazel-bin/{path.name}/{crate}'])
    return status


def experiment(slug, old, new):
    original = Path(slug)
    with tempfile.TemporaryDirectory(prefix='probe-', dir='.') as folder:
        path = Path(folder)
        shutil.copytree(original, path, dirs_exist_ok=True)
        source = next((path / 'src').glob('*.rt'))
        code = source.read_text(encoding='utf-8')
        if code.count(old) != 1:
            raise ValueError(f'Could not locate a unique edit in {slug}')
        changed = code.replace(old, new)
        source.write_text(changed, encoding='utf-8')
        print(f'\n==== {slug} ====')
        print('SHA256', sha256(code.encode()).hexdigest())
        print('Original')
        if capture(slug, original):
            raise RuntimeError(f'The original {slug} failed. Skipping the edit.')
        print(''.join(unified_diff(code.splitlines(True), changed.splitlines(True),
                                   'original', 'changed')))
        # The edited version can fail to build, fail during execution, or
        # succeed under a weak contract. Preserve the actual diagnostics.
        capture(slug, path)


if __name__ == '__main__':
    if not Path('MODULE.bazel').is_file():
        raise SystemExit('Run this from the extracted examples directory.')
    for edit in EDITS:
        experiment(*edit)
