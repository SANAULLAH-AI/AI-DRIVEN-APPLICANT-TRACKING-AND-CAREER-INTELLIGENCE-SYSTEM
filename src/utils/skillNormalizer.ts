/**
 * Canonical Skill Normalizer & Taxonomy Engine
 * Maps heterogeneous skill strings, abbreviations, and typos to canonical skill IDs and categories.
 * Prevents synonym mismatches (e.g. 'Node', 'NodeJS', 'Node.js' -> 'nodejs').
 */

export type SkillCategory = 
  | 'Languages'
  | 'Frameworks'
  | 'Databases'
  | 'CloudDevOps'
  | 'AIML'
  | 'TestingMethodologies'
  | 'SoftSkills';

export interface CanonicalSkill {
  id: string;
  name: string;
  category: SkillCategory;
  aliases: string[];
  weight: number;
}

export const CANONICAL_SKILL_TAXONOMY: Record<string, CanonicalSkill> = {
  // Languages
  typescript: {
    id: 'lang_typescript',
    name: 'TypeScript',
    category: 'Languages',
    aliases: ['ts', 'type-script', 'typescript.js'],
    weight: 1.2,
  },
  javascript: {
    id: 'lang_javascript',
    name: 'JavaScript',
    category: 'Languages',
    aliases: ['js', 'es6', 'es2020', 'ecmascript'],
    weight: 1.0,
  },
  python: {
    id: 'lang_python',
    name: 'Python',
    category: 'Languages',
    aliases: ['py', 'python3', 'python 3'],
    weight: 1.2,
  },
  java: {
    id: 'lang_java',
    name: 'Java',
    category: 'Languages',
    aliases: ['jdk', 'core java', 'j2ee'],
    weight: 1.1,
  },
  cpp: {
    id: 'lang_cpp',
    name: 'C++',
    category: 'Languages',
    aliases: ['c plus plus', 'cpp17', 'cpp20'],
    weight: 1.2,
  },
  csharp: {
    id: 'lang_csharp',
    name: 'C#',
    category: 'Languages',
    aliases: ['c sharp', '.net c#'],
    weight: 1.1,
  },
  golang: {
    id: 'lang_golang',
    name: 'Go',
    category: 'Languages',
    aliases: ['golang', 'go-lang'],
    weight: 1.2,
  },
  rust: {
    id: 'lang_rust',
    name: 'Rust',
    category: 'Languages',
    aliases: ['rustlang', 'rust-lang'],
    weight: 1.3,
  },
  sql: {
    id: 'lang_sql',
    name: 'SQL',
    category: 'Languages',
    aliases: ['structured query language', 'ansi sql'],
    weight: 1.0,
  },

  // Frameworks & Libraries
  react: {
    id: 'fw_react',
    name: 'React',
    category: 'Frameworks',
    aliases: ['react.js', 'reactjs', 'react native'],
    weight: 1.2,
  },
  nextjs: {
    id: 'fw_nextjs',
    name: 'Next.js',
    category: 'Frameworks',
    aliases: ['next', 'nextjs', 'next js'],
    weight: 1.2,
  },
  nodejs: {
    id: 'fw_nodejs',
    name: 'Node.js',
    category: 'Frameworks',
    aliases: ['node', 'nodejs', 'node js'],
    weight: 1.2,
  },
  express: {
    id: 'fw_express',
    name: 'Express.js',
    category: 'Frameworks',
    aliases: ['express', 'expressjs'],
    weight: 1.0,
  },
  vue: {
    id: 'fw_vue',
    name: 'Vue.js',
    category: 'Frameworks',
    aliases: ['vue', 'vuejs', 'vue 3'],
    weight: 1.1,
  },
  angular: {
    id: 'fw_angular',
    name: 'Angular',
    category: 'Frameworks',
    aliases: ['angularjs', 'angular 2+'],
    weight: 1.1,
  },
  fastapi: {
    id: 'fw_fastapi',
    name: 'FastAPI',
    category: 'Frameworks',
    aliases: ['fast api', 'fast-api'],
    weight: 1.2,
  },
  django: {
    id: 'fw_django',
    name: 'Django',
    category: 'Frameworks',
    aliases: ['django rest framework', 'drf'],
    weight: 1.1,
  },
  tailwind: {
    id: 'fw_tailwind',
    name: 'Tailwind CSS',
    category: 'Frameworks',
    aliases: ['tailwind', 'tailwindcss'],
    weight: 1.0,
  },
  graphql: {
    id: 'fw_graphql',
    name: 'GraphQL',
    category: 'Frameworks',
    aliases: ['apollo graphql', 'gql'],
    weight: 1.1,
  },

  // Databases
  postgresql: {
    id: 'db_postgresql',
    name: 'PostgreSQL',
    category: 'Databases',
    aliases: ['postgres', 'psql', 'pg'],
    weight: 1.2,
  },
  mysql: {
    id: 'db_mysql',
    name: 'MySQL',
    category: 'Databases',
    aliases: ['my sql', 'mariadb'],
    weight: 1.0,
  },
  mongodb: {
    id: 'db_mongodb',
    name: 'MongoDB',
    category: 'Databases',
    aliases: ['mongo', 'atlas', 'mongodb atlas'],
    weight: 1.1,
  },
  redis: {
    id: 'db_redis',
    name: 'Redis',
    category: 'Databases',
    aliases: ['redis cache', 'key-value store'],
    weight: 1.1,
  },
  pinecone: {
    id: 'db_pinecone',
    name: 'Pinecone',
    category: 'Databases',
    aliases: ['vector database', 'chromadb', 'qdrant', 'weaviate', 'vector db'],
    weight: 1.2,
  },

  // Cloud & DevOps
  docker: {
    id: 'cloud_docker',
    name: 'Docker',
    category: 'CloudDevOps',
    aliases: ['containerization', 'docker-compose', 'containers'],
    weight: 1.2,
  },
  kubernetes: {
    id: 'cloud_kubernetes',
    name: 'Kubernetes',
    category: 'CloudDevOps',
    aliases: ['k8s', 'kube', 'eks', 'gke', 'aks'],
    weight: 1.3,
  },
  aws: {
    id: 'cloud_aws',
    name: 'AWS',
    category: 'CloudDevOps',
    aliases: ['amazon web services', 'ec2', 's3', 'lambda', 'cloudformation'],
    weight: 1.2,
  },
  gcp: {
    id: 'cloud_gcp',
    name: 'Google Cloud (GCP)',
    category: 'CloudDevOps',
    aliases: ['gcp', 'google cloud platform', 'bigquery', 'cloud run'],
    weight: 1.2,
  },
  cicd: {
    id: 'cloud_cicd',
    name: 'CI/CD Pipelines',
    category: 'CloudDevOps',
    aliases: ['github actions', 'jenkins', 'gitlab ci', 'continuous integration'],
    weight: 1.1,
  },

  // AI & Machine Learning
  pytorch: {
    id: 'ai_pytorch',
    name: 'PyTorch',
    category: 'AIML',
    aliases: ['torch', 'torchvision'],
    weight: 1.3,
  },
  tensorflow: {
    id: 'ai_tensorflow',
    name: 'TensorFlow',
    category: 'AIML',
    aliases: ['tf', 'keras'],
    weight: 1.2,
  },
  llm: {
    id: 'ai_llm',
    name: 'Large Language Models (LLMs)',
    category: 'AIML',
    aliases: ['llms', 'genai', 'slm', 'qlora', 'fine-tuning', 'prompt engineering', 'gemini api'],
    weight: 1.3,
  },
  nlp: {
    id: 'ai_nlp',
    name: 'Natural Language Processing (NLP)',
    category: 'AIML',
    aliases: ['text classification', 'token classification', 'ner', 'transformers'],
    weight: 1.3,
  },
  rag: {
    id: 'ai_rag',
    name: 'Retrieval-Augmented Generation (RAG)',
    category: 'AIML',
    aliases: ['vector retrieval', 'semantic search', 'dense embeddings'],
    weight: 1.3,
  },

  // Testing & Engineering
  testing: {
    id: 'test_automated',
    name: 'Automated Testing',
    category: 'TestingMethodologies',
    aliases: ['jest', 'cypress', 'playwright', 'vitest', 'unit testing', 'tdd'],
    weight: 1.1,
  },
  git: {
    id: 'tool_git',
    name: 'Git & Version Control',
    category: 'TestingMethodologies',
    aliases: ['git', 'github', 'gitlab', 'git flow'],
    weight: 1.0,
  },

  // Soft Skills
  communication: {
    id: 'soft_communication',
    name: 'Communication',
    category: 'SoftSkills',
    aliases: ['verbal communication', 'written communication', 'stakeholder management'],
    weight: 0.9,
  },
  leadership: {
    id: 'soft_leadership',
    name: 'Technical Leadership',
    category: 'SoftSkills',
    aliases: ['team leadership', 'mentorship', 'tech lead'],
    weight: 1.0,
  },
  problem_solving: {
    id: 'soft_problem_solving',
    name: 'Problem Solving',
    category: 'SoftSkills',
    aliases: ['critical thinking', 'analytical thinking', 'troubleshooting'],
    weight: 0.9,
  },
  agile: {
    id: 'soft_agile',
    name: 'Agile & Scrum',
    category: 'SoftSkills',
    aliases: ['scrum', 'kanban', 'sprint planning'],
    weight: 0.9,
  },
  rest_api: {
    id: 'fw_rest_api',
    name: 'REST APIs',
    category: 'Frameworks',
    aliases: ['rest', 'rest api', 'restful', 'restful api', 'restful apis', 'http apis', 'web apis'],
    weight: 1.1,
  },
  microservices: {
    id: 'arch_microservices',
    name: 'Microservices',
    category: 'CloudDevOps',
    aliases: ['microservice', 'microservices architecture', 'distributed systems', 'event-driven architecture'],
    weight: 1.2,
  },
  html_css: {
    id: 'fw_html_css',
    name: 'HTML5 & CSS3',
    category: 'Frameworks',
    aliases: ['html', 'html5', 'css', 'css3', 'scss', 'sass', 'responsive design'],
    weight: 0.9,
  },
  redux: {
    id: 'fw_redux',
    name: 'Redux',
    category: 'Frameworks',
    aliases: ['redux toolkit', 'rtk', 'state management', 'zustand'],
    weight: 1.0,
  },
  azure: {
    id: 'cloud_azure',
    name: 'Microsoft Azure',
    category: 'CloudDevOps',
    aliases: ['azure', 'azure devops', 'aks'],
    weight: 1.2,
  },
  linux: {
    id: 'cloud_linux',
    name: 'Linux & Shell',
    category: 'CloudDevOps',
    aliases: ['linux', 'ubuntu', 'bash', 'shell scripting', 'unix'],
    weight: 1.0,
  },
  flutter: {
    id: 'fw_flutter',
    name: 'Flutter & Dart',
    category: 'Frameworks',
    aliases: ['flutter', 'dart', 'mobile app development'],
    weight: 1.1,
  },
  spring_boot: {
    id: 'fw_spring_boot',
    name: 'Spring Boot',
    category: 'Frameworks',
    aliases: ['spring', 'spring boot', 'hibernate'],
    weight: 1.1,
  },
  php_laravel: {
    id: 'fw_laravel',
    name: 'PHP / Laravel',
    category: 'Frameworks',
    aliases: ['php', 'laravel', 'symfony'],
    weight: 1.0,
  },
};

// Build fast lowercase lookup map
const ALIAS_LOOKUP_MAP = new Map<string, CanonicalSkill>();
Object.values(CANONICAL_SKILL_TAXONOMY).forEach((skill) => {
  ALIAS_LOOKUP_MAP.set(skill.name.toLowerCase(), skill);
  ALIAS_LOOKUP_MAP.set(skill.id.toLowerCase(), skill);
  skill.aliases.forEach((alias) => {
    ALIAS_LOOKUP_MAP.set(alias.toLowerCase(), skill);
  });
});

export interface NormalizedSkillResult {
  raw: string;
  id: string;
  canonicalName: string;
  category: SkillCategory;
  isRecognized: boolean;
  weight: number;
}

/**
 * Normalizes any freeform skill string into its canonical entity
 */
export function normalizeSkill(raw: string): NormalizedSkillResult {
  const cleaned = (raw || '').trim();
  const lower = cleaned.toLowerCase();

  const exact = ALIAS_LOOKUP_MAP.get(lower);
  if (exact) {
    return {
      raw: cleaned,
      id: exact.id,
      canonicalName: exact.name,
      category: exact.category,
      isRecognized: true,
      weight: exact.weight,
    };
  }

  // Substring or punctuation-stripped match
  const stripped = lower.replace(/[^a-z0-9#+.]/g, '');
  for (const [alias, skill] of ALIAS_LOOKUP_MAP.entries()) {
    const aliasStripped = alias.replace(/[^a-z0-9#+.]/g, '');
    if (stripped === aliasStripped && stripped.length >= 2) {
      return {
        raw: cleaned,
        id: skill.id,
        canonicalName: skill.name,
        category: skill.category,
        isRecognized: true,
        weight: skill.weight,
      };
    }
  }

  // Unrecognized skill fallback
  return {
    raw: cleaned,
    id: `custom_${cleaned.toLowerCase().replace(/\s+/g, '_')}`,
    canonicalName: cleaned.charAt(0).toUpperCase() + cleaned.slice(1),
    category: 'Languages',
    isRecognized: false,
    weight: 1.0,
  };
}

/**
 * Normalizes and deduplicates a list of skill strings
 */
export function normalizeSkillList(skills: string[]): NormalizedSkillResult[] {
  const seenIds = new Set<string>();
  const results: NormalizedSkillResult[] = [];

  skills.forEach((s) => {
    if (!s || !s.trim()) return;
    const norm = normalizeSkill(s);
    if (!seenIds.has(norm.id)) {
      seenIds.add(norm.id);
      results.push(norm);
    }
  });

  return results;
}

/**
 * Checks if candidate skill satisfies a target job requirement using canonical IDs
 */
export function isSkillMatch(candidateSkill: string, targetRequiredSkill: string): boolean {
  const candNorm = normalizeSkill(candidateSkill);
  const targetNorm = normalizeSkill(targetRequiredSkill);

  // Exact canonical ID match
  if (candNorm.id === targetNorm.id) return true;

  // Direct string equality
  const c = candidateSkill.toLowerCase().trim();
  const t = targetRequiredSkill.toLowerCase().trim();
  if (c === t) return true;

  return false;
}

// Ambiguous short English words that should NOT trigger false positives when scanning prose
const AMBIGUOUS_PROSE_TERMS = new Set(['go', 'py', 'ts', 'js', 'tf', 'pg', 'rtk', 'ner', 'next', 'atlas', 'rest', 'containers', 'communication', 'problem solving']);

/**
 * Extracts canonical technical & domain skills from freeform prose (job descriptions, summaries, projects, work highlights)
 */
export function extractCanonicalSkillsFromText(text: string): string[] {
  if (!text || !text.trim()) return [];
  const lower = text.toLowerCase();
  const found: string[] = [];
  const seenIds = new Set<string>();

  Object.values(CANONICAL_SKILL_TAXONOMY).forEach((skill) => {
    if (skill.category === 'SoftSkills') return; // Avoid false-positive prose matches on soft traits
    const candidates = [skill.name.toLowerCase(), ...skill.aliases.map((a) => a.toLowerCase())];

    const matched = candidates.some((term) => {
      if (AMBIGUOUS_PROSE_TERMS.has(term)) return false;
      if (term.length < 2) return false;
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
      return regex.test(lower);
    });

    if (matched && !seenIds.has(skill.id)) {
      seenIds.add(skill.id);
      found.push(skill.name);
    }
  });

  return found;
}
