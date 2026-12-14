#!/usr/bin/env bash
set -euo pipefail
# Run phone flows against the Expo entry point and the isolated test services.
repo=$(cd "$(dirname "$0")/../.." && pwd)
cd "$repo"
artifacts=${NATIVE_ARTIFACTS:-"$repo/.expo/iphone-11"}
mkdir -p "$artifacts"
scratch=$(mktemp -d)
device=''
metro=''
video=''
stop_video() {
  if [[ -n "$video" ]]; then
    kill -INT "$video" 2>/dev/null || true
    wait "$video" 2>/dev/null || true
    video=''
  fi
}
cleanup() {
  status=$?
  stop_video
  if [[ $status -ne 0 && -f "$artifacts/metro.log" ]]; then tail -35 "$artifacts/metro.log"; fi
  if [[ $status -ne 0 && -n "$device" ]]; then xcrun simctl io "$device" screenshot "$artifacts/failure.png" >/dev/null 2>&1 || true; fi
  if [[ -n "$metro" ]]; then kill "$metro" 2>/dev/null || true; fi
  if [[ -n "$device" ]]; then xcrun simctl delete "$device" || true; fi
  rm -rf "$scratch"
}
trap cleanup EXIT
CI=1 RAYON_NUM_THREADS=1 EXPO_OFFLINE=1 EXPO_NO_TELEMETRY=1 npx --no-install expo start --go --localhost --port 8081 --no-dev --minify --max-workers 2 > "$artifacts/metro.log" 2>&1 &
metro=$!
for ((i=0;i<180;i++)); do
  kill -0 "$metro" 2>/dev/null || break
  if curl -fsS http://127.0.0.1:8081/status 2>/dev/null | grep -q 'packager-status:running'; then break; fi
  sleep 1
done
curl -fsS -H 'accept: application/expo+json' -H 'Expo-Platform: ios' http://127.0.0.1:8081/ > "$scratch/manifest.json"
bundle=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["launchAsset"]["url"])' "$scratch/manifest.json")
curl --max-time 600 -fsS "$bundle" -o /dev/null
runtimes=$(xcrun simctl list runtimes -j | python3 -c 'import json, sys
rs=[r for r in json.load(sys.stdin)["runtimes"] if r["isAvailable"] and ".iOS-" in r["identifier"] and int(r["version"].split(".")[0]) >= 18]
for r in sorted(rs,key=lambda r:tuple(map(int,r["version"].split(".")))): print(r["identifier"])')
for runtime in $runtimes; do
  if device=$(xcrun simctl create 'Ocean iPhone 11' com.apple.CoreSimulator.SimDeviceType.iPhone-11 "$runtime"); then break; fi
done
test -n "$device" || { echo "Install an iOS simulator runtime compatible with iPhone 11."; exit 1; }
xcrun simctl boot "$device"
xcrun simctl bootstatus "$device" -b
curl --retry 3 -fsSL https://github.com/expo/expo-go-releases/releases/download/Expo-Go-58.0.7/Expo-Go-58.0.7.tar.gz -o "$scratch/expo.tgz"
(cd "$scratch" && echo '17ab20f856c72690a750e79826ab5c90550a1441b1d1d67db6cd252af979b903  expo.tgz' | shasum -a 256 -c -)
app="$scratch/Expo-Go.app"
mkdir -p "$app"
tar xzf "$scratch/expo.tgz" -C "$app"
test -f "$app/Info.plist"
xcrun simctl install "$device" "$app"
xcrun simctl addmedia "$device" "$repo/assets/figma/mobile/7e54a.jpg"
# A fresh Expo Go install shows its own developer-menu tutorial above the first app screen.
# These are Expo SDK 58 DevMenuPreferences, scoped to the disposable simulator's app container.
preferences="$(xcrun simctl get_app_container "$device" host.exp.Exponent data)/Library/Preferences"
mkdir -p "$preferences"
prefs="$preferences/host.exp.Exponent.plist"
[[ -f "$prefs" ]] || plutil -create binary1 "$prefs"
for setting in EXDevMenuIsOnboardingFinished:true EXDevMenuShowsAtLaunch:false EXDevMenuShowFloatingActionButton:false; do
  key=${setting%:*}
  value=${setting#*:}
  /usr/libexec/PlistBuddy -c "Set :$key $value" "$prefs" 2>/dev/null || /usr/libexec/PlistBuddy -c "Add :$key bool $value" "$prefs"
done
# Open the project through the same link-approval path as Expo CLI's iOS launcher.
# Opening exp:// from SpringBoard directly can leave a system prompt above Maestro.
# SpringBoard can finish booting before the newly installed bundle is launchable.
for ((attempt=1;attempt<=3;attempt++)); do
  if xcrun simctl launch "$device" host.exp.Exponent; then break; fi
  sleep 4
done
xcrun simctl io "$device" recordVideo --codec=h264 "$artifacts/startup.mp4" > "$scratch/recording.log" 2>&1 &
video=$!
node - "$device" <<'NODE'
const path = require('node:path')
const expoDir = path.dirname(require.resolve('expo/package.json'))
const cli = path.dirname(require.resolve('@expo/cli/package.json', { paths: [expoDir] }))
const { openUrlAsync } = require(path.join(cli, 'build/src/start/platforms/ios/simctl.js'))
const options = {
  appId: 'host.exp.Exponent',
  url: 'exp://127.0.0.1:8081/?__expo_disable_onboarding=1&__expo_disable_auto_launch=1&__expo_disable_fab=1',
}
async function launch() {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      await openUrlAsync({ udid: process.argv[2] }, options)
      return
    } catch (error) {
      console.warn('Expo Go link attempt ' + attempt + ': ' + error.message)
    }
  }
  // A timed-out bridge can still deliver the URL. The guest flow checks the actual app.
}
launch().catch(error => { console.error(error.message); process.exitCode = 1 })
NODE
cd "$artifacts"
# macOS hosted runners can take several minutes to install the XCTest driver on a fresh simulator.
export MAESTRO_DRIVER_STARTUP_TIMEOUT=360000
native_flow() {
  local label=$1
  shift
  local transcript="$scratch/$label.log"
  if maestro --device "$device" test "$@" 2>&1 | tee "$transcript"; then return 0; fi
  if grep -q 'iOS driver not ready in time' "$transcript"; then
    if maestro --device "$device" test "$@"; then return 0; fi
  fi
  xcrun simctl io "$device" screenshot "$artifacts/failure-$label.png" >/dev/null 2>&1 || true
  return 1
}
# SpringBoard can return POSIX 60 after it has delivered the URL. Restart once and
# verify the resulting member screen or saved guest language in the app itself.
cold_profile_flow() {
  local label=$1
  shift
  local bridge
  native_flow "$label" --test-output-dir "$artifacts" "$@" "$repo/tests/ios/$label.yaml" || return 1
  xcrun simctl terminate "$device" host.exp.Exponent || return 1
  xcrun simctl launch "$device" host.exp.Exponent || return 1
  if ! bridge=$(xcrun simctl openurl "$device" 'exp://127.0.0.1:8081/--/frame/666-4366' 2>&1); then
    printf '%s\n' "$bridge" >&2
    [[ "$bridge" == *"NSPOSIXErrorDomain, code=60"* || "$bridge" == *"Operation timed out"* ]] || return 1
  fi
  native_flow "$label-restored" --test-output-dir "$artifacts" "$repo/tests/ios/$label-restored.yaml"
}

status=0
native_flow startup --test-output-dir "$artifacts" "$repo/tests/ios/startup.yaml" || status=1
stop_video
opening_status=0
python3 "$repo/tests/ios/startup_frames.py" "$artifacts/startup.mp4" "$artifacts/startup-frames" || opening_status=$?
if [[ $opening_status == 2 ]]; then
  # A slow asset load can open the map before every logo pose is painted. Keep that
  # cold recording and capture the actual intro again with the assets now cached.
  xcrun simctl io "$device" recordVideo --codec=h264 "$artifacts/startup-replay.mp4" > "$scratch/replay-video.log" 2>&1 &
  video=$!
  native_flow replay-opening --test-output-dir "$artifacts" "$repo/tests/ios/replay-opening.yaml" || status=1
  stop_video
  python3 "$repo/tests/ios/startup_frames.py" "$artifacts/startup-replay.mp4" "$artifacts/startup-replay-frames" || status=1
elif [[ $opening_status != 0 ]]; then
  status=1
fi
xcrun simctl io "$device" recordVideo --codec=h264 "$artifacts/tab-switches.mp4" > "$scratch/tabs-video.log" 2>&1 &
video=$!
native_flow tabs --test-output-dir "$artifacts" "$repo/tests/ios/tabs.yaml" || status=1
stop_video
python3 "$repo/tests/ios/tab_video.py" "$artifacts/tab-switches.mp4" || status=1
native_flow community --test-output-dir "$artifacts" "$repo/tests/ios/community.yaml" || status=1
for name in startup-map tab-map returned-map-from-share; do
  capture=$(find "$artifacts" -name "$name.png" -print -quit)
  if [[ -z "$capture" ]]; then
    echo "Missing native map screenshot: $name" >&2
    status=1
  else
    node "$repo/tests/mapPinCapture.cjs" "$capture" || status=1
  fi
done
if [[ "${NATIVE_MAP_ONLY:-false}" == true ]]; then exit "$status"; fi
native_flow guest --test-output-dir "$artifacts" "$repo/tests/ios/guest.yaml" || status=1

if [[ -n "${QA_EMAIL:-}" && -n "${QA_PASSWORD:-}" ]]; then
  fresh="phone-$(uuidgen | cut -c1-12 | tr '[:upper:]' '[:lower:]')@example.invalid"
  if cold_profile_flow signup -e QA_NEW_EMAIL="$fresh" -e QA_PASSWORD="$QA_PASSWORD"; then
    QA_NEW_EMAIL="$fresh" python3 "$repo/tests/ios/backend/member_choices.py" || status=1
  else
    status=1
  fi
  if cold_profile_flow member -e QA_EMAIL="$QA_EMAIL" -e QA_PASSWORD="$QA_PASSWORD"; then
    # Match the first actual post on the phone, not another recycled/offscreen row.
    if discussion_id=$(python3 "$repo/tests/ios/backend/discussion.py"); then
      native_flow community-keyboard -e QA_DISCUSSION_POST="$discussion_id" --test-output-dir "$artifacts" "$repo/tests/ios/community-keyboard.yaml" || status=1
    else
      status=1
    fi
    native_flow chat --test-output-dir "$artifacts" "$repo/tests/ios/event-chat.yaml" || status=1
    native_flow impact --test-output-dir "$artifacts" "$repo/tests/ios/impact.yaml" || status=1
    native_flow areas --test-output-dir "$artifacts" "$repo/tests/ios/areas.yaml" || status=1
    native_flow volunteer --test-output-dir "$artifacts" "$repo/tests/ios/volunteer.yaml" || status=1
    native_flow pledge --test-output-dir "$artifacts" "$repo/tests/ios/pledge.yaml" || status=1
    if [[ -n "${QA_EVENT_CODE:-}" ]]; then
      native_flow attendance -e QA_EVENT_CODE="$QA_EVENT_CODE" --test-output-dir "$artifacts" "$repo/tests/ios/attendance.yaml" || status=1
      native_flow missions --test-output-dir "$artifacts" "$repo/tests/ios/mission-xp.yaml" || status=1
    fi
    if native_flow report --test-output-dir "$artifacts" "$repo/tests/ios/report.yaml"; then
      python3 "$repo/tests/ios/backend/evidence.py" || status=1
      native_flow review-vi --test-output-dir "$artifacts" "$repo/tests/ios/report-review-vi.yaml" || status=1
    else
      status=1
      # A system photo picker can remain above every following route after a failed selection.
      xcrun simctl terminate "$device" host.exp.Exponent || true
      xcrun simctl launch "$device" host.exp.Exponent
      xcrun simctl openurl "$device" 'exp://127.0.0.1:8081'
    fi
    if native_flow wildlife --test-output-dir "$artifacts" "$repo/tests/ios/wildlife.yaml"; then
      python3 "$repo/tests/ios/backend/evidence.py" --wildlife || status=1
    else
      status=1
    fi
    python3 "$repo/tests/ios/sweep.py" "$scratch/screens"
    native_flow sweep --format junit --output "$artifacts/screens.xml" --test-output-dir "$artifacts" "$scratch/screens" || status=1
    if archive_post=$(python3 "$repo/tests/ios/backend/profile_archive.py"); then
      native_flow public-archive -e QA_ARCHIVE_POST="$archive_post" --test-output-dir "$artifacts" "$repo/tests/ios/public-archive.yaml" || status=1
    else
      status=1
    fi
  else
    status=1
  fi
fi
# Verify wrapping and hit targets with the system accessibility text size enabled.
xcrun simctl ui "$device" content_size accessibility-medium
native_flow guides --test-output-dir "$artifacts" "$repo/tests/ios/guides.yaml" || status=1
# Exercise the saved language on its own, after the English screen and accessibility checks.
xcrun simctl ui "$device" content_size large
cold_profile_flow languages || status=1
if [[ -f "$artifacts/screens.xml" ]]; then
  python3 "$repo/tests/ios/coverage.py" "$artifacts" || status=1
  python3 "$repo/tests/ios/density_capture.py" "$artifacts" || status=1
fi
exit "$status"
