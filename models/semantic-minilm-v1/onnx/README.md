# AuraATS Semantic MiniLM V1 - ONNX Models Directory

This folder contains the compiled ONNX model graphs for semantic sentence embeddings:

| File | Precision | Byte Size | SHA-256 Checksum | Description |
| :--- | :--- | :--- | :--- | :--- |
| **`model.onnx`** | FP32 (Full) | **90,379,894 bytes (86.19 MB)** | `f89c93594b3bf4cd0c407181a90175dc39d55e7933b556e9a1ba7ce1e19a7fbf` | Full precision Sentence Transformer ONNX graph |
| **`model_quantized.onnx`** | INT8 (Quantized) | **58,727,864 bytes (56.01 MB)** | `ce755f55970d43ce456e599f82809732e3538ca305e37a0cd5196397a3f7f8f9` | Fast INT8 quantized ONNX graph |

### Model Architecture & Tensors:
- **Base Architecture:** MiniLM-L6-v2 Sentence Transformer
- **Input Tensors:** `[input_ids, attention_mask, token_type_ids]`
- **Output Tensors:** `[sentence_embedding]` (Shape: `[batch_size, 384]`)
- **Embedding Dimensions:** 384
- **Pooling & Normalization:** Mean Pooling with Euclidean Unit L2 Norm
- **Hugging Face Source:** [sanaullah7964/AuraATS-Semantic-MiniLM-V1](https://huggingface.co/sanaullah7964/AuraATS-Semantic-MiniLM-V1/tree/main/onnx)
