# US plate scanner
Static page, no server code. Upload all files to one folder on any HTTPS host (GitHub Pages works); live camera needs HTTPS.
Local test: `python3 -m http.server`, then http://localhost:8000.

Models: plate detection from open-image-models and plate OCR from fast-plate-ocr (ankandrew, MIT); text detection and
recognition from PaddleOCR PP-OCRv3 via RapidOCR (Apache 2.0); all stored as 16-bit. Runtime: onnxruntime-web 1.30.0 (MIT).
