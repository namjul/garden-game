#!/usr/bin/env bash
set -euo pipefail

SRC_DIR="BonnSpatialMemoryLab-GardenGameTask/BSML_GardenGame_WinExtPhotoEye_20241217/Assets/Resources"
OUT_DIR="public/audio"

mkdir -p "$OUT_DIR/animals" "$OUT_DIR/explanations" "$OUT_DIR/sfx"

convert_mono() {
  local src="$1"
  local dst="$2"
  local bitrate="${3:-64k}"
  ffmpeg -y -loglevel error -i "$src" -ac 1 -ar 44100 -codec:a libmp3lame -b:a "$bitrate" "$dst"
}

declare -A ANIMAL_SOURCES=(
  [bird]="BirdSound.wav"
  [camel]="CamelSound.wav"
  [cat]="CatNiceSound.wav"
  [chicken]="ChickenSound.wav"
  [dog]="DogSound.wav"
  [elephant]="ElephantSound.mp3"
  [horse]="HorseSound.wav"
  [leopard]="LeopardSound.mp3"
  [penguin]="PenguinSound.wav"
  [pig]="PigSound.wav"
  [pug]="PugSound.wav"
  [rhino]="RhinoSound.wav"
  [sheep]="SheepNiceSound.wav"
  [tiger]="TigerSound.MP3"
)

for id in "${!ANIMAL_SOURCES[@]}"; do
  convert_mono "$SRC_DIR/${ANIMAL_SOURCES[$id]}" "$OUT_DIR/animals/${id}.mp3" 64k
done

for lang in ENG GER; do
  for idx in 1 2 3 4 5; do
    convert_mono "$SRC_DIR/Explanation${lang}${idx}.wav" "$OUT_DIR/explanations/${lang}_${idx}.mp3" 64k
  done
done

convert_mono "$SRC_DIR/ButtonClick.mp3" "$OUT_DIR/sfx/button-click.mp3" 64k
convert_mono "$SRC_DIR/ScoreScreenSound.wav" "$OUT_DIR/sfx/score-screen.mp3" 96k

ffmpeg -y -loglevel error -i "$SRC_DIR/BirdAmbienceTrimmed.wav" -t 30 -af "afade=t=in:st=0:d=1.5,afade=t=out:st=28.5:d=1.5" -ac 2 -ar 44100 -codec:a libmp3lame -b:a 96k "$OUT_DIR/sfx/bird-ambience.mp3"

echo "Audio conversion complete."
du -sh "$OUT_DIR"
