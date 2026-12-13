#!/bin/bash
# くるま旅日和 3D — Xcode プロジェクトを作り、アーカイブして App Store Connect（TestFlight）へアップロード
# 使い方:  ./build_and_upload.sh            … チームIDは、ほかのアプリのプロジェクトから自動で探します
#          ./build_and_upload.sh TEAMID     … 手動で指定する場合
#          ./build_and_upload.sh "" sim     … シミュレータ用にビルドするだけ（アップロードしない）
set -euo pipefail
cd "$(dirname "$0")"
TEAM="${1:-}"
if [ -z "$TEAM" ]; then
  TEAM=$(grep -rhoE 'DEVELOPMENT_TEAM = [A-Z0-9]{10};' ~/development --include=project.pbxproj 2>/dev/null \
        | sed -E 's/.*= ([A-Z0-9]{10});/\1/' | sort | uniq -c | sort -rn | awk 'NR==1{print $2}')
fi
[ -n "$TEAM" ] || { echo "チームIDが見つかりません。 ./build_and_upload.sh <チームID> で指定してください"; exit 1; }
BUILD=$(date +%Y%m%d%H%M)
echo "チームID: $TEAM / ビルド番号: $BUILD"
sed -i '' -E "s/DEVELOPMENT_TEAM: \"[^\"]*\"/DEVELOPMENT_TEAM: \"$TEAM\"/; s/CURRENT_PROJECT_VERSION: \"[0-9]+\"/CURRENT_PROJECT_VERSION: \"$BUILD\"/" project.yml
xcodegen generate --quiet
rm -rf build && mkdir -p build
echo "== シミュレータ用にビルドして確認 =="
xcodebuild -project KurumaTabi.xcodeproj -scheme KurumaTabi -configuration Debug \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath build/dd build -quiet
[ "${2:-}" = "sim" ] && { echo "シミュレータ用のビルドだけ行いました"; exit 0; }
echo "== アーカイブ作成 =="
xcodebuild -project KurumaTabi.xcodeproj -scheme KurumaTabi -configuration Release \
  -destination 'generic/platform=iOS' -archivePath build/KurumaTabi.xcarchive \
  -allowProvisioningUpdates archive -quiet
echo "== App Store Connect へアップロード =="
xcodebuild -exportArchive -archivePath build/KurumaTabi.xcarchive \
  -exportOptionsPlist ExportOptions.plist -exportPath build/export -allowProvisioningUpdates
echo "完了：アップロードしました。App Store Connect の TestFlight タブで処理が終わるのを待ってください。"
