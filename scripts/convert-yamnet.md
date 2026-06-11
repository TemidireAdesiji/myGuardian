# Reproducing `public/models/yamnet/`

The vendored tfjs model was converted from the public AudioSet YAMNet Keras
weights. To reproduce:

```bash
python3 -m venv yamenv && source yamenv/bin/activate
pip install tensorflow tensorflowjs 'protobuf==6.31.1'

mkdir yamnet && cd yamnet
for f in yamnet.py params.py features.py; do
  curl -sLO "https://raw.githubusercontent.com/tensorflow/models/master/research/audioset/yamnet/$f"
done
curl -sLo yamnet.h5 "https://storage.googleapis.com/audioset/yamnet.h5"

TF_USE_LEGACY_KERAS=1 python - <<'EOF'
import sys; sys.path.insert(0, '.')
import tensorflow as tf
import params as yamnet_params, yamnet as yamnet_model

params = yamnet_params.Params()
model = yamnet_model.yamnet_frames_model(params)
model.load_weights('yamnet.h5')
tf.saved_model.save(model, 'saved_model')
EOF

TF_USE_LEGACY_KERAS=1 tensorflowjs_converter \
  --input_format=tf_saved_model \
  --output_format=tfjs_graph_model \
  '--quantize_float16=*' \
  saved_model web_model

cp web_model/* ../public/models/yamnet/
```

Notes:

- `TF_USE_LEGACY_KERAS=1` is required because the yamnet research code
  predates Keras 3.
- `--quantize_float16=*` (with the explicit `=*`) halves the weight size to
  ~7.5 MB with negligible accuracy impact; the bare flag form makes the
  converter's argparse swallow the positional output path.
- The model takes a 1-D float32 waveform at 16 kHz and emits
  `[frames, 521]` class scores, `[frames, 1024]` embeddings, and the
  `[n, 64]` log-mel spectrogram. Class index → name mapping lives in
  `src/lib/yamnetClasses.ts` (generated from `yamnet_class_map.csv`).
