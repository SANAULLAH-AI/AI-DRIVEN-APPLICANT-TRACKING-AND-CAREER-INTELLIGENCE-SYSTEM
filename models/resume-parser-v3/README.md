---
language: en
license: other
license_name: pending-license-verification
pipeline_tag: token-classification
base_model: sanaullah7964/AuraATS-Resume-Parser-MiniLM-V2
tags:
  - auraats
  - resume-parsing
  - named-entity-recognition
  - token-classification
  - minilm
  - bert
  - onnx
  - onnxruntime
  - transformers.js
  - quantization
  - information-extraction
---

# AuraATS Resume Parser — MiniLM V3-A

### Fine-Tuned MiniLM for Resume Named Entity Recognition and ONNX Deployment

**Version:** V3-A — Verified Development-Evaluation Release  
**Architecture:** MiniLM / BERT-compatible Token Classification  
**Language:** English  
**Frameworks:** PyTorch, Hugging Face Transformers, ONNX Runtime  
**Deployment:** ONNX FP32 and Dynamic INT8  
**Project:** AuraATS — Resume Intelligence System

---

## 1. Model Overview

**AuraATS Resume Parser MiniLM V3-A** is a transformer-based Named Entity Recognition (NER) model developed for extracting structured information from English resumes and CVs.

The model is part of the AuraATS research project, which explores efficient resume understanding and privacy-oriented inference for Applicant Tracking Systems.

It recognizes professional and personal resume entities, including candidate names, contact details, work experience, educational qualifications, technical skills, certifications, and languages.

V3-A builds upon the previous AuraATS MiniLM V2 checkpoint through additional fine-tuning and experimental evaluation.

### Key Capabilities

- Named entity recognition for 13 resume categories.
- BIO token classification using 27 labels.
- Efficient MiniLM transformer architecture.
- ONNX FP32 inference.
- Dynamic INT8 model quantization.
- Experimental browser-based inference support.
- Structured resume extraction through a separate Python pipeline.
- Audited evaluation and research documentation.

**Important:** This model is a research prototype, not an independently validated automated hiring-decision system.

---

## 2. Model Architecture

| Property | Verified specification |
|---|---|
| Architecture | `BertForTokenClassification` |
| Transformer family | MiniLM / BERT-compatible |
| Transformer layers | 12 |
| Hidden dimensions | 384 |
| Attention heads | 12 |
| Model parameters | 33,222,555 |
| Named entity categories | 13 |
| BIO classification labels | 27 |
| Reference sequence length | 256 tokens |
| Language | English |
| Reference model | ONNX FP32 |
| Optimized model | Dynamic ONNX INT8 |

### Processing Architecture

```text
              RESUME TEXT
                   |
                   v
           WordPiece Tokenizer
                   |
                   v
         Input IDs + Attention Mask
                   |
                   v
           MiniLM Transformer
              (12 Layers)
                   |
                   v
         Token Classification Head
                   |
                   v
              27 BIO Labels
                   |
                   v
             Entity Decoding
                   |
                   v
           Structured Entity Data
```

The experimental Python inference pipeline supports overlapping windows for longer resume text, with a maximum window length of 256 tokens and a 64-token overlap.

---

## 3. Supported Entity Categories

| Entity | Description | Example |
|---|---|---|
| NAME | Candidate name | Sarah Johnson |
| EMAIL | Email address | sarah@example.com |
| PHONE | Contact number | +1 415 555 0182 |
| LOCATION | Geographic location | San Francisco, CA |
| COMPANY | Employer or organization | BrightTech Solutions |
| TITLE | Professional job title | Senior Data Analyst |
| DATE | Employment or education date | January 2022 |
| DEGREE | Academic degree | Master of Science |
| INSTITUTION | Educational institution | Stanford University |
| FIELD | Field of study | Data Science |
| SKILL | Technical or professional skill | Python, SQL |
| CERT | Professional certification | AWS Certified Developer |
| LANGUAGE | Human language | English, Spanish |

Each entity category has `B-` and `I-` labels, alongside the `O` label.

**Total output labels: 27.**

The neural model predicts entity labels, not complete employment relationships or automatically linked work-experience records.

---

## 4. Dataset and Evaluation Methodology

The model was evaluated using a recovered multi-entity resume NER development-validation dataset associated with the `oksomu/resume-ner` source.

### Verified Dataset Statistics

| Measurement | Value |
|---|---:|
| Validation resumes | 652 |
| Tokenized validation windows | 740 |
| Supervised token positions | 66,713 |
| Unique supervised words | 66,713 |
| Gold entity spans | 14,596 |

The evaluation uses strict BIO entity-span matching.

A prediction is counted as correct only when its entity type and span boundaries match the gold annotations.

Overlapping token windows are consolidated using original word indices to avoid counting the same supervised word multiple times.

### Evaluation Limitations

These results come from a recovered development-validation set, not a fully independent real-world benchmark.

The validation source was used during model selection, and potential overlap with earlier V2 development data cannot be excluded.

Therefore, the results may overestimate performance on genuinely unseen resumes.

---

## 5. Verified Model Performance

The ONNX FP32 and INT8 models were freshly evaluated in Kaggle using actual model predictions and gold BIO annotations.

The results were calculated from true positives, false positives, and false negatives.

### Strict Entity-Level Evaluation

| Metric | V3-A FP32 | V3-A INT8 |
|---|---:|---:|
| True Positives | 14,200 | 14,144 |
| False Positives | 459 | 465 |
| False Negatives | 396 | 452 |
| Precision | **96.8688%** | 96.8170% |
| Recall | **97.2869%** | 96.9033% |
| Strict F1 | **97.0774%** | 96.8601% |

### Metric Formulas

**Precision**

`TP / (TP + FP)`

**Recall**

`TP / (TP + FN)`

**F1 Score**

`2 × TP / (2 × TP + FP + FN)`

For FP32:

- TP = 14,200
- FP = 459
- FN = 396

Result: **97.0774% strict entity-span F1**.

For INT8:

- TP = 14,144
- FP = 465
- FN = 452

Result: **96.8601% strict entity-span F1**.

The INT8 variant decreases F1 by **0.2173 percentage points** relative to FP32 on this evaluation.

An earlier provisional INT8 F1 of 96.89% has been superseded by the fresh calculation.

---

## 6. Per-Entity Performance

The following values come from the verified FP32 and INT8 evaluation.

| Entity | Gold support | FP32 F1 | INT8 F1 |
|---|---:|---:|---:|
| CERT | 125 | 94.262% | 90.688% |
| COMPANY | 1,296 | 96.685% | 96.262% |
| DATE | 2,538 | 98.116% | 97.766% |
| DEGREE | 779 | 96.643% | 96.954% |
| EMAIL | 636 | 95.378% | 95.639% |
| FIELD | 615 | 99.267% | 98.858% |
| INSTITUTION | 926 | 97.067% | 97.167% |
| LANGUAGE | 1 | 0.000% | 0.000% |
| LOCATION | 658 | 98.775% | 98.852% |
| NAME | 652 | 99.005% | 98.928% |
| PHONE | 628 | 100.000% | 100.000% |
| SKILL | 4,610 | 96.648% | 96.283% |
| TITLE | 1,132 | 93.695% | 93.788% |

### Entity Coverage Considerations

`LANGUAGE` has only one positive gold entity in this evaluation, and neither model extracted it correctly.

Consequently, language-extraction performance cannot be established reliably from this dataset.

Similarly, the 100% PHONE F1 reflects only the evaluated annotated examples and does not establish error-free extraction across real resumes.

---

## 7. Training Methodology

V3-A was initialized from:

**Base checkpoint:** `sanaullah7964/AuraATS-Resume-Parser-MiniLM-V2`

Two additional fine-tuning experiments were performed.

### Experiment A — Full Fine-Tuning

All transformer layers and the token-classification head were fine-tuned.

### Experiment B — Partial Fine-Tuning

Lower transformer layers were frozen while the upper four transformer layers and classification head were fine-tuned.

### Verified Training Configuration

| Parameter | Experiment A | Experiment B |
|---|---:|---:|
| Initial learning rate | 1e-5 | 1.5e-5 |
| Batch size | 16 | 16 |
| Gradient accumulation | 2 | 2 |
| Weight decay | 0.01 | 0.01 |
| Warmup ratio | 0.1 | 0.1 |
| Completed epochs | 4 | 4 |
| Best checkpoint epoch | 4 | 2 |
| Best validation F1 | **97.0774%** | 96.6589% |
| Recorded training duration | 89.6351 seconds | 46.7729 seconds |

### Checkpoint Selection

Experiment A achieved its highest development-validation F1 at epoch 4.

Experiment B achieved its highest F1 at epoch 2, even though all four epochs were completed.

The saved best checkpoint epochs were cross-checked against the original training-history CSV and checkpoint evaluation files.

**Selected release model: Experiment A (V3-A).**

Training duration includes recorded experiment time. The small difference between its total duration and summed epoch durations has not been attributed to specific operations.

---

## 8. ONNX Export and Quantization

The selected V3-A model was exported to ONNX.

Two deployment variants are available.

### FP32 ONNX

**File:** `onnx/model.onnx`

- Full-precision inference.
- Reference model for research and deployment.
- File size: **126.9654 MiB**.
- ONNX graph nodes: 1,024.
- Strict development-validation F1: **97.0774%**.

### Dynamic INT8 ONNX

**File:** `onnx/model_quantized.onnx`

- Dynamically quantized ONNX model.
- File size: **32.2761 MiB**.
- ONNX graph nodes: 1,295.
- `MatMulInteger` operators: 73.
- Strict development-validation F1: **96.8601%**.

### Quantization Comparison

| Measurement | Verified result |
|---|---:|
| FP32 file size | 126.9654 MiB |
| INT8 file size | 32.2761 MiB |
| Model-size reduction | **74.5788%** |
| F1 difference | -0.2173 percentage points |
| Documents with changed entity spans | 87 of 652 |

Both ONNX model files passed structural validation.

Their SHA-256 hashes were also checked against the previously audited model files.

INT8 offers a substantially smaller deployment footprint with a small measured reduction in overall strict entity F1.

---

## 9. CPU Inference Performance

The following results were recorded in the fresh Cell 47 CPU evaluation.

| Measurement | FP32 | INT8 |
|---|---:|---:|
| Mean inference-loop time per window | 46.838 ms | 39.970 ms |

The measurements use sequential batch-1 inference over validation windows.

They include inference-loop overhead and depend on the execution environment.

These are not standardized production benchmarks, browser benchmarks, or complete resume-to-JSON latency measurements.

---

## 10. Model Repository Structure

```text
AuraATS-Resume-Parser-MiniLM-V3/
│
├── README.md
├── config.json
├── tokenizer.json
├── tokenizer_config.json
├── special_tokens_map.json
├── vocab.txt
├── labels.json
│
├── onnx/
│   ├── model.onnx
│   └── model_quantized.onnx
│
├── browser_tokenizer/
│   ├── config.json
│   ├── tokenizer.json
│   ├── tokenizer_config.json
│   ├── special_tokens_map.json
│   └── vocab.txt
│
└── release_manifest.json
```

This Hugging Face repository focuses on ONNX model deployment.

The native trained checkpoint, Python inference scripts, complete research evidence, graphs, and architecture diagrams are maintained in a separate complete research archive.

---

## 11. Python ONNX Inference Example

The following code demonstrates raw token-level inference.

It does not implement full resume-to-JSON reconstruction.

```python
import numpy as np
import onnxruntime as ort

from huggingface_hub import hf_hub_download
from transformers import AutoTokenizer

repo = "sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3"

# Authentication may be required while the repository is private.

model_path = hf_hub_download(
    repo_id=repo,
    filename="onnx/model.onnx"
)

tokenizer = AutoTokenizer.from_pretrained(
    repo,
    use_fast=True
)

text = (
    "Sarah Johnson is a Data Analyst "
    "skilled in Python and SQL."
)

inputs = tokenizer(
    text,
    return_tensors="np",
    truncation=True,
    max_length=256
)

session = ort.InferenceSession(
    model_path,
    providers=["CPUExecutionProvider"]
)

outputs = session.run(
    None,
    {
        "input_ids": inputs["input_ids"].astype(np.int64),
        "attention_mask": inputs["attention_mask"].astype(np.int64)
    }
)

logits = outputs[0]
predicted_ids = logits.argmax(axis=-1)

print("Logits shape:", logits.shape)
print("Predicted label IDs:", predicted_ids[0].tolist())
```

For complete structured extraction, additional token alignment, BIO decoding, span reconstruction, and post-processing are required.

---

## 12. Browser Inference and Transformers.js

The project includes tokenizer assets intended for JavaScript-based inference.

Earlier experiments demonstrated:

- ONNX Runtime Web execution using WASM.
- Successful basic FP32 browser inference.
- Tokenizer parity on four short synthetic fixtures.

However, these browser tests were not re-run during the final Cell 46–50 evaluation and packaging audit.

**Full browser-local resume-to-JSON parity remains unverified**, including correct entity spans and character offsets.

Tokenizer compatibility alone does not establish production readiness of the complete JavaScript parsing pipeline.

---

## 13. Structured JSON Post-Processing

A separate experimental Python inference application supports structured entity output and optional heuristic cleanup.

Its functionality includes:

- Long-text windowing.
- Token classification.
- BIO entity reconstruction.
- Character-offset mapping.
- Email recovery.
- Phone number recovery.
- Education-field normalization.
- Certification-section handling.
- Language-section handling.

These post-processing functions are separate from the trained model weights.

Targeted synthetic regression tests have passed, but independent real-world field-level F1 for the full post-processing pipeline has not been established.

---

## 14. Research Evidence and Visualizations

The complete AuraATS V3 research archive includes:

- Original training summaries for Experiments A and B.
- Training-history CSV files.
- Best-checkpoint evaluation files.
- Fresh FP32 and INT8 ONNX evaluation reports.
- TP, FP, FN, Precision, Recall, and F1 calculations.
- Per-entity performance CSV.
- Model architecture verification.
- Quantization and model-size analysis.
- CPU inference measurements.
- 10 research and evaluation graphs.
- 3 architecture and deployment diagrams.
- File-integrity manifest and SHA-256 checksums.

The complete archive was verified using ZIP CRC and file-level SHA-256 checks.

These research artifacts are maintained separately from the ONNX-focused Hugging Face repository.

---

## 15. V2 and V3 Comparison Considerations

Previous AuraATS V2 development results are available from earlier experiments.

However, the original V2 checkpoint was not freshly re-evaluated during the final Cell 47 ONNX verification.

A previous recovered multi-entity validation result for V2 reported approximately **96.25% strict F1**.

The original V2 model repository also contains a **65.68% F1 result on a different 500-document development set**.

These results represent different evaluation settings and must not be combined into a single direct benchmark.

A rigorous V2-versus-V3 improvement claim requires both checkpoints to be evaluated on the same dataset using identical preprocessing and scoring.

---

## 16. Intended Uses

AuraATS V3-A is intended for:

- Resume NER research.
- Structured resume information extraction experiments.
- Educational Applicant Tracking System prototypes.
- Transformer fine-tuning research.
- ONNX optimization and quantization experiments.
- Privacy-oriented inference research.
- Browser-based model execution experiments.

It is not independently validated for autonomous applicant screening, candidate scoring, or employment decision-making.

---

## 17. Limitations and Responsible Use

### Generalization

The main evaluation uses a recovered development-validation dataset.

Independent accuracy on unseen resume sources has not been established.

### Document Formats

Multi-column resumes, unusual layouts, tables, scanned PDFs, and OCR-derived text may affect extraction quality.

### Language Coverage

English is the primary development language. Multilingual performance has not been independently evaluated.

### Entity Relationships

Flat NER output does not automatically reconstruct complete professional-experience records.

### Fairness

The model has not been evaluated for demographic fairness or downstream hiring outcomes.

### Privacy

Resumes may contain personally identifiable information.

Recommended precautions:

- Process authorized resumes in private environments.
- Avoid sending confidential resumes to public demonstrations.
- Review extracted fields before making decisions.
- Do not automatically reject or rank applicants solely on model outputs.
- Conduct independent accuracy and fairness evaluations before consequential use.

---

## 18. Provenance and Licensing

**Base model:** [AuraATS Resume Parser MiniLM V2](https://huggingface.co/sanaullah7964/AuraATS-Resume-Parser-MiniLM-V2)

**V3 model:** [AuraATS Resume Parser MiniLM V3](https://huggingface.co/sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3)

**Recovered training source reference:** `oksomu/resume-ner`

The licensing terms of the inherited checkpoint, underlying datasets, and applicable components require verification before commercial redistribution or deployment.

The `pending-license-verification` metadata is a descriptive placeholder and does not grant redistribution rights.

---

## 19. Verification Status

| Component | Status |
|---|---|
| Model architecture | Verified |
| 33,222,555 model parameters | Verified |
| 27 BIO labels / 13 entities | Verified |
| FP32 ONNX strict F1 | Freshly evaluated |
| INT8 ONNX strict F1 | Freshly evaluated |
| Per-entity metrics | Freshly calculated |
| Model sizes and quantization | Verified |
| Training A/B records | Cross-checked |
| Selected checkpoint epochs | Verified from logs |
| ZIP integrity | Verified |
| Independent real-world evaluation | Pending |
| Fresh same-set V2 baseline | Pending |
| Complete browser JSON parity | Pending |
| Post-processing independent F1 | Pending |
| Licensing verification | Pending |

---

## 20. Citation

**AuraATS Resume Parser — MiniLM V3-A.**

Experimental ONNX Research Release.

Hugging Face repository:  
https://huggingface.co/sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3

No peer-reviewed publication or DOI is claimed for this release.

---

**AuraATS — Resume Intelligence Research Project**

*Efficient, privacy-conscious resume understanding through transformer-based information extraction and optimized local inference.*