"""
Skill Normalization and Canonical Taxonomy Module
Part of FYP Blueprint Layer 2: Canonical Structure & Skill Normalization

Normalizes free-form raw skill terms from resumes and job descriptions into
standardized taxonomy tokens, resolving abbreviations, aliases, and synonyms.
"""

from typing import Dict, List, Set, Tuple

# Comprehensive taxonomy dictionary
TAXONOMY: Dict[str, Dict[str, List[str]]] = {
    "Languages": {
        "Python": ["python", "py", "python3", "python 3.x"],
        "TypeScript": ["typescript", "ts"],
        "JavaScript": ["javascript", "js", "ecmascript", "es6", "es2020"],
        "Java": ["java", "core java", "j2ee"],
        "C++": ["c++", "cpp", "modern c++"],
        "C#": ["c#", "csharp", ".net c#"],
        "Go": ["go", "golang"],
        "Rust": ["rust", "rustlang"],
        "SQL": ["sql", "tsql", "plsql", "structured query language"],
        "PHP": ["php", "php8"],
        "Ruby": ["ruby", "ruby on rails"],
        "Kotlin": ["kotlin"],
        "Swift": ["swift", "swiftui"],
        "HTML/CSS": ["html", "html5", "css", "css3", "sass", "scss"]
    },
    "Frameworks & Libraries": {
        "React": ["react", "react.js", "reactjs"],
        "Next.js": ["next.js", "nextjs", "next 14"],
        "Node.js": ["node", "node.js", "nodejs"],
        "Express": ["express", "express.js", "expressjs"],
        "FastAPI": ["fastapi", "fast api"],
        "Django": ["django", "django rest framework", "drf"],
        "Flask": ["flask"],
        "Spring Boot": ["spring boot", "spring framework", "spring"],
        "Vue.js": ["vue", "vue.js", "vuejs", "vue3"],
        "Angular": ["angular", "angularjs", "angular 2+"],
        "Tailwind CSS": ["tailwind", "tailwind css", "tailwindcss"],
        "GraphQL": ["graphql", "apollo graphql"]
    },
    "Databases & Storage": {
        "MongoDB": ["mongodb", "mongo", "atlas", "mongoose"],
        "PostgreSQL": ["postgresql", "postgres", "psql"],
        "MySQL": ["mysql"],
        "Redis": ["redis", "in-memory cache"],
        "Firestore": ["firestore", "firebase firestore"],
        "Elasticsearch": ["elasticsearch", "elastic search", "opensearch"],
        "Vector DB": ["chromadb", "pinecone", "qdrant", "weaviate", "milvus"]
    },
    "Cloud & DevOps": {
        "Docker": ["docker", "containerization", "containers"],
        "Kubernetes": ["kubernetes", "k8s"],
        "AWS": ["aws", "amazon web services", "ec2", "s3", "lambda"],
        "GCP": ["gcp", "google cloud", "google cloud platform", "cloud run"],
        "Azure": ["azure", "microsoft azure"],
        "CI/CD": ["ci/cd", "continuous integration", "github actions", "gitlab ci", "jenkins"],
        "Terraform": ["terraform", "iac", "infrastructure as code"],
        "Linux": ["linux", "ubuntu", "bash scripting", "shell"]
    },
    "AI, Machine Learning & Data": {
        "PyTorch": ["pytorch", "torch"],
        "TensorFlow": ["tensorflow", "tf", "keras"],
        "Scikit-Learn": ["scikit-learn", "sklearn"],
        "Machine Learning": ["machine learning", "ml", "supervised learning", "unsupervised learning"],
        "Deep Learning": ["deep learning", "neural networks", "cnn", "rnn", "lstm"],
        "LLMs / GenAI": ["llm", "large language models", "slm", "small language models", "gemini", "gpt", "rag", "transformers"],
        "NLP": ["nlp", "natural language processing", "spacy", "nltk", "tokenization"],
        "Pandas": ["pandas", "dataframe processing"],
        "NumPy": ["numpy", "numerical python"]
    },
    "Methodologies & Soft Skills": {
        "Agile / Scrum": ["agile", "scrum", "sprint planning", "kanban"],
        "REST APIs": ["rest", "rest api", "restful services", "api development"],
        "System Architecture": ["system design", "system architecture", "microservices", "distributed systems"],
        "Problem Solving": ["problem solving", "analytical thinking", "critical thinking"],
        "Team Leadership": ["leadership", "team lead", "mentorship", "project management"]
    }
}

class SkillNormalizer:
    def __init__(self):
        # Build inverse lookup table: normalized alias -> (canonical_name, category)
        self.lookup: Dict[str, Tuple[str, str]] = {}
        for category, skill_map in TAXONOMY.items():
            for canonical, aliases in skill_map.items():
                self.lookup[canonical.lower()] = (canonical, category)
                for alias in aliases:
                    self.lookup[alias.lower()] = (canonical, category)

    def normalize_term(self, raw_term: str) -> Tuple[str, str]:
        """Maps a raw term to canonical name and category."""
        clean = raw_term.strip().lower()
        if clean in self.lookup:
            return self.lookup[clean]
        
        # Fallback: title-cased term under 'Domain Specific'
        return (raw_term.strip().title(), "Specialized / Domain")

    def normalize_skills_list(self, raw_skills: List[str]) -> Dict[str, List[str]]:
        """
        Takes an array of skill strings, deduplicates, normalizes,
        and groups them by standard category.
        """
        categorized: Dict[str, Set[str]] = {}
        for skill in raw_skills:
            canonical, cat = self.normalize_term(skill)
            if cat not in categorized:
                categorized[cat] = set()
            categorized[cat].add(canonical)

        return {cat: sorted(list(skills)) for cat, skills in categorized.items()}

    def canonical_flat_list(self, raw_skills: List[str]) -> List[str]:
        """Returns unique canonical skill strings in deterministic order."""
        seen = set()
        result = []
        for s in raw_skills:
            canonical, _ = self.normalize_term(s)
            if canonical not in seen:
                seen.add(canonical)
                result.append(canonical)
        return sorted(result)

if __name__ == "__main__":
    normalizer = SkillNormalizer()
    raw = ["react.js", "ts", "python3", "docker", "pytorch", "k8s", "aws lambda", "restful services"]
    print("Flat Canonical:", normalizer.canonical_flat_list(raw))
    print("Categorized:", normalizer.normalize_skills_list(raw))
