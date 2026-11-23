# AuraATS Custom Hugging Face ONNX Models Setup Guide

This guide explains how to download, verify, and activate local ONNX neural inference for AuraATS's two custom Hugging Face models.

> **Runtime Note:** By default, configuration JSONs, `labels.json`, `tokenizer.json`, and `release_manifest.json` are tracked in `models/`, while large binary weights (`.onnx` and `.safetensors`) are excluded or downloaded on demand. Until binary weights are present on disk, `/api/ml/health` honestly reports `status: "fallback_only"` (`onnxWeightsPresent: false`) and the backend gracefully falls back to Native Self Engine / deterministic 384-d vectors without crashing.

---

## Method 1: Automated Download & Verification (Recommended)

Run from the workspace root:

```bash
# 1. Install Node.js dependencies (includes @xenova/transformers)
npm install

# 2. Download ONNX weights & tokenizers from Hugging Face
npm run download:models

# 3. Verify files, SHA-256 checksums, and ONNX session execution
npm run verify:models
```

If either Hugging Face repo requires authentication, pass your read token:

```bash
python3 scripts/download_models.py --token=hf_your_token_here
```

---

## Method 2: Manual File Placement & Verified Sizes

Place files into the exact layout expected by `server/ml/modelConfig.ts`:

```text
models/
├── resume-parser-v3/
│   ├── onnx/
│   │   ├── model.onnx                  # 126.97 MiB (133,132,845 bytes) - FP32 ONNX
│   │   ├── model_quantized.onnx        #  32.28 MiB ( 33,843,930 bytes) - Dynamic INT8 ONNX
│   │   └── README.md
│   ├── config.json
│   ├── labels.json                     # 27 BIO labels across 13 entities
│   ├── release_manifest.json
│   ├── special_tokens_map.json
│   ├── tokenizer.json
│   ├── tokenizer_config.json
│   ├── vocab.txt
│   └── browser_tokenizer/
│
└── semantic-minilm-v1/
    ├── onnx/
    │   ├── model.onnx                  #  86.19 MiB ( 90,379,894 bytes) - FP32 ONNX
    │   ├── model_quantized.onnx        #  56.01 MiB ( 58,727,864 bytes) - Per-Channel INT8 MatMul ONNX
    │   └── README.md
    ├── 1_Pooling/
    │   └── config.json
    ├── config.json
    ├── config_sentence_transformers.json
    ├── model.safetensors               #  86.65 MiB - PyTorch weights
    ├── modules.json
    ├── sentence_bert_config.json
    ├── special_tokens_map.json
    ├── tokenizer.json
    ├── tokenizer_config.json
    └── vocab.txt
```

---

## Direct Hugging Face Repository Links

### 1. `sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3` (`V3-A`)
- **Repository:** https://huggingface.co/sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3
- **Architecture:** `BertForTokenClassification` (12 layers, 384 hidden, 12 heads, `33,222,555` params, 27 BIO labels)
- **Files:**
  - `onnx/model.onnx` (`126.97 MiB`, SHA-256 `179daf971e71fe31fb91f8d87161f1a20eae8820d274abec2cd19655405faaa3`)
  - `onnx/model_quantized.onnx` (`32.28 MiB`, SHA-256 `8b677c81aad8b81f0792e288a3db9e9914f427190e53b0ff635610d7fa0c4dfd`)
  - Tokenizer & config files (`config.json`, `labels.json`, `release_manifest.json`, `tokenizer.json`, `tokenizer_config.json`, `vocab.txt`, `special_tokens_map.json`)

### 2. `sanaullah7964/AuraATS-Semantic-MiniLM-V1`
- **Repository:** https://huggingface.co/sanaullah7964/AuraATS-Semantic-MiniLM-V1
- **Architecture:** MiniLM-L6 (`sentence-transformers/all-MiniLM-L6-v2` base, 6 layers, 384-d mean pooling + L2 norm, opset 17)
- **Files:**
  - `onnx/model.onnx` (`86.19 MiB`, SHA-256 `f89c93594b3bf4cd0c407181a90175dc39d55e7933b556e9a1ba7ce1e19a7fbf`)
  - `onnx/model_quantized.onnx` (`56.01 MiB`, SHA-256 `ce755f55970d43ce456e599f82809732e3538ca305e37a0cd5196397a3f7f8f9`)
  - `model.safetensors`, `1_Pooling/config.json`, `config.json`, `modules.json`, `sentence_bert_config.json`, `config_sentence_transformers.json`, `tokenizer.json`, `tokenizer_config.json`, `vocab.txt`

---

## Verification & Diagnostics

Run the verification script or inspect via the Admin Portal:

```bash
npm run verify:models
```

In the web app (`Admin Dashboard → Custom ONNX Models` or `GET /api/ml/health`), confirm:
- `onnxWeightsPresent: true` and `status: "ready"` once binaries exist on disk.
- `/api/ml/parse-v3` executes `AuraATS-Resume-Parser-MiniLM-V3` (`~46.84 ms` FP32 / `~39.97 ms` INT8 mean CPU window latency on dev-val, `97.08%` FP32 / `96.86%` INT8 Strict F1).
- `/api/ml/embed-v1` executes `AuraATS-Semantic-MiniLM-V1` (`14.35 ms` FP32 / `12.25 ms` INT8 CPU median @ 64 tokens; dev-val Good Fit cosine `0.4062` vs No Fit `0.1663`, MRR `0.7896`, ROC-AUC `0.7966`).
