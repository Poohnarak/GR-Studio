#!/bin/sh
# Build GRKit's browser engine with the exact workspace Rust and wasm-bindgen versions.
set -eu
ROOT="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
cd "$ROOT"
export PATH="$HOME/.cargo/bin:$PATH"
if ! command -v rustup >/dev/null 2>&1; then
  echo "Installing rustup for the pinned workspace toolchain..."
  curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y --default-toolchain none
  . "$HOME/.cargo/env"
  export PATH="$HOME/.cargo/bin:$PATH"
fi
rustup toolchain install
rustup target add wasm32-unknown-unknown
expected="wasm-bindgen 0.2.128"
if ! command -v wasm-bindgen >/dev/null 2>&1 || [ "$(wasm-bindgen --version)" != "$expected" ]; then
  if [ "$(uname -s)" = Linux ] && [ "$(uname -m)" = x86_64 ]; then
    version=0.2.128
    sha256=b51f0208fdff83515a787bd8ab9ac5865ed84dabb66d0c709957bb59793c645f
    archive="wasm-bindgen-$version-x86_64-unknown-linux-musl"
    temp="${TMPDIR:-/tmp}/gr-studio-wasm-bindgen"
    mkdir -p "$temp"
    curl --fail --location --silent --show-error --retry 3 -o "$temp/$archive.tar.gz" "https://github.com/wasm-bindgen/wasm-bindgen/releases/download/$version/$archive.tar.gz"
    echo "$sha256  $temp/$archive.tar.gz" | sha256sum --check --strict
    tar -xzf "$temp/$archive.tar.gz" -C "$temp"
    install -m 0755 "$temp/$archive/wasm-bindgen" "$HOME/.cargo/bin/wasm-bindgen"
  else
    cargo install wasm-bindgen-cli --version 0.2.128 --locked
  fi
fi
cargo build -p grkit-wasm --target wasm32-unknown-unknown --release --locked
mkdir -p studio/src/wasm
if [ ! -f studio/src/wasm/grkit_wasm.js ] || [ target/wasm32-unknown-unknown/release/grkit_wasm.wasm -nt studio/src/wasm/grkit_wasm.js ]; then
  wasm-bindgen --target web --out-dir studio/src/wasm target/wasm32-unknown-unknown/release/grkit_wasm.wasm
fi
