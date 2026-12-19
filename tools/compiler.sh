#!/usr/bin/env bash
# Run in a clean Actions workspace with the pinned checkout at ./rattle.
set -euo pipefail

release=https://github.com/sujayakar/rattle/releases/download/toolchain
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
download() {
  curl -fsSL --retry 3 "$release/$1" -o "$temp/$1"
}

# The rolling release can move past our revision. Only take an exact match.
if download REVISION && [[ $(<"$temp/REVISION") == "$(git -C rattle rev-parse HEAD)" ]]; then
  download INPUTS
  [[ $(<"$temp/INPUTS") == "$(rattle/docker/toolchain/inputs-hash rattle)" ]]
  download rattle.sha256
  download rattle
  checksum=$(cut -d' ' -f1 "$temp/rattle.sha256")
  [[ $checksum =~ ^[0-9a-f]{64}$ ]]
  echo "$checksum  $temp/rattle" | sha256sum --check --strict
  install -Dm755 "$temp/rattle" rattle/rattle/build/rattle
else
  echo "No matching release. Building the pinned compiler from AnTT."
  channel=$(sed -n 's/^channel = "\(.*\)"$/\1/p' rattle/antt/rust-toolchain.toml)
  rustup toolchain install "$channel" --profile minimal \
    --component clippy,rustfmt --target x86_64-unknown-linux-musl
  (cd rattle/rattle && ./bootstrap.sh)
fi
