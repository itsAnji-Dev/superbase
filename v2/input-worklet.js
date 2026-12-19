// Downsample into 40 ms, 12 kHz companded mono packets.
class RoomMic extends AudioWorkletProcessor {
  constructor() {
    super()
    this.frame = new Uint8Array(480)
    this.i = this.phase = this.sum = this.n = 0
  }
  process(inputs) {
    const samples = inputs[0]?.[0]
    if (samples)
      for (const x of samples) {
        this.sum += x
        this.n++
        this.phase += 12000
        if (this.phase < sampleRate) continue
        this.phase -= sampleRate
        const y = Math.min(1, Math.max(-1, this.sum / this.n))
        this.sum = this.n = 0
        this.frame[this.i++] =
          128 +
          Math.round(
            (127 * Math.sign(y) * Math.log1p(255 * Math.abs(y))) /
              Math.log(256),
          )
        if (this.i === 480) {
          this.port.postMessage(this.frame)
          this.i = 0
        }
      }
    return true
  }
}
registerProcessor('room-mic', RoomMic)
