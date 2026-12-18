#!/bin/sh
# optional: makes small .webp copies of the card photos so the site loads faster.
# the site works fine without running this.
#
#   sh tools/optimise.sh
#
# needs cwebp (brew install webp / sudo apt install webp) or ImageMagick.
# your original .jpg files are never changed. run it again after adding photos.

cd "$(dirname "$0")/../cards" || exit 1

if command -v cwebp >/dev/null 2>&1; then TOOL=cwebp
elif command -v magick >/dev/null 2>&1; then TOOL=magick
elif command -v convert >/dev/null 2>&1; then TOOL=convert
else
  echo "no image tool found. install one, then run this again:"
  echo "  mac:   brew install webp"
  echo "  linux: sudo apt install webp"
  exit 0
fi

made=0
for src in card-*.jpg card-*.jpeg card-*.png; do
  [ -f "$src" ] || continue
  out="${src%.*}.webp"
  if [ -f "$out" ] && [ "$out" -nt "$src" ]; then continue; fi
  case $TOOL in
    cwebp) cwebp -quiet -q 82 -resize 800 0 "$src" -o "$out" ;;
    *) $TOOL "$src" -resize '800x>' -quality 82 "$out" ;;
  esac
  made=$((made + 1))
done

# write the list of .webp files that exist, so the site only asks for real files
{
  echo "/* written by tools/optimise.sh. lists the .webp copies that exist."
  echo "   leave it as it is: an empty list is fine. */"
  echo "window.CARD_FILES = {"
  for f in card-*.webp; do [ -f "$f" ] && echo "$f"; done | sed -E 's/^card-([^.]+)\.webp$/\1/' | sed -E 's/-back$/ back/' | sort | awk '
    { id=$1; side=($2=="back")?"back":"front"; if(!(id in s)){o[n++]=id} s[id]=s[id] (s[id]?", ":"") "\"" side "\": \"webp\"" }
    END { for(i=0;i<n;i++) printf "  \"%s\": { %s }%s\n", o[i], s[o[i]], (i<n-1?",":"") }'
  echo "};"
} > files.js

echo "made $made webp file(s). done."
