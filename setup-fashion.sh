#!/bin/sh
set -eu
cd "$(dirname "$0")"
python3.12 -m venv .env.vision
.env.vision/bin/python -m pip install numpy==2.6.0 onnxruntime==1.32.0 pillow==13.0.0 tokenizers==0.21.4
mkdir -p .env.vision/models
(
 cd .env.vision/models
 fetch(){
  file=${1##*/}
  if ! echo "$2  $file" | shasum -a 256 -c - >/dev/null 2>&1; then
   curl --retry 2 -fsSL "https://huggingface.co/Xenova/clip-vit-base-patch32/resolve/6b7c523703ae26e39be4b03774966f8571c7f523/$1" -o "$file.part"
   echo "$2  $file.part" | shasum -a 256 -c -
   mv "$file.part" "$file"
  fi
 }
 fetch tokenizer.json f7f3b7af117d467b58374797691a6438d3e6b9e9cef800dfd5dced7f697a90cd
 fetch onnx/text_model_quantized.onnx 73baab855d406190da9faa498cfedf65f15cf309f4cc7385b7b032e6d08e5c3a
 fetch onnx/vision_model_quantized.onnx 583fd1110a514667812fee7d684952aaf82a99b959760c8d7dca7e0ab9839299
)
.env.vision/bin/python fashion.py --prepare
