import type * as tfTypes from '@tensorflow/tfjs'

/**
 * YAMNet expects mono 16 kHz float32 waveforms and emits one 521-class score
 * frame per 0.48 s of audio (0.975 s receptive field).
 *
 * The model is vendored into /public/models/yamnet (converted from the public
 * AudioSet weights with the TensorFlow.js converter, float16-quantized), so
 * inference is fully self-hosted and audio never leaves the device.
 */
export const YAMNET_SAMPLE_RATE = 16000
export const YAMNET_WINDOW_SAMPLES = 15600 // 0.975 s
export const YAMNET_NUM_CLASSES = 521

const MODEL_URL = `${import.meta.env.BASE_URL}models/yamnet/model.json`

// TensorFlow.js is ~1.5 MB minified, so it is imported lazily the first time
// guarding starts rather than on app load.
let tf: typeof tfTypes | null = null
let modelPromise: Promise<tfTypes.GraphModel> | null = null

export function loadYamnet(): Promise<tfTypes.GraphModel> {
  if (!modelPromise) {
    modelPromise = (async () => {
      tf = await import('@tensorflow/tfjs')
      await tf.ready()
      return tf.loadGraphModel(MODEL_URL)
    })()
    modelPromise.catch(() => {
      modelPromise = null // allow retry after a network failure
    })
  }
  return modelPromise
}

/**
 * Run YAMNet over a 16 kHz waveform and return per-class scores (length 521),
 * taking the max over all frames in the window. Only callable after
 * loadYamnet() has resolved.
 */
export async function classify(
  model: tfTypes.GraphModel,
  waveform: Float32Array,
): Promise<Float32Array> {
  if (!tf) throw new Error('YAMNet not loaded')
  const input = tf.tensor1d(waveform)
  // Outputs are [scores, embeddings, log-mel spectrogram] in some order;
  // identify the scores tensor by its 521-class final dimension.
  const outputs = (await model.executeAsync(input)) as tfTypes.Tensor | tfTypes.Tensor[]
  const list = Array.isArray(outputs) ? outputs : [outputs]
  const scores = list.find((t) => t.shape[t.shape.length - 1] === YAMNET_NUM_CLASSES)
  if (!scores) {
    input.dispose()
    list.forEach((t) => t.dispose())
    throw new Error('YAMNet output missing class scores')
  }
  const maxOverFrames = scores.max(0)
  const data = (await maxOverFrames.data()) as Float32Array
  input.dispose()
  list.forEach((t) => t.dispose())
  maxOverFrames.dispose()
  return data
}
