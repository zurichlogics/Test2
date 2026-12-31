# enable.id scanner
All-in-one scanner in the browser: every common 1D/2D code, number plates worldwide, passports and ID cards (MRZ), digital seals.
Static files, no server code, nothing is uploaded. Put all files in one folder on any HTTPS host (GitHub Pages works).
After the first visit it also works offline. When you change a .wasm or .onnx file, raise the number in CACHE in sw.js.

- parse.js: ID documents, seals, code contents (from ScannerAllinOne)
- mrzfind.js: finds passport/ID lines (from ScannerAllinOne)
- plates.js: countries, regions, serial formats. Add wording or formats here.
- scripts.js: layouts for Arabic, Persian, Bengali, Devanagari, Thai, Lao, Burmese, Ethiopic, Korean, Japanese, Chinese and Mongolian plates.
- engine.js: plate and text models. codes.js: code reader.

scripts.onnx was trained for this app on computer-drawn plates (open fonts, SIL OFL).
Third party: plate models by ankandrew (open-image-models, fast-plate-ocr; MIT), PP-OCRv3 and PP-OCRv5 text models (PaddleOCR via RapidOCR and oar-ocr;
Apache 2.0), onnxruntime-web 1.30.0 (MIT), zxing-wasm 2.2.4 (MIT), zxing-cpp (Apache 2.0).
