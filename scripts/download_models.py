import os
import sys
import hashlib
import json
import urllib.request
import time

MODELS_SPEC = {
    "resume-parser-v3": {
        "repo": "sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3",
        "target_dir": "models/resume-parser-v3",
        "files": [
            "onnx/model.onnx",
            "onnx/model_quantized.onnx",
            "config.json",
            "labels.json",
            "tokenizer.json",
            "tokenizer_config.json",
            "special_tokens_map.json",
            "vocab.txt",
            "release_manifest.json",
            "README.md",
            ".gitattributes",
            "browser_tokenizer/config.json",
            "browser_tokenizer/special_tokens_map.json",
            "browser_tokenizer/tokenizer.json",
            "browser_tokenizer/tokenizer_config.json",
            "browser_tokenizer/vocab.txt",
        ]
    },
    "semantic-minilm-v1": {
        "repo": "sanaullah7964/AuraATS-Semantic-MiniLM-V1",
        "target_dir": "models/semantic-minilm-v1",
        "files": [
            "onnx/model.onnx",
            "onnx/model_quantized.onnx",
            "model.safetensors",
            "1_Pooling/config.json",
            "config.json",
            "modules.json",
            "tokenizer.json",
            "tokenizer_config.json",
            "config_sentence_transformers.json",
            "sentence_bert_config.json",
            "README.md",
            ".gitattributes",
        ]
    }
}

def compute_sha256(filepath):
    h = hashlib.sha256()
    with open(filepath, "rb") as f:
        while chunk := f.read(1024 * 1024):
            h.update(chunk)
    return h.hexdigest()

def download_file(url, target_path, force=False):
    if os.path.exists(target_path) and os.path.getsize(target_path) > 0 and not force:
        return {
            "bytes": os.path.getsize(target_path),
            "sha256": compute_sha256(target_path),
            "skipped": True
        }

    os.makedirs(os.path.dirname(target_path), exist_ok=True)
    tmp_path = target_path + ".tmp"
    
    headers = {"User-Agent": "AuraATS-ModelDownloader/1.0"}
    hf_token = os.environ.get("HF_TOKEN") or os.environ.get("HUGGINGFACE_TOKEN") or os.environ.get("HF_ACCESS_TOKEN")
    for arg in sys.argv:
        if arg.startswith("--token="):
            hf_token = arg.split("=", 1)[1].strip()
    if hf_token:
        headers["Authorization"] = f"Bearer {hf_token}"
    req = urllib.request.Request(url, headers=headers)
    
    start_t = time.time()
    total_bytes = 0
    h = hashlib.sha256()
    
    with urllib.request.urlopen(req) as resp, open(tmp_path, "wb") as out_file:
        content_len = resp.headers.get("Content-Length")
        expected_len = int(content_len) if content_len else None
        
        while chunk := resp.read(1024 * 1024):
            out_file.write(chunk)
            h.update(chunk)
            total_bytes += len(chunk)
            
    if expected_len and total_bytes != expected_len:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)
        raise ValueError(f"Incomplete download for {target_path}: expected {expected_len} bytes, got {total_bytes}")
        
    os.replace(tmp_path, target_path)
    elapsed = max(0.001, time.time() - start_t)
    mb = total_bytes / (1024 * 1024)
    speed = mb / elapsed
    return {
        "bytes": total_bytes,
        "sha256": h.hexdigest(),
        "elapsed_seconds": round(elapsed, 2),
        "speed_mbps": round(speed, 2),
        "skipped": False
    }

def main():
    force = "--force" in sys.argv
    base_dir = os.getcwd()
    manifest_dir = os.path.join(base_dir, "scripts", "ml_training", "manifests")
    os.makedirs(manifest_dir, exist_ok=True)
    manifest_file = os.path.join(manifest_dir, "download_manifest.json")
    
    manifest_data = {
        "generated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "models": {}
    }
    
    all_success = True
    
    for model_key, spec in MODELS_SPEC.items():
        repo = spec["repo"]
        target_dir = os.path.join(base_dir, spec["target_dir"])
        print(f"\n==========================================")
        print(f"Checking model: {model_key} from {repo}")
        print(f"Target directory: {target_dir}")
        print(f"==========================================")
        
        manifest_data["models"][model_key] = {
            "repo": repo,
            "target_dir": spec["target_dir"],
            "files": {}
        }
        
        for rel_file in spec["files"]:
            target_path = os.path.join(target_dir, rel_file)
            url = f"https://huggingface.co/{repo}/resolve/main/{rel_file}"
            
            try:
                stats = download_file(url, target_path, force=force)
                if stats.get("skipped"):
                    print(f"   ✓ [ALREADY PRESENT] {rel_file:<35} ({stats['bytes']/(1024*1024):.2f} MB)")
                else:
                    print(f"   ✓ [DOWNLOADED]      {rel_file:<35} ({stats['bytes']/(1024*1024):.2f} MB) in {stats['elapsed_seconds']}s")
                manifest_data["models"][model_key]["files"][rel_file] = {
                    "status": "PASSED",
                    "path": os.path.join(spec["target_dir"], rel_file),
                    "bytes": stats["bytes"],
                    "sha256": stats["sha256"]
                }
            except Exception as e:
                print(f"   ✗ [FAILED]          {rel_file}: {e}")
                manifest_data["models"][model_key]["files"][rel_file] = {
                    "status": "FAILED",
                    "error": str(e)
                }
                all_success = False
                
    with open(manifest_file, "w") as f:
        json.dump(manifest_data, f, indent=2)
        
    print(f"\nManifest saved to: {manifest_file}")
    if not all_success:
        print("\n❌ ERROR: Some files failed to download.")
        sys.exit(1)
    else:
        print("\n🎉 SUCCESS: All model files verified and ready for offline inference!")

if __name__ == "__main__":
    main()
