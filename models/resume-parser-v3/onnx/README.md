# AuraATS Resume Parser MiniLM V3 - ONNX Models Directory

This folder contains the compiled ONNX model graphs for fine-tuned resume parsing (Token Classification):

| File | Precision | Byte Size | SHA-256 Checksum | Description |
| :--- | :--- | :--- | :--- | :--- |
| **`model.onnx`** | FP32 (Full) | **133,132,845 bytes (126.97 MB)** | `179daf971e71fe31fb91f8d87161f1a20eae8820d274abec2cd19655405faaa3` | Primary unquantized ONNX model graph |
| **`model_quantized.onnx`** | INT8 (Quantized) | **33,843,930 bytes (32.28 MB)** | `8b677c81aad8b81f0792e288a3db9e9914f427190e53b0ff635610d7fa0c4dfd` | Low-latency quantized model graph |

### Model Architecture & Tensors:
- **Base Architecture:** MiniLM-L12 (12 layers, 384 hidden dimensions, 12 attention heads)
- **Input Tensors:** `[input_ids, attention_mask]`
- **Output Tensors:** `[logits]` (Shape: `[batch_size, sequence_length, 27]`)
- **Number of BIO Entity Classes:** 27
- **Hugging Face Source:** [sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3](https://huggingface.co/sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3/tree/main/onnx)
