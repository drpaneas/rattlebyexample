#!/usr/bin/env bash
# Run in a clean Actions workspace with the pinned checkout at ./rattle.
set -euo pipefail

channel=$(sed -n 's/^channel = "\(.*\)"$/\1/p' rattle/antt/rust-toolchain.toml)
rustup toolchain install "$channel" --profile minimal \
  --component clippy,rustfmt --target x86_64-unknown-linux-musl
(cd rattle/rattle && ./bootstrap.sh)
