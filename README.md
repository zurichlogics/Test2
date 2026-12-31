# enable.id scanner
All-in-one scanner in the browser: every common 1D/2D code, number plates worldwide, passports and ID cards (MRZ), digital seals.
Static files, no server code, nothing is uploaded. Put all files in one folder on any HTTPS host (GitHub Pages works).
After the first visit it also works offline. When you change a .wasm, .onnx or .bin file, raise the number in CACHE in sw.js.

- parse.js: ID documents, seals, code contents (from ScannerAllinOne)
- mrz.js, mrz.onnx: finds and reads passport/ID lines. mrz.onnx was trained for this app on computer-drawn lines (OCR-B)
  and the tesseractMRZ dataset (DoubangoTelecom, BSD 3-Clause).
- verify.js: checks seal signatures (VDS, IDB, VDS-NC). roots.bin: 931 country root certificates (CSCA), taken from the
  NFCPassportReader project on GitHub (AndyQ), data as of September 2026. Both German 2024 certificates match the fingerprints
  published by the BSI. Check the terms of the master list publishers before commercial use, and refresh the list regularly.
- plates.js: countries, regions, serial formats. Add wording or formats here.
- scripts.js: layouts for Arabic, Persian, Bengali, Devanagari, Thai, Lao, Burmese, Ethiopic, Korean, Japanese, Chinese and Mongolian plates.
- engine.js: plate and text models. codes.js: code reader.

scripts.onnx was trained for this app on computer-drawn plates (open fonts, SIL OFL).
Third party: plate models by ankandrew (open-image-models, fast-plate-ocr; MIT), PP-OCRv3 and PP-OCRv5 text models (PaddleOCR via RapidOCR and oar-ocr;
Apache 2.0), onnxruntime-web 1.30.0 (MIT), zxing-wasm 3.1.9 (MIT), zxing-cpp (Apache 2.0), noble-hashes (MIT).
