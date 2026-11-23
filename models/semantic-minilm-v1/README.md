---
language: en
library_name: sentence-transformers
pipeline_tag: sentence-similarity
tags:
  - sentence-transformers
  - sentence-embeddings
  - resume-matching
  - job-matching
  - semantic-search
  - information-retrieval
  - minilm
  - onnx
  - quantization
  - research
base_model: sentence-transformers/all-MiniLM-L6-v2
---

# AuraATS Semantic MiniLM V1

### Fine-Tuned Resume–Job Semantic Embedding Model

**Project:** AuraATS — Privacy-Oriented Resume Analysis and Applicant Tracking Research System  
**Model Type:** Sentence Embedding / Semantic Retrieval  
**Base Model:** `sentence-transformers/all-MiniLM-L6-v2`  
**Embedding Dimension:** 384  
**Architecture:** Six-layer MiniLM Transformer  
**Training Method:** Supervised Triplet Margin Fine-Tuning  
**Inference:** PyTorch, ONNX Runtime, JavaScript WebAssembly  
**Development Status:** Research prototype — experimental validation completed; production validation pending

---

## 1. Model Overview

AuraATS Semantic MiniLM V1 is a domain-adapted sentence embedding model developed to investigate semantic matching between candidate resumes and job descriptions.

It builds upon the pretrained `all-MiniLM-L6-v2` sentence embedding architecture and has been independently fine-tuned using supervised resume–job relevance triplets.

Rather than relying exclusively on exact keyword overlap, the model represents resume content and job requirements as dense numerical vectors, allowing their semantic similarity to be estimated through cosine similarity.

The model is designed as one component of the broader AuraATS system, which also includes a separately trained resume information extraction model.

### Core Capabilities

- Generate 384-dimensional semantic embeddings.
- Represent resumes and job descriptions within a shared embedding space.
- Compare candidate experience with job requirements using cosine similarity.
- Support experiments in candidate ranking and semantic retrieval.
- Provide an embedding backbone for skill-oriented matching pipelines.
- Support local ONNX inference without requiring an external embedding API.
- Enable research into lightweight, privacy-conscious applicant tracking workflows.

The model produces embeddings and similarity scores. It does **not** independently determine hiring eligibility, generate verified skill-gap explanations, or make reliable employment decisions.

---

## 2. Model Architecture

| Property | Specification |
|---|---|
| Base architecture | MiniLM-L6 |
| Transformer layers | 6 |
| Hidden dimension | 384 |
| Attention heads | 12 |
| Embedding output | 384 dimensions |
| Maximum input length | 256 tokens |
| Pooling | Attention-mask-weighted mean pooling |
| Normalization | L2 |
| Similarity function | Cosine similarity |
| Fine-tuning objective | Cosine-distance triplet margin loss |
| ONNX opset | 17 |
| Available inference variants | FP32 and dynamic INT8 |

### Embedding Generation

Input text is tokenized and processed through the MiniLM encoder. Token representations are aggregated using attention-mask-weighted mean pooling, excluding padding tokens from the average.

The resulting sentence embedding is L2-normalized before being used in cosine similarity calculations.

Both exported ONNX inference graphs include pooling and normalization, producing the final 384-dimensional embedding directly.

---

## 3. Research Objective

The primary research objective is to investigate whether supervised domain-specific fine-tuning improves resume–job semantic relevance ranking compared with the original pretrained sentence embedding model.

The research additionally evaluates:

1. Semantic retrieval performance before and after fine-tuning.
2. Relevance separation across Good Fit, Potential Fit, and No Fit labels.
3. Generalization to an external resume–job dataset.
4. Statistical robustness of external ranking comparisons.
5. Numerical and retrieval-quality effects of ONNX quantization.
6. CPU inference latency and model size.
7. Feasibility of local JavaScript WebAssembly inference.

These experiments investigate model behavior and technical feasibility; they do not establish real-world hiring effectiveness.

---

## 4. Training Dataset

**Primary dataset:** [cnamuangtoun/resume-job-description-fit](https://huggingface.co/datasets/cnamuangtoun/resume-job-description-fit)

**Dataset revision:** `08978e21714984bb417547d2c0f9b477f5298163`

The dataset provides three fields:

- `resume_text`
- `job_description_text`
- `label`

Its relevance categories are:

| Label | Training interpretation |
|---|---|
| Good Fit | Positive resume–job relationship |
| Potential Fit | Partially relevant relationship |
| No Fit | Negative resume–job relationship |

The source dataset's license was not specified in the inspected metadata. Its labels were not independently verified through human annotation during this research.

### Data Cleaning and Splitting

| Dataset statistic | Count |
|---|---:|
| Original source training pairs | 6,241 |
| Conflicting-label rows removed | 12 |
| Duplicate pair removed | 1 |
| Cleaned source pairs | 6,228 |
| Training pairs | 5,330 |
| Development validation pairs | 898 |
| Unique training resumes | 545 |
| Unique validation resumes | 97 |
| Shared resumes between training and validation | 0 |
| Shared job descriptions | 221 |

The development split was created using resume-level grouping, ensuring that the same normalized resume did not appear in both training and validation.

However, some job descriptions were shared between the splits. Therefore, the development evaluation should not be described as fully document-independent.

---

## 5. Supervised Triplet Construction

Training examples were constructed as:

**Anchor:** Candidate resume  
**Positive:** Job description labeled Good Fit  
**Negative:** Job description labeled No Fit

The model was optimized to assign greater semantic similarity to the positive job than to the negative job.

Potential Fit examples were not treated as negative pairs.

### Triplet Dataset

| Statistic | Training | Validation |
|---|---:|---:|
| Total resumes | 545 | 97 |
| Eligible resumes | 349 | 64 |
| Excluded resumes | 196 | 33 |
| Generated triplets | 1,672 | 304 |

A maximum of six triplets was sampled per eligible resume using a reproducible random seed.

Triplets sharing the same resume are not statistically independent observations.

---

## 6. Fine-Tuning Configuration

| Hyperparameter | Value |
|---|---|
| Pretrained checkpoint | `sentence-transformers/all-MiniLM-L6-v2` |
| Training epochs | 3 |
| Batch size | 8 |
| Gradient accumulation | 2 |
| Learning rate | 2e-5 |
| Weight decay | 0.01 |
| Triplet margin | 0.15 |
| Warmup ratio | 0.10 |
| Optimizer | AdamW |
| Learning-rate schedule | Linear decay with warmup |
| Maximum sequence length | 256 |
| Random seed | 42 |
| Training hardware | Kaggle Tesla T4 GPU |
| Model selection | Minimum validation triplet loss |

### Training Results

| Epoch | Training loss | Validation loss | Training triplet accuracy | Validation triplet accuracy |
|---|---:|---:|---:|---:|
| 1 | 0.065575 | 0.052119 | 82.36% | 84.87% |
| 2 | 0.023694 | 0.045242 | 94.92% | 88.49% |
| 3 | 0.014211 | 0.044104 | 97.25% | 88.82% |

**Selected checkpoint:** Epoch 3  
**Total optimizer steps:** 315  
**Recorded training duration:** 68.92 seconds

Triplet accuracy represents the proportion of evaluated triplets where positive similarity exceeds negative similarity. It is not an estimate of real-world hiring or job-matching accuracy.

---

## 7. Development Evaluation

The pretrained and fine-tuned models were compared using the same 898 development pairs.

Metrics included:

- Recall@1
- Recall@5
- Mean Reciprocal Rank (MRR)
- Normalized Discounted Cumulative Gain (nDCG@5)
- Good Fit ROC-AUC

For binary retrieval metrics, Good Fit was considered relevant. Graded nDCG used relevance levels of 0, 1, and 2 for No Fit, Potential Fit, and Good Fit respectively.

### Pretrained vs Fine-Tuned Performance

| Metric | Pretrained MiniLM | AuraATS Fine-Tuned | Difference |
|---|---:|---:|---:|
| Recall@1 | 0.2411 | **0.3198** | +0.0787 |
| Recall@5 | 0.7104 | **0.8266** | +0.1162 |
| MRR | 0.5956 | **0.7896** | +0.1941 |
| nDCG@5 | 0.6609 | **0.8174** | +0.1565 |
| Good Fit ROC-AUC | 0.6162 | **0.7966** | +0.1804 |

The fine-tuned model improved all five measured development metrics.

### Similarity Distributions

| Label | Mean cosine similarity |
|---|---:|
| Good Fit | 0.4062 |
| Potential Fit | 0.2859 |
| No Fit | 0.1663 |

The model assigned greater average similarity to Good Fit pairs than to No Fit pairs.

These results should be interpreted with caution because the evaluation uses restricted sets of labeled candidate jobs. There were 97 development resumes, of which 66 had at least one Good Fit candidate. Candidate-pool sizes ranged from one to 38 jobs.

The validation data was also used for checkpoint selection, so these results are not an untouched independent test.

---

## 8. Official Test Set Integrity

An audit of the primary dataset's official test split identified substantial resume-level overlap with previously used data.

| Integrity check | Result |
|---|---:|
| Official test pairs | 1,759 |
| Pairs sharing training resumes | 1,514 |
| Pairs sharing validation resumes | 244 |
| Resume-isolated pairs | 1 |
| Independent Good Fit pairs | 0 |

Because only one isolated No Fit pair remained, this split could not support meaningful independent ranking evaluation under the experiment's resume-disjointness protocol.

No independent ranking-performance claim is made from this official test split.

---

## 9. External Benchmark and Generalization

**External dataset:** [rahulrajpu676/job-resume-matching](https://huggingface.co/datasets/rahulrajpu676/job-resume-matching)

**Revision:** `2be32581a2b5dc8346618e7e15d3acd4dabc0d5d`

The benchmark contains:

| Property | Count |
|---|---:|
| Candidate profiles | 9,544 |
| Job descriptions | 1,167 |
| Scored resume–job pairs | 122,560 |
| Unique resumes represented in scored pairs | 9,532 |
| Unique jobs represented in scored pairs | 1,164 |
| Ranking queries evaluated | 9,472 |

No exact normalized resume or job-description overlap was identified with the primary training and development datasets.

However, exact overlap checks do not rule out near-duplicate content or shared underlying sources.

### External Results

The benchmark's `final_score` is an automated/composite reference signal rather than independently verified human relevance ground truth.

| Metric | Pretrained | Fine-Tuned |
|---|---:|---:|
| Global Spearman correlation | **0.1982** | 0.1393 |
| Mean query Spearman | **0.1562** | 0.1196 |
| Original-score nDCG@5 | **0.9652** | 0.9635 |
| Normalized-reference nDCG@5 | **0.6804** | 0.6648 |

**The fine-tuned model performed worse than the pretrained backbone on this external reference-score benchmark.**

This is an important limitation: the development improvements did not generalize to stronger agreement with the benchmark's composite matching scores.

The findings may be affected by domain shift, label construction, evaluation differences, or training-data-specific learning. The experiments do not conclusively establish which factor caused the degradation.

### Statistical Robustness

A paired query-level bootstrap with 2,000 resamples produced:

| Metric | Fine-Tuned − Pretrained | 95% Confidence Interval |
|---|---:|---:|
| Mean query Spearman | −0.03657 | [−0.04355, −0.03008] |
| Normalized nDCG@5 | −0.01558 | [−0.01809, −0.01295] |

The confidence intervals were below zero under the bootstrap assumptions, providing evidence of lower reference-score agreement on the evaluated benchmark.

These statistics do not establish performance against independent human hiring judgments.

---

## 10. ONNX Model Export

AuraATS Semantic MiniLM V1 was exported to ONNX for local inference.

The exported graph includes:

1. Transformer encoder computation.
2. Attention-mask-weighted mean pooling.
3. L2 normalization.
4. Final 384-dimensional embedding output.

### FP32 Verification

The FP32 model was evaluated against PyTorch using ONNX Runtime CPU.

Verified sequence lengths included 16, 32, 64, 128, and 256 tokens, across multiple batch sizes.

**Maximum observed absolute numerical difference:** approximately `1.34e-7`

**Mean embedding cosine similarity:** approximately `1.0`

FP32 ONNX numerical parity passed the tested configurations.

---

## 11. INT8 Quantization

Dynamic INT8 quantization was investigated to reduce model size and improve inference efficiency.

### Quantization Results

| Variant | Size | Reduction vs FP32 | Mean FP32 cosine |
|---|---:|---:|---:|
| FP32 | 86.19 MiB | — | 1.0000 |
| Initial INT8 | 21.81 MiB | 74.69% | 0.9224 |
| QUInt8 MatMul | 55.91 MiB | 35.14% | 0.9663 |
| **Per-channel INT8 MatMul** | **56.01 MiB** | **35.02%** | **0.9875** |

Per-channel INT8 MatMul was selected as the preferred quantized candidate for subsequent evaluation.

The optimization improved numerical agreement relative to the initial INT8 configuration, although the minimum observed embedding cosine remained below the diagnostic target of 0.99.

### Retrieval Quality Retention

| Metric | FP32 | INT8 |
|---|---:|---:|
| Recall@1 | 0.31978 | 0.35211 |
| Recall@5 | 0.82661 | 0.82093 |
| MRR | 0.78965 | 0.78586 |
| nDCG@5 | 0.81741 | 0.81978 |
| ROC-AUC | 0.79656 | 0.79670 |

The quantized model broadly preserved development-set retrieval performance, but individual embeddings and rankings were not identical.

**Top-1 ranking agreement:** 90.72%

These results do not establish equivalent performance on unseen human-labeled data.

---

## 12. CPU Inference Benchmark

Experiments used ONNX Runtime CPU execution with a single inference thread, warm-up runs, and repeated latency measurements.

| Batch / Sequence | FP32 median | INT8 median | Speedup |
|---|---:|---:|---:|
| Batch 1 / 64 tokens | 14.35 ms | 12.25 ms | 1.17× |
| Batch 1 / 256 tokens | 65.51 ms | 61.16 ms | 1.07× |
| Batch 8 / 64 tokens | 107.97 ms | 91.76 ms | 1.18× |
| Batch 8 / 256 tokens | 601.66 ms | 550.46 ms | 1.09× |

The INT8 model was faster in all measured configurations.

However, the observed peak process-level RSS did not demonstrate a reduction in RAM consumption. File-size savings should not be interpreted as guaranteed runtime memory savings.

---

## 13. JavaScript and Local Inference

JavaScript inference was evaluated using Node.js v20.19.0 and ONNX Runtime Web's WebAssembly backend.

Both FP32 and INT8 models successfully:

- Loaded through the JavaScript runtime.
- Accepted tokenized text input.
- Produced 384-dimensional finite vectors.
- Returned approximately unit-normalized embeddings.
- Supported cosine similarity calculation.

### WASM Verification

| Test | FP32 | INT8 |
|---|---|---|
| Model execution | Passed | Passed |
| Embedding dimension | 384 | 384 |
| Vector normalization | Passed | Passed |
| Node.js WASM inference | Passed | Passed |
| Chrome/Firefox browser verification | Pending | Pending |

Actual browser compatibility, including loading behavior and performance on supported browsers, has not yet been verified.

### Python Example

```python
from sentence_transformers import SentenceTransformer

model = SentenceTransformer("PATH_TO_AURAATS_MODEL")

resume = "Software engineer experienced in Python, NLP, and machine learning."
job = "Seeking an NLP engineer with Python and machine learning experience."

embeddings = model.encode(
    [resume, job],
    normalize_embeddings=True
)

similarity = float(embeddings[0] @ embeddings[1])

print("Cosine similarity:", similarity)
```

This example demonstrates similarity inference. The score is not a calibrated probability of job fit.

---

## 14. Integration with AuraATS

The intended AuraATS architecture uses two independently developed models:

**Model 1 — Resume Information Extraction**

Extracts structured resume information such as skills, education, work experience, job titles, and associated entities.

**Model 2 — Semantic Embedding**

Generates vector representations to compare relevant resume sections with job requirements.

### Proposed End-to-End Workflow

1. Parse candidate resume text into relevant structured sections.
2. Extract and normalize skills and experience information.
3. Generate semantic embeddings for resume sections and job requirements.
4. Compare embeddings using cosine similarity.
5. Rank relevant job matches or requirements.
6. Combine semantic similarity with explicit skill and qualification checks.
7. Produce evidence-backed matching and skill-gap information.

The full workflow, including section-aware processing, candidate ranking, privacy safeguards, and skill-gap explanations, requires separate integration and end-to-end validation.

---

## 15. Limitations and Responsible Use

### Data Limitations

- Primary training labels were not independently human-verified.
- Training dataset licensing remains unresolved.
- Development data shares some job descriptions with training.
- The original official test split exhibited substantial resume overlap.
- External scores are automated/composite relevance signals.

### Model Limitations

- Inputs are truncated to 256 tokens.
- Complete long-resume chunking and aggregation are not yet validated.
- Domain-specific fine-tuning reduced external reference-score agreement.
- Cosine similarity is not a calibrated hiring suitability probability.
- Missing skill identification requires additional structured logic.
- Fairness and demographic bias have not been established through independent evaluation.

### Deployment Limitations

- ONNX CPU execution was verified.
- Node.js WebAssembly inference was verified.
- Actual browser execution and supported-device performance remain unverified.
- The current experimental evidence does not establish production readiness.

### Responsible Use

This model should support research and human-reviewed information retrieval, not independently determine whether a candidate should be accepted, rejected, shortlisted, or hired.

Additional fairness, privacy, security, data-quality, and human oversight evaluations are required before employment-related deployment.

---

## 16. Reproducibility

Experiment artifacts include:

- Training configurations and history.
- Dataset-cleaning and split manifests.
- Triplet construction details.
- Baseline and fine-tuned evaluation metrics.
- External ranking comparisons.
- Bootstrap analysis outputs.
- ONNX export and quantization reports.
- CPU performance measurements.
- JavaScript WASM verification.
- Academic visualizations and research documentation.

**Random seed:** 42

**Core frameworks:** PyTorch, Transformers, Sentence Transformers, ONNX, ONNX Runtime, and ONNX Runtime Web.

Results should be reproduced using the recorded dataset revisions, saved preprocessing protocol, fine-tuned checkpoint, and reported evaluation procedures.

---

## 17. References

1. Reimers, N., & Gurevych, I. (2019). *Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks.* EMNLP-IJCNLP. https://arxiv.org/abs/1908.10084
2. Wang, W., et al. (2020). *MiniLM: Deep Self-Attention Distillation for Task-Agnostic Compression of Pre-Trained Transformers.* NeurIPS. https://arxiv.org/abs/2002.10957
3. Wang, W., et al. (2021). *MiniLMv2: Multi-Head Self-Attention Relation Distillation for Compressing Pretrained Transformers.* ACL Findings. https://arxiv.org/abs/2012.15828
4. Järvelin, K., & Kekäläinen, J. (2002). *Cumulated Gain-Based Evaluation of IR Techniques.* ACM Transactions on Information Systems. https://doi.org/10.1145/582415.582418
5. Jacob, B., et al. (2018). *Quantization and Training of Neural Networks for Efficient Integer-Arithmetic-Only Inference.* CVPR. https://arxiv.org/abs/1712.05877

---

## 18. Licensing and Distribution

The model is derived from `sentence-transformers/all-MiniLM-L6-v2` and fine-tuned using a third-party resume–job dataset whose licensing conditions were not clearly specified in the inspected metadata.

No new blanket license or unrestricted redistribution permission is claimed for the fine-tuned weights or associated data.

Before publicly distributing model weights, validate the applicable permissions and consider the privacy implications of any training data.

---

## 19. Project Status

**Completed:** Fine-tuning, development evaluation, external reference-score evaluation, statistical robustness analysis, FP32 ONNX export, INT8 quantization, CPU benchmarking, Node.js WASM testing, and experimental documentation.


**Research conclusion:** AuraATS Semantic MiniLM V1 demonstrates measurable development-set improvements from supervised fine-tuning and feasible compact local inference. However, its reduced agreement on an external automated-score benchmark highlights the importance of further generalization testing before real-world deployment.

---

**AuraATS — Resume Intelligence and Semantic Matching Research**