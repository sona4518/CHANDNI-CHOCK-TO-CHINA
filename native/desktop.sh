set -euo pipefail
mkdir -p dist shell
cp native/main.cjs native/interface.cjs native/window-health.cjs native/package.json shell/
mkdir -p shell/site
cp docs/*.* shell/site/
cp manual/CCTC-Guide.pdf shell/CCTC-Illustrated-Guide.pdf
npm install --ignore-scripts --prefix tools @electron/packager@20.3.1 fflate@0.8.2
NODE_PATH="$PWD/tools/node_modules" node --test tests/desktop-update.mjs tests/window-health.mjs
mkdir -p shell/node_modules
cp -r tools/node_modules/fflate shell/node_modules/
if [ "$1" = win32 ] || [ "$1" = winarm ]; then
  arch=x64
  if [ "$1" = winarm ]; then arch=arm64; fi
  convert docs/cctc-512.png -define icon:auto-resize=256,128,64,48,32,16 app.ico
  tools/node_modules/.bin/electron-packager shell CCTC --electron-version=45.8.2 --platform=win32 --arch="$arch" --icon=app.ico --out=out --no-prune --asar
  test -s out/CCTC-win32-$arch/CCTC.exe
  python3 native/uninstall-list.py "$arch"
  makensis -DARCH="$arch" native/setup.nsi
  test -s dist/CCTC-Setup-$arch.exe
  (cd out && zip -qr ../dist/CCTC-Windows-$arch.zip CCTC-win32-$arch)
else
  mkdir icon.iconset
  for i in 16 32 128 256 512;do
    sips -z "$i" "$i" docs/cctc-512.png --out "icon.iconset/icon_${i}x${i}.png"
    sips -z "$((i*2))" "$((i*2))" docs/cctc-512.png --out "icon.iconset/icon_${i}x${i}@2x.png"
  done
  iconutil -c icns icon.iconset -o app.icns
  tools/node_modules/.bin/electron-packager shell CCTC --electron-version=45.8.2 --platform=darwin --arch="$1" --icon=app.icns --out=out --no-prune --asar
  app="out/CCTC-darwin-$1/CCTC.app"
  codesign --force --deep --sign - "$app"
  codesign --verify --deep "$app"
  ditto -c -k --keepParent "$app" "dist/CCTC-Mac-$1.zip"
fi
