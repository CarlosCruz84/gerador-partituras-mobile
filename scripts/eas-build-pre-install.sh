#!/usr/bin/env bash
set -euo pipefail

sdk_root="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
if [[ -z "$sdk_root" ]]; then
  echo "ANDROID_HOME or ANDROID_SDK_ROOT must be set to install CMake." >&2
  exit 1
fi

sdkmanager="$(command -v sdkmanager || true)"
if [[ -z "$sdkmanager" ]]; then
  sdkmanager="$sdk_root/cmdline-tools/latest/bin/sdkmanager"
fi
if [[ ! -x "$sdkmanager" ]]; then
  echo "Android SDK manager not found at: $sdkmanager" >&2
  exit 1
fi

"$sdkmanager" --install "cmake;3.31.6" --sdk_root="$sdk_root"
