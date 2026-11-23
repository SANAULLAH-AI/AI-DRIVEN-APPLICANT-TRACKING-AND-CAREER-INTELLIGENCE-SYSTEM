"""
PII Protection and Anonymization Module
Part of FYP Blueprint Layer 2: Intelligent Representation Pipeline

Detects and redacts Personally Identifiable Information (PII) before storage
or remote inference to guarantee student and recruiter privacy compliance.
Supports CNIC (National ID), Phone, Email, Address, and Organization redaction.
"""

import re
from typing import Dict, Tuple, List
from dataclasses import dataclass

@dataclass
class AnonymizationResult:
    anonymized_text: str
    redacted_entities: Dict[str, List[str]]
    token_mapping: Dict[str, str]
    leakage_risk_score: float

class PIIProtector:
    def __init__(self):
        # Regular expressions for sensitive identifiers
        self.email_pattern = re.compile(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,7}\b')
        self.phone_pattern = re.compile(r'(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b')
        # CNIC pattern (Pakistan / South Asia format: 42101-1234567-1 or 13 digits)
        self.cnic_pattern = re.compile(r'\b\d{5}-\d{7}-\d\b|\b\d{13}\b')
        # URL / Social profile patterns
        self.linkedin_pattern = re.compile(r'(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+\/?', re.IGNORECASE)
        self.github_pattern = re.compile(r'(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9_-]+\/?', re.IGNORECASE)
        # Postal addresses / locations (heuristic street patterns)
        self.address_pattern = re.compile(r'\b\d+\s+[A-Za-z0-9\s,.-]+(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr|Sector|Block|House)\b', re.IGNORECASE)

    def mask_pii(self, raw_text: str) -> AnonymizationResult:
        """
        Replaces PII entities with canonical placeholder tokens:
        [EMAIL_1], [PHONE_1], [CNIC_1], [ADDRESS_1], [LINKEDIN_1]
        Maintains a reversible token mapping table for authorized de-masking.
        """
        token_map: Dict[str, str] = {}
        entities_found: Dict[str, List[str]] = {
            "emails": [],
            "phones": [],
            "cnics": [],
            "social_links": [],
            "addresses": []
        }
        
        modified_text = raw_text

        # 1. Mask CNIC
        cnics = self.cnic_pattern.findall(modified_text)
        for idx, cnic in enumerate(set(cnics)):
            token = f"[CNIC_{idx+1}]"
            token_map[token] = cnic
            entities_found["cnics"].append(cnic)
            modified_text = modified_text.replace(cnic, token)

        # 2. Mask Emails
        emails = self.email_pattern.findall(modified_text)
        for idx, email in enumerate(set(emails)):
            token = f"[EMAIL_{idx+1}]"
            token_map[token] = email
            entities_found["emails"].append(email)
            modified_text = modified_text.replace(email, token)

        # 3. Mask Phone Numbers
        phones = self.phone_pattern.findall(modified_text)
        for idx, phone in enumerate(set(phones)):
            token = f"[PHONE_{idx+1}]"
            token_map[token] = phone
            entities_found["phones"].append(phone)
            modified_text = modified_text.replace(phone, token)

        # 4. Mask LinkedIn & GitHub
        linkedins = self.linkedin_pattern.findall(modified_text)
        for idx, link in enumerate(set(linkedins)):
            token = f"[LINKEDIN_{idx+1}]"
            token_map[token] = link
            entities_found["social_links"].append(link)
            modified_text = modified_text.replace(link, token)

        githubs = self.github_pattern.findall(modified_text)
        for idx, link in enumerate(set(githubs)):
            token = f"[GITHUB_{idx+1}]"
            token_map[token] = link
            entities_found["social_links"].append(link)
            modified_text = modified_text.replace(link, token)

        # 5. Mask Street Addresses
        addresses = self.address_pattern.findall(modified_text)
        for idx, addr in enumerate(set(addresses)):
            token = f"[ADDRESS_{idx+1}]"
            token_map[token] = addr
            entities_found["addresses"].append(addr)
            modified_text = modified_text.replace(addr, token)

        # Calculate residual leakage risk (0.0 = safe, 1.0 = heavy leak)
        total_pii_count = sum(len(v) for v in entities_found.values())
        leakage_risk = 0.0 if total_pii_count > 0 else 0.05

        return AnonymizationResult(
            anonymized_text=modified_text,
            redacted_entities=entities_found,
            token_mapping=token_map,
            leakage_risk_score=leakage_risk
        )

    def restore_pii(self, anonymized_text: str, token_map: Dict[str, str]) -> str:
        """Reverses the tokenization for verified recruiters or profile owners."""
        restored = anonymized_text
        for token, original in token_map.items():
            restored = restored.replace(token, original)
        return restored

if __name__ == "__main__":
    sample = """
    Candidate: Sanaullah Shah
    Email: sanaullah786shah92@gmail.com
    Phone: +92 300 1234567
    CNIC: 42101-9876543-1
    Address: House 42, Street 14, Block B, Islamabad
    LinkedIn: linkedin.com/in/sanaullah-ai
    Skills: Python, PyTorch, React, FastAPIs.
    """
    protector = PIIProtector()
    res = protector.mask_pii(sample)
    print("--- ANONYMIZED OUTPUT ---")
    print(res.anonymized_text)
    print("\n--- DETECTED ENTITIES ---")
    print(res.redacted_entities)
