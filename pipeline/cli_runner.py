"""
Unified Command-Line Interface and API Bridge for Python Architecture
Part of FYP Blueprint Layer 5: Web Application & System Pipeline Integration

Acts as the executable interface between Express Node.js and the Python ML Core.
Supports:
- python3 pipeline/cli_runner.py --task status
- python3 pipeline/cli_runner.py --task pipeline_run --input-json '{"resume": "...", "job": "..."}'
- python3 pipeline/cli_runner.py --task ablation_run
- python3 pipeline/cli_runner.py --task model_spec
"""

import sys
import os
import json
import argparse
from typing import Dict, Any

# Ensure workspace root is in sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from pipeline.pii_protector import PIIProtector
from pipeline.slm_extractor import SLMExtractor
from pipeline.schema_validator import SchemaValidator
from pipeline.skill_normalizer import SkillNormalizer
from pipeline.embedding_engine import EmbeddingEngine
from pipeline.hybrid_matcher import HybridMatcher
from pipeline.skill_gap_rag import SkillGapRAGEngine
from pipeline.evaluator_ablation import EvaluatorAblationSuite
from pipeline.atlas_vector_store import AtlasVectorStore

def _check_pkg(pkg_name: str) -> bool:
    import importlib.util
    return importlib.util.find_spec(pkg_name) is not None

def handle_status() -> Dict[str, Any]:
    import platform
    base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
    parser_fp32_exists = os.path.exists(os.path.join(base_dir, 'models', 'resume-parser-v3', 'onnx', 'model.onnx'))
    parser_int8_exists = os.path.exists(os.path.join(base_dir, 'models', 'resume-parser-v3', 'onnx', 'model_quantized.onnx'))
    embed_fp32_exists = os.path.exists(os.path.join(base_dir, 'models', 'semantic-minilm-v1', 'onnx', 'model.onnx'))
    embed_int8_exists = os.path.exists(os.path.join(base_dir, 'models', 'semantic-minilm-v1', 'onnx', 'model_quantized.onnx'))

    has_torch = _check_pkg("torch")
    has_transformers = _check_pkg("transformers")
    has_st = _check_pkg("sentence_transformers")
    has_ort = _check_pkg("onnxruntime")

    return {
        "status": "online",
        "python_version": platform.python_version(),
        "platform": platform.platform(),
        "modules": {
            "pii_protector": True,
            "slm_extractor": True,
            "schema_validator": True,
            "skill_normalizer": True,
            "embedding_engine": True,
            "hybrid_matcher": True,
            "skill_gap_rag": True,
            "evaluator_ablation": True
        },
        "runtime_packages": {
            "torch": has_torch,
            "transformers": has_transformers,
            "sentence_transformers": has_st,
            "onnxruntime": has_ort
        },
        "onnx_weights_on_disk": {
            "parser_v3_fp32": parser_fp32_exists,
            "parser_v3_int8": parser_int8_exists,
            "semantic_v1_fp32": embed_fp32_exists,
            "semantic_v1_int8": embed_int8_exists
        },
        "target_parser_model": "sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3",
        "embedding_model": "sanaullah7964/AuraATS-Semantic-MiniLM-V1",
        "legacy_slm_reference": "microsoft/Phi-3-mini-4k-instruct (archival QLoRA script)",
        "vector_dim": 384,
        "rrf_default_k": 60
    }

def handle_pipeline_run(payload: Dict[str, Any]) -> Dict[str, Any]:
    resume_text = payload.get("resume", "")
    job_text = payload.get("job", "")
    target_role = payload.get("target_role", "Software Engineer")
    req_skills = payload.get("required_skills", ["Python", "Docker", "PyTorch"])
    pref_skills = payload.get("preferred_skills", ["Kubernetes", "MLOps"])

    # 1. PII Protection
    pii = PIIProtector()
    pii_res = pii.mask_pii(resume_text)

    # 2. Extraction (reports transparently whether local HF weights or deterministic fallback ran)
    slm = SLMExtractor()
    parsed_candidate = slm.extract_resume(resume_text)
    extraction_mode = "hf_transformer_pipeline" if slm._hf_pipeline is not None else "deterministic_taxonomy_fallback"

    # 3. Normalized Representation & Embeddings
    emb_engine = EmbeddingEngine()
    cand_vec = emb_engine.encode(resume_text)
    job_vec = emb_engine.encode(job_text or " ".join(req_skills + pref_skills))
    embedding_mode = "sentence_transformer" if emb_engine._hf_model is not None else "dense_subword_projection_fallback"

    # 4. Hybrid Matching (BM25 + Semantic + RRF)
    matcher = HybridMatcher(rrf_k=60)
    cand_dict = {
        "id": "cand_live",
        "resume_text": resume_text,
        "embedding": cand_vec,
        "skills": parsed_candidate.get("normalized_skills", []),
        "experience_years": parsed_candidate.get("experience_years", 2.0),
        "education": str(parsed_candidate.get("education", ""))
    }

    job_dict = {
        "id": "job_live",
        "title": target_role,
        "description": job_text,
        "embedding": job_vec,
        "required_skills": req_skills,
        "preferred_skills": pref_skills,
        "min_experience_years": 2.0,
        "required_education": "Bachelor"
    }

    match_res = matcher.compute_match(cand_dict, job_dict)

    # 5. Skill Gap & Local RAG Career Guidance
    rag = SkillGapRAGEngine()
    career_res = rag.generate_career_roadmap(
        target_role=target_role,
        current_match_score=match_res.final_score,
        missing_critical_skills=match_res.missing_required_skills,
        missing_preferred_skills=[s for s in pref_skills if s not in cand_dict["skills"]]
    )

    return {
        "success": True,
        "runtime_modes": {
            "extraction_mode": extraction_mode,
            "embedding_mode": embedding_mode
        },
        "stage_1_pii": {
            "redacted_entities": pii_res.redacted_entities,
            "leakage_risk": pii_res.leakage_risk_score,
            "sample_anonymized": pii_res.anonymized_text[:250] + "..."
        },
        "stage_2_slm_extraction": {
            "mode": extraction_mode,
            "name": parsed_candidate.get("name"),
            "experience_years": parsed_candidate.get("experience_years"),
            "evidence_skills": parsed_candidate.get("skills", []),
            "normalized_skills": parsed_candidate.get("normalized_skills", []),
            "categorized": parsed_candidate.get("categorized_skills", {}),
            "hallucinated_filtered": parsed_candidate.get("hallucinated_skills_filtered", [])
        },
        "stage_3_embeddings": {
            "mode": embedding_mode,
            "dimension": len(cand_vec),
            "sample_vector_head": cand_vec[:6]
        },
        "stage_4_hybrid_matching": {
            "final_score": match_res.final_score,
            "semantic_score": match_res.semantic_score,
            "lexical_score": match_res.lexical_score,
            "skill_score": match_res.skill_score,
            "experience_score": match_res.experience_score,
            "education_score": match_res.education_score,
            "rrf_score": match_res.rrf_score,
            "matched_required_skills": match_res.matched_required_skills,
            "missing_required_skills": match_res.missing_required_skills,
            "is_qualified": match_res.is_qualified
        },
        "stage_5_grounded_rag_roadmap": {
            "target_role": career_res.target_role,
            "citations": career_res.grounded_citations,
            "phases": [
                {
                    "week_span": p.week_span,
                    "title": p.phase_title,
                    "target_skills": p.target_skills,
                    "objectives": p.learning_objectives,
                    "capstone_project": p.recommended_projects[0] if p.recommended_projects else "",
                    "curated_resources": p.curated_resources
                }
                for p in career_res.phases
            ]
        }
    }

def handle_ablation() -> Dict[str, Any]:
    evaluator = EvaluatorAblationSuite()
    return {
        "success": True,
        "verified_hf_benchmarks": evaluator.get_verified_huggingface_benchmarks(),
        "table_1_extraction": evaluator.run_extraction_ablation(),
        "table_2_retrieval_rrf": evaluator.run_retrieval_ablation(),
        "table_3_scoring_ablation": evaluator.run_scoring_ablation(),
        "table_4_efficiency_fairness": evaluator.run_efficiency_and_fairness_benchmark()
    }

def handle_vector_spec() -> Dict[str, Any]:
    store = AtlasVectorStore()
    return {
        "success": True,
        "index_spec": store.get_index_spec(),
        "embedding_dim": 384,
        "similarity_metric": "cosine",
        "index_type": "vectorSearch (HNSW)",
        "fields": [
            {"path": "embedding", "type": "vector", "dimensions": 384, "metric": "cosine", "purpose": "Overall Profile Semantic Vector"},
            {"path": "skillsEmbedding", "type": "vector", "dimensions": 384, "metric": "cosine", "purpose": "Isolated Skills Vector"},
            {"path": "status", "type": "filter", "purpose": "Candidate Application Status Pre-filtering"},
            {"path": "totalExperienceYears", "type": "filter", "purpose": "Years of Experience Pre-filtering"},
            {"path": "title", "type": "filter", "purpose": "Job Role / Title Pre-filtering"}
        ]
    }

def handle_atlas_search(payload: Dict[str, Any]) -> Dict[str, Any]:
    query_text = payload.get("query_text", "")
    limit = payload.get("limit", 10)
    filter_criteria = payload.get("filter", None)
    candidates_pool = payload.get("candidates", [])

    emb = EmbeddingEngine()
    query_vec = emb.encode(query_text)

    # Encode candidate pool if embeddings are missing
    for c in candidates_pool:
        if "embedding" not in c or not c["embedding"]:
            text_repr = f"{c.get('fullName', '')} {c.get('title', '')} {' '.join(c.get('skills', []))}"
            c["embedding"] = emb.encode(text_repr)

    store = AtlasVectorStore()
    res = store.search_candidates(
        query_vector=query_vec,
        limit=limit,
        filter_criteria=filter_criteria,
        candidates_fallback=candidates_pool
    )
    res["query_text"] = query_text
    res["query_vector_preview"] = query_vec[:6]
    return res

def handle_model_spec() -> Dict[str, Any]:
    qlora_cfg = {}
    try:
        from scripts.ml_training.qlora_training import TRAINING_CONFIG
        qlora_cfg = TRAINING_CONFIG
    except Exception:
        qlora_cfg = {
            "base_model": "microsoft/Phi-3-mini-4k-instruct",
            "quantization": "4bit-nf4",
            "lora_r": 16,
            "lora_alpha": 32
        }

    return {
        "success": True,
        "custom_huggingface_models": {
            "parser_v3": {
                "repo": "sanaullah7964/AuraATS-Resume-Parser-MiniLM-V3",
                "release": "V3-A",
                "architecture": "BertForTokenClassification (12 layers, 384 hidden, 12 heads)",
                "parameters": 33222555,
                "labels": 27,
                "entity_categories": 13,
                "dataset": "oksomu/resume-ner (652 validation resumes / 740 windows / 14,596 gold spans)",
                "fp32_strict_f1": 0.970774,
                "int8_strict_f1": 0.968601,
                "fp32_size_mib": 126.97,
                "int8_size_mib": 32.28,
                "fp32_cpu_ms": 46.84,
                "int8_cpu_ms": 39.97,
                "best_epoch": 4,
                "independent_external_accuracy": None,
                "browser_json_parity": "PENDING"
            },
            "semantic_v1": {
                "repo": "sanaullah7964/AuraATS-Semantic-MiniLM-V1",
                "base_model": "sentence-transformers/all-MiniLM-L6-v2",
                "architecture": "MiniLM-L6 (6 layers, 384-d mean pooling, L2 norm, opset 17)",
                "loss": "Cosine-distance triplet margin loss (margin=0.15)",
                "dataset": "cnamuangtoun/resume-job-description-fit (5,330 train / 898 val pairs)",
                "val_triplet_accuracy": 0.8882,
                "dev_eval": {
                    "recall_at_1": 0.3198,
                    "recall_at_5": 0.8266,
                    "mrr": 0.7896,
                    "ndcg_at_5": 0.8174,
                    "good_fit_roc_auc": 0.7966,
                    "mean_cosine_good_fit": 0.4062,
                    "mean_cosine_potential_fit": 0.2859,
                    "mean_cosine_no_fit": 0.1663
                },
                "fp32_size_mib": 86.19,
                "int8_per_channel_size_mib": 56.01,
                "cpu_median_fp32_64tok_ms": 14.35,
                "cpu_median_int8_64tok_ms": 12.25,
                "external_benchmark_caveat": "Degraded on rahulrajpu676 (122,560 pairs, Spearman 0.1393 vs 0.1982 pretrained); browser eval Pending"
            }
        },
        "archival_qlora_config": qlora_cfg
    }

def main():
    parser = argparse.ArgumentParser(description="AuraATS Python ML Architecture Bridge")
    parser.add_argument("--task", type=str, required=True, choices=["status", "pipeline_run", "ablation_run", "model_spec", "vector_spec", "atlas_search"])
    parser.add_argument("--input-json", type=str, default="", help="JSON string payload or file path")
    args = parser.parse_args()

    try:
        if args.task == "status":
            result = handle_status()
        elif args.task == "ablation_run":
            result = handle_ablation()
        elif args.task == "model_spec":
            result = handle_model_spec()
        elif args.task == "pipeline_run":
            if args.input_json:
                payload = json.loads(args.input_json)
            else:
                # Read from stdin
                raw_in = sys.stdin.read()
                payload = json.loads(raw_in) if raw_in.strip() else {}
            result = handle_pipeline_run(payload)
        elif args.task == "atlas_search":
            if args.input_json:
                payload = json.loads(args.input_json)
            else:
                raw_in = sys.stdin.read()
                payload = json.loads(raw_in) if raw_in.strip() else {}
            result = handle_atlas_search(payload)
        elif args.task == "vector_spec":
            store = AtlasVectorStore()
            result = {
                "success": True,
                "index_name": "candidate_vector_index",
                "database": "auraats",
                "collection": "candidates",
                "dimensions": 384,
                "similarity": "cosine"
            }
        else:
            result = {"error": f"Unknown task: {args.task}"}

        print(json.dumps(result, indent=2))
    except Exception as e:
        err = {"success": False, "error": str(e)}
        print(json.dumps(err))
        sys.exit(1)

if __name__ == "__main__":
    main()
