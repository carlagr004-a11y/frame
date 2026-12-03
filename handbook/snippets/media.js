// From the AI Showcase project. Camera, microphone and speech output. Camera and microphone need a
// secure page (https, or http://localhost) and the visitor's permission; ask on a click, never when
// the page opens, and say what happens with the pictures or sound.

/** The camera as a video element you can draw from or send frames of to a model. */
export class Camera {
  constructor() {
    this.video = document.createElement('video');
    this.video.muted = true;
    this.video.playsInline = true; // iPhones otherwise open the video full screen
    /** @type {MediaStream | null} */
    this.stream = null;
  }

  /** @param {'user' | 'environment'} [facing] front ('user') or back ('environment') camera on phones */
  async start(facing = 'environment') {
    this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    this.video.srcObject = this.stream;
    await this.video.play();
  }

  stop() {
    this.stream?.getTracks().forEach((track) => track.stop());
    this.stream = null;
    this.video.srcObject = null;
  }

  /** The current frame as an ImageBitmap, which can be transferred to a worker. */
  frame() {
    return createImageBitmap(this.video);
  }
}

/**
 * Run a model on the camera picture again and again, as fast as it manages, without piling up
 * frames: the next frame is taken only when the last result is back. Returns a stop function.
 * @param {Camera} camera
 * @param {(frame: ImageBitmap) => Promise<void>} work
 */
export function everyFrame(camera, work) {
  let running = true;
  (async () => {
    while (running && camera.stream) {
      const frame = await camera.frame();
      await work(frame);
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
  })();
  return () => {
    running = false;
  };
}

/** Record from the microphone until stop() is called; resolves with the recording as a Blob. */
export async function recordMicrophone() {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const recorder = new MediaRecorder(stream);
  /** @type {Blob[]} */
  const pieces = [];
  recorder.ondataavailable = (e) => pieces.push(e.data);
  const done = new Promise((resolve) => {
    recorder.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      resolve(new Blob(pieces, { type: recorder.mimeType }));
    };
  });
  recorder.start();
  return { stop: () => recorder.stop(), recording: /** @type {Promise<Blob>} */ (done) };
}

/**
 * Any sound file or recording to what speech models (Whisper, Moonshine) expect: one channel, 16,000
 * samples per second. An AudioContext at that rate converts while it decodes.
 * @param {Blob} blob
 */
export async function audioFor16kModel(blob) {
  const context = new AudioContext({ sampleRate: 16000 });
  const audio = await context.decodeAudioData(await blob.arrayBuffer());
  await context.close();
  return audio.getChannelData(0);
}

/**
 * Read text aloud with the voices the operating system already has: nothing to download. The voices
 * differ per system; Kokoro (kokoro-js) sounds better and is the same everywhere, at about 90 MB.
 * @param {string} text @param {string} [lang] e.g. 'en-GB', 'de-DE', 'ko-KR'
 */
export function speak(text, lang = 'en-GB') {
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  const voice = speechSynthesis.getVoices().find((v) => v.lang === lang);
  if (voice) utterance.voice = voice;
  speechSynthesis.speak(utterance);
  return new Promise((resolve) => (utterance.onend = resolve));
}
