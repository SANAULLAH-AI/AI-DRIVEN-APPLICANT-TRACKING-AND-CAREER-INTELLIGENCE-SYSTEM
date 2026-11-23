"""
Schema Validation, Evidence Verification, and Repair Fallback Module
Part of FYP Blueprint Layer 2: Schema Validation & Fallback / Repair

Enforces strict JSON schema conformity, validates evidence linkages against
original source text to prevent LLM hallucinations, and provides automated
repair heuristics for malformed model outputs.
"""

import json
import re
from typing import Dict, Any, List, Tuple
from dataclasses import dataclass

@dataclass
class ValidationReport:
    is_valid: bool
    repaired: bool
    schema_errors: List[str]
    hallucinated_skills: List[str]
    verified_skills_count: int
    data: Dict[str, Any]

RESUME_REQUIRED_FIELDS = ["name", "email", "skills", "experience", "education"]
JOB_REQUIRED_FIELDS = ["job_title", "required_skills", "preferred_skills", "experience"]

class SchemaValidator:
    def __init__(self):
        pass

    def repair_json_string(self, raw_output: str) -> str:
        """Strips markdown code fences and repairs minor JSON syntax errors."""
        text = raw_output.strip()
        # Remove ```json and ``` fences if present
        text = re.sub(r'^```(?:json)?\s*', '', text, flags=re.IGNORECASE)
        text = re.sub(r'\s*```$', '', text)
        text = text.strip()
        
        # Balance unclosed brackets if truncated
        open_braces = text.count('{') - text.count('}')
        if open_braces > 0:
            text += '}' * open_braces

        open_brackets = text.count('[') - text.count(']')
        if open_brackets > 0:
            text += ']' * open_brackets

        return text

    def validate_and_repair(
        self,
        raw_output: str,
        doc_type: str, # "resume" or "job"
        source_text: str
    ) -> ValidationReport:
        schema_errors = []
        hallucinated_skills = []
        repaired = False
        parsed_data = {}

        # 1. Parse JSON
        cleaned = self.repair_json_string(raw_output)
        try:
            parsed_data = json.loads(cleaned)
        except Exception as e:
            schema_errors.append(f"JSON Parse Error: {str(e)}")
            # Fallback heuristic: Extract whatever key-values can be rescued
            parsed_data = self._heuristic_salvage(cleaned, doc_type)
            repaired = True

        # 2. Schema Structure Verification
        req_fields = RESUME_REQUIRED_FIELDS if doc_type == "resume" else JOB_REQUIRED_FIELDS
        for field in req_fields:
            if field not in parsed_data or parsed_data[field] is None:
                schema_errors.append(f"Missing required field: '{field}'")
                repaired = True
                if field in ["skills", "required_skills", "preferred_skills", "experience", "education"]:
                    parsed_data[field] = []
                else:
                    parsed_data[field] = "Not specified"

        # 3. Evidence-Aware Grounding & Hallucination Guard
        # Check that evidence actually exists in source text
        normalized_source = re.sub(r'\s+', ' ', source_text.lower())
        skills_field = "skills" if doc_type == "resume" else "required_skills"
        skills_list = parsed_data.get(skills_field, [])

        verified_skills = []
        if isinstance(skills_list, list):
            for item in skills_list:
                if isinstance(item, dict):
                    skill_name = item.get("name", "")
                    evidence = item.get("evidence", "")
                    # Verify evidence string is present in raw text
                    clean_ev = re.sub(r'\s+', ' ', evidence.lower()).strip()
                    if clean_ev and (clean_ev in normalized_source or skill_name.lower() in normalized_source):
                        verified_skills.append(item)
                    else:
                        # Unsupported claim / fabricated evidence
                        hallucinated_skills.append(skill_name)
                elif isinstance(item, str):
                    # If model returned plain strings, construct evidence from raw text
                    if item.lower() in normalized_source:
                        snippet = self._find_context_snippet(normalized_source, item.lower())
                        verified_skills.append({"name": item, "evidence": snippet})
                    else:
                        hallucinated_skills.append(item)

        parsed_data[skills_field] = verified_skills

        is_valid = (len(schema_errors) == 0 and len(hallucinated_skills) == 0)

        return ValidationReport(
            is_valid=is_valid,
            repaired=repaired,
            schema_errors=schema_errors,
            hallucinated_skills=hallucinated_skills,
            verified_skills_count=len(verified_skills),
            data=parsed_data
        )

    def _find_context_snippet(self, text: str, word: str, window: int = 50) -> str:
        pos = text.find(word)
        if pos == -1:
            return f"Referenced: {word}"
        start = max(0, pos - window)
        end = min(len(text), pos + len(word) + window)
        return "..." + text[start:end].strip() + "..."

    def _heuristic_salvage(self, text: str, doc_type: str) -> Dict[str, Any]:
        """Salvages partial data from broken model JSON outputs."""
        fallback: Dict[str, Any] = {
            "name": "Candidate",
            "email": "candidate@example.com",
            "skills": [],
            "experience": [],
            "education": []
        }
        # Look for skills array pattern
        skills_match = re.search(r'"skills"\s*:\s*\[(.*?)\]', text, re.DOTALL)
        if skills_match:
            raw_items = re.findall(r'"([^"]+)"', skills_match.group(1))
            fallback["skills"] = [{"name": s, "evidence": "Extracted via salvage"} for s in raw_items]
        return fallback

if __name__ == "__main__":
    validator = SchemaValidator()
    raw_source = "Experienced in Python and Docker. Developed scalable microservices at TechCorp."
    valid_llm_output = """
    {
      "name": "Alex Mercer",
      "email": "alex@example.com",
      "skills": [
        {"name": "Python", "evidence": "Experienced in Python"},
        {"name": "Docker", "evidence": "and Docker"},
        {"name": "Rust", "evidence": "Built high speed engine in Rust"}
      ],
      "experience": ["TechCorp"],
      "education": ["BS CS"]
    }
    """
    report = validator.validate_and_repair(valid_llm_output, "resume", raw_source)
    print("Is Valid:", report.is_valid)
    print("Hallucinated Skills Filtered Out:", report.hallucinated_skills)
    print("Verified Count:", report.verified_skills_count)
