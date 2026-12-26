"""Prove the bundled crates, run their tests and check each program's stdout.

Uses Bazel and a compiler built from source, or, with --cargo-rattle, the downloaded compiler."""
import argparse
import json
from pathlib import Path
import platform
import re
import subprocess
import sys


def upstream_targets(catalog):
    """Use the pinned @rattle dependency so all targets share one proof cache."""
    builds, tests = [], []
    for lesson in json.loads(catalog.read_text(encoding="utf-8")):
        if not lesson.get("excerpt"):
            continue
        target = lesson["target"]
        if not re.fullmatch(r"//(?:tests/programs|library/std/tests|examples)/[a-z0-9_/]+:[a-z0-9_]+", target):
            sys.exit(f"Invalid excerpt target {target!r}")
        # Use the upstream test fixture for inputs, environment and exit codes.
        # Do not execute shell commands from the lesson text.
        if lesson["command"] == f"bazel test {target}_test":
            tests.append(f"@rattle{target}_test")
        elif lesson["command"] == f"bazel build {target}":
            builds.append(f"@rattle{target}")
        else:
            sys.exit(f"Unsupported excerpt command for {target}")
    if not (builds or tests):
        sys.exit(f"No excerpt targets in {catalog}")
    return builds, tests


def check_download(root, crates, programs):
    """Prove each crate with cargo-rattle and compare stdout. Tests need Bazel."""
    failed = []
    for path in crates:
        print(f"Proving {path.name}", flush=True)
        if subprocess.run(["cargo-rattle", "prove", "--quiet"], cwd=path).returncode:
            failed.append(path.name)
    for path, name in programs:
        if path.name not in failed and not check_output(root, path, path / "target/prove/bin" / name):
            failed.append(path.name)
    if failed:
        sys.exit("Unexpected results in " + ", ".join(failed))
    print(f"Proved {len(crates)} crates and compared stdout from {len(programs)} programs. "
          "No tests or upstream examples were run.")


def check_output(root, path, binary):
    expected = (path / "expected.txt").read_bytes()
    args = [binary]
    if path.name == "reading-files":
        args.append(root / "note.txt")
    try:
        result = subprocess.run(args, cwd=root, stdout=subprocess.PIPE,
                                stdin=subprocess.DEVNULL, timeout=30)
    except (OSError, subprocess.TimeoutExpired) as error:
        print(f"FAIL {path.name}: {error}")
        return False
    if result.returncode or expected != result.stdout:
        print(f"FAIL {path.name}: exit {result.returncode}, expected {expected!r}, got {result.stdout!r}")
        return False
    print(f"PASS {path.name}")
    return True


def x86_handler(entry):
    # ELF64, little endian, e_machine = EM_X86_64 at byte 18.
    config = entry.read_text()
    return config.startswith("enabled\n") and re.search(
        r"^offset 0\nmagic 7f454c460201[0-9a-f]{24}3e00", config, re.MULTILINE)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--include-upstream", type=Path, metavar="CATALOG", nargs="+", default=[],
                        help="also check the excerpt targets from the given lesson catalogs")
    parser.add_argument("--cargo-rattle", action="store_true",
                        help="use the downloaded compiler: proofs and program output only")
    args = parser.parse_args()
    if args.cargo_rattle and args.include_upstream:
        parser.error("upstream examples need Bazel")
    root = Path(__file__).resolve().parent
    if not (root / "MODULE.bazel").is_file():
        sys.exit("Run the copy in the extracted examples directory.")
    # An ARM Linux VM can run the x86-64 compiler and its output through
    # binfmt_misc. An enabled handler alone doesn't guarantee AVX2 support.
    handlers = Path("/proc/sys/fs/binfmt_misc")
    translated = platform.machine() == "aarch64" and any(
        x86_handler(entry)
        for entry in handlers.glob("*") if entry.name not in {"register", "status"}
    )
    if platform.system() != "Linux" or not (platform.machine() == "x86_64" or translated):
        sys.exit("The Rattle toolchain requires x86-64 Linux with AVX2.")
    if translated:
        print("Running x86-64 Linux programs through binfmt_misc.", flush=True)

    builds, tests, programs, crates = [], [], [], []
    for build in sorted(root.glob("*/BUILD.bazel")):
        path = build.parent
        if path.name.startswith("bazel-"):
            continue
        # The archive generator emits one main rule and optionally a test rule.
        text = build.read_text(encoding="utf-8")
        match = re.search(r'rattle_(library|binary)\(\s*name\s*=\s*"(\w+)"', text)
        if not match:
            sys.exit(f"Missing crate rule in {build}")
        kind, name = match.groups()
        builds.append(f"//{path.name}:{name}")
        crates.append(path)
        if kind == "binary":
            if not (path / "expected.txt").is_file():
                sys.exit(f"Missing expected.txt for {path.name}")
            programs.append((path, name))
        for test in re.findall(r'rattle_test\(\s*name\s*=\s*"(\w+)"', text):
            tests.append(f"//{path.name}:{test}")
    if not builds or not programs or not tests:
        sys.exit("The examples directory must contain crates, programs and tests.")
    if args.cargo_rattle:
        check_download(root, crates, programs)
        return

    upstream_builds, upstream_tests = ([], [])
    for catalog in args.include_upstream:
        extra_builds, extra_tests = upstream_targets(catalog)
        upstream_builds.extend(extra_builds)
        upstream_tests.extend(extra_tests)
    excerpts = len(upstream_builds) + len(upstream_tests)
    print(f"Checking {len(builds)} crates and {excerpts} upstream examples.", flush=True)

    # A library proof can use almost 8 GiB. Keep parallelism low on a standard
    # runner and let Rattle's own Bazel resource reservations throttle big steps.
    flags = ["--jobs=2", "--keep_going", "--sandbox_default_allow_network=false"]
    build = subprocess.run(["bazel", "build", *flags, *builds, *upstream_builds], cwd=root)
    test = subprocess.run(["bazel", "test", *flags, "--test_output=errors",
                           *tests, *upstream_tests], cwd=root)
    if build.returncode:
        # bazel-bin can still contain executables from an earlier build.
        sys.exit("The build failed. Skipping stdout checks to avoid running stale binaries.")
    failed = [p.name for p, name in programs
              if not check_output(root, p, root / "bazel-bin" / p.name / name)]
    if failed:
        sys.exit("Unexpected results in " + ", ".join(failed))
    if test.returncode:
        sys.exit("Bazel tests failed.")
    print(f"Passed {len(builds)} crates and {excerpts} upstream examples. "
          f"Compared stdout from {len(programs)} programs.")


if __name__ == "__main__":
    main()
