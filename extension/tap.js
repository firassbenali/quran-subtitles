// Collects sound in 0.1 s pieces.
registerProcessor('tap', class extends AudioWorkletProcessor {
  buffer = new Float32Array(1600);
  length = 0;
  process(inputs) {
    for (const sample of inputs[0]?.[0] || []) {
      this.buffer[this.length++] = sample;
      if (this.length === 1600) { this.port.postMessage(this.buffer.slice()); this.length = 0; }
    }
    return true;
  }
});
