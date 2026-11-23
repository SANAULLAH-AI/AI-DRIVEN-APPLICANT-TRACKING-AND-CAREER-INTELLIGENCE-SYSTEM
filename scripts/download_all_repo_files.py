import os
import sys
import hashlib
import json
import urllib.request
import time

REPOS = {
    "resume-parser-v3": {
        "repo": "sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3",
        "target_dir": "models/resume-parser-v3",
        "files": [
            "onnx/model.onnx",
            "onnx/model_quantized.onnx",
            "config.json",
            "labels.json",
            "release_manifest.json",
            "special_tokens_map.json",
            "tokenizer.json",
            "tokenizer_config.json",
            "vocab.txt",
            "README.md",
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
            "1_Pooling/config.json",
            "config.json",
            "config_sentence_transformers.json",
            "modules.json",
            "sentence_bert_config.json",
            "tokenizer.json",
            "tokenizer_config.json",
            "README.md",
        ]
    }
}

def compute_sha256(filepath):
    h = hashlib.sha256()
    with open(filepath, "rb") as f:
        while chunk := f.read(1024 * 1024):
            h.update(chunk)
    return h.hexdigest()

def download_file(url, target_path):
    os.makedirs(os.path.dirname(target_path), exist_ok=True)
    tmp_path = target_path + ".tmp"
    
    headers = {"User-Agent": "AuraATS-FullDownloader/2.0"}
    req = urllib.request.Request(url, headers=headers)
    
    start_t = time.time()
    total_bytes = 0
    h = hashlib.sha256()
    
    with urllib.request.urlopen(req, timeout=120) as resp, open(tmp_path, "wb") as out_file:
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
    elapsed = time.time() - start_t
    mb = total_bytes / (1024 * 1024)
    speed = mb / max(0.001, elapsed)
    return {
        "bytes": total_bytes,
        "sha256": h.hexdigest(),
        "elapsed_seconds": round(elapsed, 2),
        "speed_mbps": round(speed, 2)
    }

def main():
    base_dir = os.getcwd()
    manifest_dir = os.path.join(base_dir, "models", "manifests")
    os.makedirs(manifest_dir, exist_ok=True)
    manifest_file = os.path.join(manifest_dir, "full_model_manifest.json")
    
    manifest_data = {
        "generated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "models": {}
    }
    
    all_success = True
    
    for model_key, spec in REPOS.items():
        repo = spec["repo"]
        target_dir = os.path.join(base_dir, spec["target_dir"])
        print(f"\n==========================================")
        print(f"DOWNLOADING COMPLETE REPO: {model_key} from {repo}")
        print(f"Target Directory: {target_dir}")
        print(f"Files to download: {len(spec['files'])}")
        print(f"==========================================")
        
        manifest_data["models"][model_key] = {
            "repo": repo,
            "target_dir": spec["target_dir"],
            "files": {}
        }
        
        for rel_file in spec["files"]:
            target_path = os.path.join(target_dir, rel_file)
            
            # If already downloaded and valid non-empty file, compute sha and keep
            if os.path.exists(target_path) and os.path.getsize(target_path) > 0:
                # For big ONNX files, verify size
                stat_size = os.path.getsize(target_path)
                # If onnx model and size is reasonable, keep
                if "onnx/model" in rel_file and stat_size < 10_000_000:
                    pass # Need re-download
                else:
                    sha = compute_sha256(target_path)
                    print(f"-> Already present: {rel_file} ({stat_size:,} bytes, SHA: {sha[:16]}...)")
                    manifest_data["models"][model_key]["files"][rel_file] = {
                        "status": "PASSED",
                        "path": os.path.join(spec["target_dir"], rel_file),
                        "bytes": stat_size,
                        "sha256": sha,
                        "cached": True
                    }
                    continue

            url = f"https://huggingface.co/{repo}/resolve/main/{rel_file}"
            print(f"-> Downloading {rel_file} from {url}...")
            
            try:
                stats = download_file(url, target_path)
                print(f"   ✓ Done: {stats['bytes']:,} bytes ({(stats['bytes']/(1024*1024)):.2f} MB) in {stats['elapsed_seconds']}s ({stats['speed_mbps']} MB/s)")
                print(f"   SHA256: {stats['sha256']}")
                manifest_data["models"][model_key]["files"][rel_file] = {
                    "status": "PASSED",
                    "path": os.path.join(spec["target_dir"], rel_file),
                    "bytes": stats["bytes"],
                    "sha256": stats["sha256"],
                    "elapsed_seconds": stats["elapsed_seconds"],
                    "cached": False
                }
            except Exception as e:
                print(f"   ✗ FAILED {rel_file}: {e}")
                manifest_data["models"][model_key]["files"][rel_file] = {
                    "status": "FAILED",
                    "error": str(e)
                }
                all_success = False
                
    with open(manifest_file, "w") as f:
        json.dump(manifest_data, f, indent=2)
        
    print(f"\n==========================================")
    print(f"Manifest written to: {manifest_file}")
    if all_success:
        print("✓ ALL MODEL FILES DOWNLOADED AND VERIFIED SUCCESSFULLY!")
    else:
        print("✗ ERROR: Some files failed to download.")
        sys.exit(1)

if __name__ == "__main__":
    main()
