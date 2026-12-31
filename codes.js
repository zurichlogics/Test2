// Reads every 1D and 2D code off the main thread.
importScripts('zx.js');
let ready;
onmessage = async ({ data: d }) => {
  if (d.wasm) { ready = ZXingWASM.prepareZXingModule({ overrides: { wasmBinary: d.wasm }, fireImmediately: true }); await ready; return postMessage({ ready: true }); }
  try {
    await ready;
    const r = await ZXingWASM.readBarcodes(new ImageData(new Uint8ClampedArray(d.buf), d.w, d.h), { tryHarder: true, maxNumberOfSymbols: 12, textMode: 'HRI' });
    postMessage({ id: d.id, value: r.filter(x => x.isValid !== false && x.format && x.format !== 'None').map(x => ({ text: x.text, format: x.format, bytes: x.bytes && new Uint8Array(x.bytes), position: JSON.parse(JSON.stringify(x.position || null)) })) });
  } catch (e) { postMessage({ id: d.id, error: String(e && e.message || e) }); }
};
