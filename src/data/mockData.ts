import { Job, User, JobApplication, ParsedResume, NotificationMessage } from '../types';

export const SAMPLE_STUDENT_RESUME: ParsedResume = {
  id: 'res_alex_01',
  fileName: 'Alex_Morgan_FullStack_Resume.pdf',
  uploadedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  rawText: `ALEX MORGAN
San Francisco, CA | alex.morgan@email.com | +1 (555) 234-5678 | github.com/alexmorgan

SUMMARY
Results-driven Full Stack Engineer with 3+ years of experience building scalable web applications, microservices, and interactive UI systems. Proficient in React, TypeScript, Node.js, Express, PostgreSQL, and Tailwind CSS. Demonstrated ability in optimizing database query performance by 40% and deploying CI/CD pipelines on Docker.

SKILLS
- Technical: React.js, TypeScript, JavaScript (ES6+), Node.js, Express.js, PostgreSQL, REST APIs, GraphQL, HTML5/CSS3, Tailwind CSS, Jest
- Tools & Cloud: Git, GitHub Actions, Docker, Webpack, Vite, Postman, Vercel
- Soft Skills: Agile/Scrum Collaboration, Cross-functional Communication, Problem Solving, Code Review
- Certifications: AWS Certified Developer Associate, Meta Front-End Developer Certificate

WORK EXPERIENCE
Full Stack Web Developer | NexaTech Solutions | June 2023 - Present
- Architected and delivered a real-time analytics dashboard serving 50k+ daily active users using React, TypeScript, and WebSockets.
- Redesigned PostgreSQL schema and implemented indexed queries, reducing API response latency by 42%.
- Integrated RESTful endpoints and OAuth2 authentication flows using Node.js and Express.

Junior Frontend Developer | CloudPulse Media | May 2022 - May 2023
- Built 15+ accessible, responsive UI components using Tailwind CSS and Framer Motion.
- Collaborated with UX designers to translate Figma mockups into production-ready code with 98% design fidelity.

EDUCATION
Bachelor of Science in Computer Science
University of California, Berkeley | 2018 - 2022 | GPA: 3.8/4.0
`,
  fullName: 'Alex Morgan',
  email: 'alex.morgan@email.com',
  phone: '+1 (555) 234-5678',
  summary: 'Results-driven Full Stack Engineer with 3+ years of experience building scalable web applications using React, TypeScript, Node.js, Express, and PostgreSQL.',
  extractedSkills: {
    technical: ['React.js', 'TypeScript', 'JavaScript', 'Node.js', 'Express.js', 'PostgreSQL', 'REST APIs', 'GraphQL', 'Tailwind CSS', 'HTML5/CSS3', 'Jest'],
    soft: ['Agile/Scrum', 'Cross-functional Communication', 'Problem Solving', 'Code Review'],
    tools: ['Git', 'GitHub Actions', 'Docker', 'Vite', 'Postman', 'Vercel'],
    certifications: ['AWS Certified Developer Associate', 'Meta Front-End Developer Certificate'],
  },
  workExperience: [
    {
      company: 'NexaTech Solutions',
      role: 'Full Stack Web Developer',
      startDate: '2023-06',
      endDate: 'Present',
      current: true,
      highlights: [
        'Architected real-time analytics dashboard serving 50k+ DAU using React, TypeScript, and WebSockets.',
        'Redesigned PostgreSQL schema and implemented indexed queries, reducing API response latency by 42%.',
        'Integrated RESTful endpoints and OAuth2 authentication flows using Node.js and Express.',
      ],
    },
    {
      company: 'CloudPulse Media',
      role: 'Junior Frontend Developer',
      startDate: '2022-05',
      endDate: '2023-05',
      current: false,
      highlights: [
        'Built 15+ accessible, responsive UI components using Tailwind CSS and Framer Motion.',
        'Collaborated with UX designers to translate Figma mockups into production-ready code.',
      ],
    },
  ],
  education: [
    {
      institution: 'University of California, Berkeley',
      degree: 'Bachelor of Science',
      fieldOfStudy: 'Computer Science',
      startYear: '2018',
      endYear: '2022',
      grade: '3.8 GPA',
    },
  ],
  atsHealthScore: 92,
  formattingIssues: ['Minor: Bullet points could include additional business revenue impact metrics.'],
  strengths: [
    'Excellent skill taxonomy and clear tech stack separation',
    'Quantifiable engineering metrics (% latency reduction, DAU size)',
    'Strong balance of technical, tool, and cloud certifications',
  ],
  improvements: [
    'Add specific CI/CD automation metrics or cloud deployment details if applying for DevOps roles.',
  ],
  keywordVector: [
    'TypeScript', 'React', 'Node.js', 'Express', 'PostgreSQL', 'REST API', 'GraphQL',
    'Tailwind CSS', 'Docker', 'Git', 'Agile', 'AWS', 'WebSockets', 'Jest', 'Figma'
  ],
};

export const RESUME_ELENA_ROSTOVA: ParsedResume = {
  id: 'res_elena_03',
  fileName: 'Elena_Rostova_Resume.pdf',
  uploadedAt: '2026-07-20T14:20:00Z',
  rawText: 'Elena Rostova - 4 years exp in Python, FastAPI, React, TypeScript, Generative AI, Vector Search, PyTorch, Docker.',
  fullName: 'Elena Rostova',
  email: 'elena.rostova@ai.io',
  phone: '+1 (555) 456-7890',
  summary: 'AI Specialist with deep hands-on expertise in LLMs, fine-tuning, Python FastAPI microservices, and React interfaces.',
  extractedSkills: {
    technical: ['Python', 'FastAPI', 'React', 'TypeScript', 'Generative AI', 'Vector DB', 'PyTorch', 'Tailwind CSS'],
    soft: ['Research', 'Product Innovation'],
    tools: ['Docker', 'LangChain', 'Git'],
    certifications: ['DeepLearning.AI TensorFlow Professional'],
  },
  workExperience: [
    {
      company: 'Cognitive Dynamics',
      role: 'AI Software Engineer',
      startDate: '2022-08',
      endDate: 'Present',
      current: true,
      highlights: ['Deployed LLM RAG pipelines using enterprise AI APIs and Pinecone vector database.'],
    },
  ],
  education: [
    {
      institution: 'MIT',
      degree: 'BS in Artificial Intelligence',
      fieldOfStudy: 'Computer Science & AI',
      startYear: '2018',
      endYear: '2022',
    },
  ],
  atsHealthScore: 94,
  formattingIssues: [],
  strengths: ['Direct match for AI Application Specialist role'],
  improvements: [],
  keywordVector: ['Python', 'FastAPI', 'React', 'TypeScript', 'Generative AI', 'Vector DB', 'Docker'],
};

export const RESUME_DAVID_CHEN: ParsedResume = {
  id: 'res_david_04',
  fileName: 'David_Chen_WebDev.pdf',
  uploadedAt: '2026-07-19T16:45:00Z',
  rawText: 'David Chen - Junior Frontend Dev with HTML, CSS, JavaScript, React, Tailwind CSS, Git.',
  fullName: 'David Chen',
  email: 'david.chen@frontend.dev',
  phone: '+1 (555) 321-6549',
  summary: 'Junior Frontend Developer eager to build clean React components.',
  extractedSkills: {
    technical: ['React', 'JavaScript', 'HTML5/CSS3', 'Tailwind CSS'],
    soft: ['Enthusiastic', 'Quick Learner'],
    tools: ['Git', 'VS Code'],
    certifications: [],
  },
  workExperience: [
    {
      company: 'Pixel Design Agency',
      role: 'Junior Web Developer',
      startDate: '2023-01',
      endDate: 'Present',
      current: true,
      highlights: ['Built responsive marketing landing pages with HTML, CSS, React.'],
    },
  ],
  education: [
    {
      institution: 'Community College',
      degree: 'Associate Degree',
      fieldOfStudy: 'Web Development',
      startYear: '2020',
      endYear: '2022',
    },
  ],
  atsHealthScore: 78,
  formattingIssues: ['Missing TypeScript expertise and backend Node.js experience'],
  strengths: ['Solid foundation in HTML/CSS and basic React'],
  improvements: ['Learn TypeScript, Node.js, and Express to reach 80%+ threshold for Full Stack roles'],
  keywordVector: ['React', 'JavaScript', 'HTML', 'CSS', 'Tailwind CSS'],
};

export const MOCK_STUDENT_USER: User = {
  id: 'usr_student_01',
  name: 'Alex Morgan',
  email: 'alex.morgan@email.com',
  role: 'student',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  studentProfile: {
    headline: 'Full Stack Engineer & Web Systems Specialist',
    phone: '+1 (555) 234-5678',
    location: 'San Francisco, CA',
    bio: 'Passionate about building fast, scalable web apps and AI integrations. Always eager to master cutting-edge modern frontend and backend architectures.',
    experienceYears: 3,
    desiredRole: 'Full Stack / Frontend Software Engineer',
    portfolioUrl: 'https://github.com/alexmorgan',
    workStatus: 'open_to_work',
    currentCompany: '',
    skills: ['TypeScript', 'React', 'Node.js', 'Express', 'PostgreSQL', 'Tailwind CSS', 'Docker', 'GraphQL', 'AWS'],
    education: [
      {
        id: 'edu_berkeley_01',
        institution: 'UC Berkeley',
        degree: 'BS in Computer Science',
        fieldOfStudy: 'Computer Science',
        startYear: '2018',
        endYear: '2022',
        grade: '3.8 GPA',
        activities: "Dean's Honors List, ACM Collegiate Programming Team",
      },
    ],
    workHistory: SAMPLE_STUDENT_RESUME.workExperience,
    resume: SAMPLE_STUDENT_RESUME,
  },
};

export const SAMPLE_PRESET_STUDENT_USERS: User[] = [
  MOCK_STUDENT_USER,
  {
    id: 'usr_cand_03',
    name: 'Elena Rostova',
    email: 'elena.rostova@ai.io',
    role: 'student',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    studentProfile: {
      headline: 'AI Product Developer & Python Specialist',
      phone: '+1 (555) 456-7890',
      location: 'Boston, MA',
      bio: 'AI Specialist with deep hands-on expertise in LLMs, fine-tuning, Python FastAPI microservices, and React interfaces.',
      experienceYears: 4,
      desiredRole: 'AI / ML Web Application Specialist',
      portfolioUrl: 'https://github.com/elenarostova-ai',
      workStatus: 'open_to_work',
      currentCompany: '',
      skills: ['Python', 'FastAPI', 'React', 'TypeScript', 'Generative AI', 'Vector DB', 'PyTorch', 'Tailwind CSS'],
      education: [
        {
          institution: 'MIT',
          degree: 'BS in Artificial Intelligence',
          fieldOfStudy: 'Computer Science & AI',
          startYear: '2018',
          endYear: '2022',
        },
      ],
      workHistory: RESUME_ELENA_ROSTOVA.workExperience,
      resume: RESUME_ELENA_ROSTOVA,
    },
  },
  {
    id: 'usr_cand_04',
    name: 'David Chen',
    email: 'david.chen@frontend.dev',
    role: 'student',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    studentProfile: {
      headline: 'Junior Web Developer (1.5 yrs exp)',
      phone: '+1 (555) 321-6549',
      location: 'Austin, TX',
      bio: 'Junior Frontend Developer eager to build clean React components and bridge skills toward full stack engineering.',
      experienceYears: 1.5,
      desiredRole: 'Frontend Developer',
      portfolioUrl: 'https://davidchen.dev',
      workStatus: 'already_working',
      currentCompany: 'Pixel Design Agency',
      skills: ['React', 'JavaScript', 'HTML5/CSS3', 'Tailwind CSS', 'Git'],
      education: [
        {
          institution: 'Community College',
          degree: 'Associate Degree',
          fieldOfStudy: 'Web Development',
          startYear: '2020',
          endYear: '2022',
        },
      ],
      workHistory: RESUME_DAVID_CHEN.workExperience,
      resume: RESUME_DAVID_CHEN,
    },
  },
];

export const MOCK_RECRUITER_USER: User = {
  id: 'usr_recruiter_01',
  name: 'Sarah Jenkins',
  email: 'sarah.j@techforge.io',
  role: 'recruiter',
  avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
  recruiterProfile: {
    companyName: 'TechForge Systems',
    companyLogo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=120&auto=format&fit=crop&q=80',
    industry: 'Enterprise SaaS & Cloud Infrastructure',
    companySize: '250-500 employees',
    location: 'San Francisco, CA (Hybrid)',
    website: 'https://techforge.io',
    description: 'TechForge is a high-growth cloud SaaS platform delivering next-generation AI developer tools and real-time observability engines for global engineering teams.',
  },
};

export const MOCK_INSTITUTION_USER: User = {
  id: 'usr_institution_01',
  name: 'Abasyn University Islamabad Campus',
  email: 'admission@abasynisb.edu.pk',
  role: 'institution',
  avatar: 'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?w=150&auto=format&fit=crop&q=80',
  institutionProfile: {
    organizationName: 'Abasyn University Islamabad Campus',
    organizationType: 'University',
    region: 'Islamabad',
    accreditation: 'Accredited Higher Education & Vocational Technology Center',
    contactEmail: 'admission@abasynisb.edu.pk',
    targetFocusAreas: ['Full-Stack Cloud Engineering', 'Applied Machine Learning', 'Cybersecurity Systems'],
  },
};

export const INITIAL_JOBS: Job[] = [
  {
    id: 'job_01',
    recruiterId: 'usr_recruiter_01',
    companyName: 'TechForge Systems',
    companyLogo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=120&auto=format&fit=crop&q=80',
    title: 'Senior Full Stack Engineer (React + Node)',
    designation: 'Senior Full Stack Cloud Engineer (L5)',
    department: 'Core Engineering',
    location: 'San Francisco, CA',
    locationType: 'Hybrid',
    employmentType: 'Full-Time',
    experienceLevel: 'Mid-level',
    minEducation: "Bachelor's",
    salaryRange: '$135,000 - $165,000 / year',
    shortSummary: 'Architect high-throughput SaaS dashboards using React 18, TypeScript, Node.js REST services, and scalable PostgreSQL database schemas with automated CI/CD.',
    description: 'We are looking for a Senior Full Stack Engineer to lead cloud dashboard development, architect resilient Node.js backends, and optimize PostgreSQL schemas.',
    detailedDescription: `### About TechForge Systems & The Core Engineering Team
TechForge is an enterprise cloud intelligence platform serving over 40,000 corporate clients globally. As a Senior Full Stack Engineer on our Core Platform team, you will report directly to the VP of Engineering and play an instrumental role in shaping our next-generation SaaS architecture.

### Daily Responsibilities & Technical Scope
- Lead end-to-end design and feature deployment across our high-scale React 18 frontend and Node.js microservices.
- Design performant RESTful and GraphQL APIs with strict TypeScript contracts and automated Swagger specifications.
- Benchmark and optimize complex PostgreSQL queries, Redis caching tiers, and event-driven WebSocket streams.
- Mentor junior and mid-level developers through rigorous code reviews, architecture RFCs, and engineering brown-bags.
- Partner closely with Product Managers and UI/UX designers to translate customer needs into intuitive, pixel-perfect user flows.

### What We Look For in Candidates
- Proven hands-on track record building production-grade web applications in TypeScript, React, and Node.js.
- Strong mental model of database indexing, connection pooling, and optimistic UI state management.
- Passion for software craftsmanship, maintainable clean code, and test coverage (Jest, Playwright).

### Perks, Culture & Benefits
- **Competitive Compensation**: $135k - $165k base + equity stock options.
- **Hybrid Flexibility**: 2 days collaborative in-office in downtown San Francisco, 3 days remote work-from-home.
- **Health & Wellness**: 100% employer-covered premium health, dental, and vision insurance.
- **Continuous Growth**: $2,500 annual personal learning stipend for tech conferences, books, and certifications.
- **Equipment**: Latest M3 Max MacBook Pro + 4K dual monitor home office setup budget.`,
    requiredSkills: ['React', 'TypeScript', 'Node.js', 'Express', 'PostgreSQL', 'Tailwind CSS'],
    niceToHaveSkills: ['GraphQL', 'Docker', 'AWS', 'Jest', 'WebSockets'],
    minExperienceYears: 3,
    postedDate: '2026-07-20',
    status: 'Active',
  },
  {
    id: 'job_02',
    recruiterId: 'usr_recruiter_01',
    companyName: 'TechForge Systems',
    companyLogo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=120&auto=format&fit=crop&q=80',
    title: 'AI / ML Web Application Specialist',
    designation: 'Senior Machine Learning & Applied AI Engineer',
    department: 'Applied AI',
    location: 'Remote',
    locationType: 'Remote',
    employmentType: 'Full-Time',
    experienceLevel: 'Senior',
    minEducation: "Bachelor's",
    salaryRange: '$150,000 - $185,000 / year',
    shortSummary: 'Deploy production Python FastAPI endpoints, integrate Generative AI models, and build low-latency semantic search pipelines with React UI dashboards.',
    description: 'TechForge Applied AI team is seeking an engineer passionate about marrying LLMs, Python AI pipelines, and responsive TypeScript UI products.',
    detailedDescription: `### Role Overview
Join the frontier of practical Generative AI applications. You will be responsible for bridging state-of-the-art Large Language Models and sentence-transformers with real-time customer workflows.

### Key Responsibilities
- Architect high-speed Python FastAPI microservices serving embeddings and structured AI outputs.
- Build production MongoDB Atlas Vector Search pipelines with HNSW cosine indexing and metadata pre-filtering.
- Integrate enterprise Generative AI endpoints with streaming responses and JSON schema constraints.
- Implement intuitive, responsive UI dashboards in React and Tailwind CSS for model monitoring and interactive prompting.
- Establish automated evaluation harnesses for prompt drift, context window management, and hallucination reduction.

### Candidate Requirements
- Solid background in Python, FastAPI, and modern TypeScript/React.
- Familiarity with vector databases (Atlas Vector Search, Pinecone, ChromaDB) and tokenization algorithms.
- Deep curiosity for generative architectures, retrieval-augmented generation (RAG), and agentic workflows.

### Team Perks
- 100% Remote flexibility (US/Canada timezones).
- Unlimited paid time off (PTO) with a mandatory 3-week minimum.
- Generous GPU cluster compute credits for personal R&D and open-source contributions.`,
    requiredSkills: ['Python', 'TypeScript', 'React', 'FastAPI', 'Generative AI', 'Vector DB'],
    niceToHaveSkills: ['Docker', 'LangChain', 'PyTorch', 'Tailwind CSS'],
    minExperienceYears: 4,
    postedDate: '2026-07-18',
    status: 'Active',
  },
  {
    id: 'job_03',
    recruiterId: 'usr_recruiter_01',
    companyName: 'Innovate Labs',
    companyLogo: 'https://images.unsplash.com/photo-1551434678-e076c223a692?w=120&auto=format&fit=crop&q=80',
    title: 'Frontend React UI/UX Engineer',
    designation: 'Senior UI/UX & Design Systems Engineer',
    department: 'Design System',
    location: 'Austin, TX',
    locationType: 'Hybrid',
    employmentType: 'Full-Time',
    experienceLevel: 'Mid-level',
    minEducation: 'Any Degree / Self-Taught',
    salaryRange: '$120,000 - $145,000 / year',
    shortSummary: 'Build accessible, high-performance UI design system components using React, TypeScript, Tailwind CSS, and Framer Motion micro-interactions.',
    description: 'Craft delighting visual interfaces, accessible design tokens, and smooth Framer Motion animations for our next-generation consumer analytics suite.',
    detailedDescription: `### Mission & Opportunity
Innovate Labs creates high-impact developer and analytics tools. We take pride in building software that is blazingly fast, accessible to all users (WCAG AAA standards), and aesthetically stunning.

### Responsibilities
- Architect our multi-brand Design System library with modular React 18 components, Storybook documentation, and automated visual regression testing.
- Translate complex analytics figures, charts, and interactive canvas boards into smooth 60fps animations using Tailwind CSS and Framer Motion.
- Audit web vitals to ensure sub-100ms interaction latency and zero layout shift across mobile and desktop viewports.

### Benefits & Work Culture
- Austin headquarters with catered lunches and outdoor rooftop patio.
- Flexible hybrid schedule with core collaboration hours.
- Comprehensive wellness plan and 401(k) matching up to 4%.`,
    requiredSkills: ['React', 'TypeScript', 'Tailwind CSS', 'Figma', 'JavaScript', 'HTML5/CSS3'],
    niceToHaveSkills: ['Storybook', 'Next.js', 'Redux', 'Jest'],
    minExperienceYears: 2,
    postedDate: '2026-07-15',
    status: 'Active',
  },
  {
    id: 'job_04',
    recruiterId: 'usr_recruiter_01',
    companyName: 'CloudScale Inc',
    companyLogo: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=120&auto=format&fit=crop&q=80',
    title: 'DevOps & Kubernetes Cloud Infrastructure Lead',
    designation: 'Staff DevOps & Cloud Infrastructure Lead',
    department: 'Infrastructure',
    location: 'New York, NY',
    locationType: 'Onsite',
    employmentType: 'Full-Time',
    experienceLevel: 'Lead',
    minEducation: "Bachelor's",
    salaryRange: '$170,000 - $210,000 / year',
    shortSummary: 'Lead multi-cloud AWS & GCP cloud operations, manage Kubernetes clusters, automate Terraform IaC, and maintain zero-downtime CI/CD deployment pipelines.',
    description: 'Manage multi-cloud AWS & GCP infrastructure, Terraform infrastructure-as-code, and Kubernetes orchestration clusters.',
    detailedDescription: `### Position Scope
As our Cloud Infrastructure Lead, you will own the stability, security compliance (SOC2 Type II), and elasticity of our global infrastructure handling hundreds of millions of daily API transactions.

### Responsibilities
- Oversee Kubernetes clusters across AWS EKS and GCP GKE with automated autoscaling and disaster recovery.
- Maintain immutable infrastructure declarations with Terraform, Helm charts, and ArgoCD GitOps pipelines.
- Implement comprehensive observability using Prometheus, Grafana, Datadog, and OpenTelemetry tracing.
- Run blameless post-mortems, define SLOs/SLAs, and organize on-call rotation protocols with pager optimization.

### Compensation & Rewards
- Top-of-market salary: $170k - $210k + executive equity incentive package.
- Full commuter benefits and annual executive health screening.`,
    requiredSkills: ['AWS', 'Kubernetes', 'Docker', 'Terraform', 'CI/CD', 'Linux', 'Python'],
    niceToHaveSkills: ['Prometheus', 'Grafana', 'Go', 'Bash'],
    minExperienceYears: 5,
    postedDate: '2026-07-10',
    status: 'Active',
  },
];

export const INITIAL_CANDIDATE_POOL = [
  {
    id: 'usr_cand_01',
    name: 'Alex Morgan',
    email: 'alex.morgan@email.com',
    headline: 'Full Stack Engineer (3 yrs exp)',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    resume: SAMPLE_STUDENT_RESUME,
    appliedJobId: 'job_01',
    matchScore: 94, // 90-100% Top Shortlisted Tier
    status: 'Shortlisted' as const,
    workStatus: 'open_to_work' as const,
    currentCompany: '',
    appliedAt: '2026-07-21T10:30:00Z',
    coverNote: 'Excited about TechForge! I have 3 years of production experience in React, TypeScript, and Node.js with database optimization wins.',
  },
  {
    id: 'usr_cand_02',
    name: 'Marcus Vance',
    email: 'marcus.vance@dev.net',
    headline: 'Lead React & Node Architect',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    resume: {
      id: 'res_marcus_02',
      fileName: 'Marcus_Vance_Resume.pdf',
      uploadedAt: '2026-07-21T08:15:00Z',
      rawText: 'Marcus Vance - Senior Software Engineer with 5 years experience in React, TypeScript, Node.js, Express, PostgreSQL, Tailwind CSS, Docker, AWS.',
      fullName: 'Marcus Vance',
      email: 'marcus.vance@dev.net',
      phone: '+1 (555) 987-6543',
      summary: 'Senior Software Engineer specializing in modern JavaScript/TypeScript web apps, high throughput microservices, and automated testing.',
      extractedSkills: {
        technical: ['React', 'TypeScript', 'Node.js', 'Express', 'PostgreSQL', 'Tailwind CSS', 'GraphQL', 'Jest'],
        soft: ['Team Leadership', 'Mentorship', 'Agile Architecture'],
        tools: ['Docker', 'AWS', 'Kubernetes', 'Git'],
        certifications: ['AWS Certified Solutions Architect'],
      },
      workExperience: [
        {
          company: 'Vertex Technologies',
          role: 'Staff Software Engineer',
          startDate: '2021-02',
          endDate: 'Present',
          current: true,
          highlights: ['Led team of 6 engineers on enterprise SaaS React platform.', 'Built Node.js GraphQL gateway handling 1M daily requests.'],
        },
      ],
      education: [
        {
          institution: 'Stanford University',
          degree: 'MS in Software Engineering',
          fieldOfStudy: 'Computer Science',
          startYear: '2017',
          endYear: '2019',
        },
      ],
      atsHealthScore: 96,
      formattingIssues: [],
      strengths: ['Flawless technical match', 'Strong staff leadership background'],
      improvements: [],
      keywordVector: ['React', 'TypeScript', 'Node.js', 'Express', 'PostgreSQL', 'Tailwind CSS', 'Docker', 'AWS', 'GraphQL'],
    },
    appliedJobId: 'job_01',
    matchScore: 98, // 90-100% Top Shortlisted Tier
    status: 'Shortlisted' as const,
    workStatus: 'already_working' as const,
    currentCompany: 'Vertex Technologies',
    appliedAt: '2026-07-21T09:12:00Z',
    coverNote: 'I have led major React/Node cloud refactors and built PostgreSQL infrastructure.',
  },
  {
    id: 'usr_cand_03',
    name: 'Elena Rostova',
    email: 'elena.rostova@ai.io',
    headline: 'AI Product Developer & Python Specialist',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    resume: {
      id: 'res_elena_03',
      fileName: 'Elena_Rostova_Resume.pdf',
      uploadedAt: '2026-07-20T14:20:00Z',
      rawText: 'Elena Rostova - 4 years exp in Python, FastAPI, React, TypeScript, Generative AI, Vector Search, PyTorch, Docker.',
      fullName: 'Elena Rostova',
      email: 'elena.rostova@ai.io',
      phone: '+1 (555) 456-7890',
      summary: 'AI Specialist with deep hands-on expertise in LLMs, fine-tuning, Python FastAPI microservices, and React interfaces.',
      extractedSkills: {
        technical: ['Python', 'FastAPI', 'React', 'TypeScript', 'Generative AI', 'Vector DB', 'PyTorch', 'Tailwind CSS'],
        soft: ['Research', 'Product Innovation'],
        tools: ['Docker', 'LangChain', 'Git'],
        certifications: ['DeepLearning.AI TensorFlow Professional'],
      },
      workExperience: [
        {
          company: 'Cognitive Dynamics',
          role: 'AI Software Engineer',
          startDate: '2022-08',
          endDate: 'Present',
          current: true,
          highlights: ['Deployed LLM RAG pipelines using enterprise AI APIs and Pinecone vector database.'],
        },
      ],
      education: [
        {
          institution: 'MIT',
          degree: 'BS in Artificial Intelligence',
          fieldOfStudy: 'Computer Science & AI',
          startYear: '2018',
          endYear: '2022',
        },
      ],
      atsHealthScore: 94,
      formattingIssues: [],
      strengths: ['Direct match for AI Application Specialist role'],
      improvements: [],
      keywordVector: ['Python', 'FastAPI', 'React', 'TypeScript', 'Generative AI', 'Vector DB', 'Docker'],
    },
    appliedJobId: 'job_02',
    matchScore: 96, // 90-100% Top Shortlisted Tier
    status: 'Interview Scheduled' as const,
    workStatus: 'open_to_work' as const,
    currentCompany: '',
    appliedAt: '2026-07-20T11:00:00Z',
    coverNote: 'Extensive hands-on experience building RAG agents with FastAPI and React.',
  },
  {
    id: 'usr_cand_05',
    name: 'Sanaullah',
    email: 'sanaullah786shah92@gmail.com',
    headline: 'Lead AI / ML Systems Engineer & Deep Learning Specialist',
    avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=80',
    resume: {
      id: 'res_sanaullah_05',
      fileName: 'Sanaullah_AIML_Systems.pdf',
      uploadedAt: '2026-07-22T08:00:00Z',
      rawText: 'Sanaullah - 4+ years in Deep Learning, PyTorch, Generative AI, Model Fine-Tuning, Semantic Embeddings, RAG Architectures, FastAPI, Python.',
      fullName: 'Sanaullah',
      email: 'sanaullah786shah92@gmail.com',
      phone: '+1 (555) 019-2831',
      summary: 'Lead AI / ML Systems Engineer specialized in deep learning architectures, language model fine-tuning (QLoRA), semantic search embeddings, and enterprise RAG systems.',
      extractedSkills: {
        technical: ['Python', 'PyTorch', 'Generative AI', 'TensorFlow', 'Model Fine-Tuning', 'Vector DB', 'RAG Systems', 'FastAPI', 'Hugging Face'],
        soft: ['AI Systems Architecture', 'Problem Solving', 'Algorithm Design'],
        tools: ['Docker', 'Git', 'Linux', 'Weights & Biases', 'Triton Inference Server'],
        certifications: ['DeepLearning.AI Machine Learning Specialization', 'Google Cloud Professional Machine Learning Engineer'],
      },
      workExperience: [
        {
          company: 'AuraATS Cognitive Systems',
          role: 'Lead AI / ML Engineer',
          startDate: '2022-01',
          endDate: 'Present',
          current: true,
          highlights: ['Engineered automated ATS resume parsing pipelines processing candidates with sub-180ms latency.', 'Fine-tuned language models with QLoRA for automated skill extraction and semantic matching.'],
        },
      ],
      education: [
        {
          institution: 'National University of Sciences & Technology',
          degree: 'BS in Computer Software Engineering & Applied AI',
          fieldOfStudy: 'Artificial Intelligence & Software Engineering',
          startYear: '2017',
          endYear: '2021',
        },
      ],
      atsHealthScore: 99,
      formattingIssues: [],
      strengths: ['Exceptional AI/ML and deep learning architecture alignment', 'Quantified inference latency optimization'],
      improvements: [],
      keywordVector: ['Python', 'PyTorch', 'Generative AI', 'Vector DB', 'Model Fine-Tuning', 'RAG', 'FastAPI', 'Docker'],
    },
    appliedJobId: 'job_02',
    matchScore: 98,
    status: 'Shortlisted' as const,
    workStatus: 'open_to_work' as const,
    currentCompany: '',
    appliedAt: '2026-07-22T09:00:00Z',
    coverNote: 'Excited about TechForge! I bring strong production expertise in PyTorch, Generative AI integrations, and enterprise vector search architectures.',
  },
  {
    id: 'usr_cand_06',
    name: 'Priya Sharma',
    email: 'priya.sharma@aiml.org',
    headline: 'AI/ML Engineer & GenAI Systems Specialist',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    resume: {
      id: 'res_priya_06',
      fileName: 'Priya_Sharma_AI_Resume.pdf',
      uploadedAt: '2026-07-21T15:30:00Z',
      rawText: 'Priya Sharma - 3 years experience with Python, FastAPI, PyTorch, Generative AI, LangChain, Vector Embeddings, React.',
      fullName: 'Priya Sharma',
      email: 'priya.sharma@aiml.org',
      phone: '+1 (555) 334-5566',
      summary: 'GenAI and Machine Learning engineer building agentic workflows and fine-tuned LLM services.',
      extractedSkills: {
        technical: ['Python', 'FastAPI', 'Generative AI', 'Vector DB', 'PyTorch', 'TypeScript', 'React', 'Tailwind CSS'],
        soft: ['Analytical Rigor', 'Cross-functional Collaboration'],
        tools: ['Docker', 'LangChain', 'Hugging Face', 'Git'],
        certifications: ['DeepLearning.AI Generative AI with LLMs'],
      },
      workExperience: [
        {
          company: 'NeuroCompute AI',
          role: 'Machine Learning Engineer',
          startDate: '2022-06',
          endDate: 'Present',
          current: true,
          highlights: ['Built real-time semantic search with dense vector embeddings.', 'Optimized inference latency on LLM endpoints by 35%.'],
        },
      ],
      education: [
        {
          institution: 'Carnegie Mellon University',
          degree: 'MS in Computational Data Science',
          fieldOfStudy: 'Machine Learning',
          startYear: '2020',
          endYear: '2022',
        },
      ],
      atsHealthScore: 95,
      formattingIssues: [],
      strengths: ['Direct fit for generative AI & LLM application stack'],
      improvements: [],
      keywordVector: ['Python', 'FastAPI', 'Generative AI', 'Vector DB', 'PyTorch', 'React'],
    },
    appliedJobId: 'job_02',
    matchScore: 93,
    status: 'Shortlisted' as const,
    workStatus: 'open_to_work' as const,
    currentCompany: '',
    appliedAt: '2026-07-21T16:00:00Z',
    coverNote: 'Hands-on experience deploying Generative AI RAG pipelines and vector search microservices.',
  },
  {
    id: 'usr_cand_07',
    name: 'Tariq Al-Mansoor',
    email: 'tariq.mansoor@enterprise.co',
    headline: 'Staff Backend & Cloud Systems Engineer',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
    resume: {
      id: 'res_tariq_07',
      fileName: 'Tariq_Mansoor_CV.pdf',
      uploadedAt: '2026-07-20T10:00:00Z',
      rawText: 'Tariq Al-Mansoor - 6 years backend engineering with Node.js, Go, PostgreSQL, Redis, Kubernetes, AWS.',
      fullName: 'Tariq Al-Mansoor',
      email: 'tariq.mansoor@enterprise.co',
      phone: '+1 (555) 998-1122',
      summary: 'Backend infrastructure specialist focusing on database query optimization and event-driven architectures.',
      extractedSkills: {
        technical: ['Node.js', 'Express', 'PostgreSQL', 'TypeScript', 'Docker', 'Redis', 'REST APIs', 'GraphQL'],
        soft: ['Team Leadership', 'Mentorship'],
        tools: ['Kubernetes', 'AWS', 'Terraform', 'Git'],
        certifications: ['AWS Certified DevOps Engineer'],
      },
      workExperience: [
        {
          company: 'DataScale Systems',
          role: 'Lead Cloud Infrastructure Engineer',
          startDate: '2020-04',
          endDate: 'Present',
          current: true,
          highlights: ['Scaled PostgreSQL relational cluster to 10M transactions/day.'],
        },
      ],
      education: [
        {
          institution: 'UT Austin',
          degree: 'BS in Computer Science',
          fieldOfStudy: 'Computer Science',
          startYear: '2014',
          endYear: '2018',
        },
      ],
      atsHealthScore: 93,
      formattingIssues: [],
      strengths: ['Deep PostgreSQL indexing & infrastructure mastery'],
      improvements: [],
      keywordVector: ['Node.js', 'PostgreSQL', 'TypeScript', 'Docker', 'Redis'],
    },
    appliedJobId: 'job_01',
    matchScore: 92,
    status: 'Shortlisted' as const,
    workStatus: 'already_working' as const,
    currentCompany: 'DataScale Systems',
    appliedAt: '2026-07-20T12:00:00Z',
    coverNote: 'Extensive background in high concurrency microservices and database clustering.',
  },
  {
    id: 'usr_cand_08',
    name: 'Liam O Connor',
    email: 'liam.oconnor@webcraft.ie',
    headline: 'Frontend React & TypeScript Specialist',
    avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
    resume: {
      id: 'res_liam_08',
      fileName: 'Liam_OConnor_Resume.pdf',
      uploadedAt: '2026-07-18T14:00:00Z',
      rawText: 'Liam O Connor - 3 years modern UI development with React, TypeScript, Tailwind CSS, Vite, Jest, Next.js.',
      fullName: 'Liam O Connor',
      email: 'liam.oconnor@webcraft.ie',
      phone: '+1 (555) 443-8822',
      summary: 'Frontend Engineer focused on fluid interfaces, design tokens, and robust unit testing.',
      extractedSkills: {
        technical: ['React', 'TypeScript', 'Tailwind CSS', 'JavaScript', 'HTML5/CSS3', 'Jest', 'Vite'],
        soft: ['UI/UX Collaboration', 'Attention to Detail'],
        tools: ['Git', 'Figma', 'GitHub Actions'],
        certifications: ['Meta Advanced React Developer'],
      },
      workExperience: [
        {
          company: 'PixelCraft Studio',
          role: 'Frontend Engineer',
          startDate: '2023-03',
          endDate: 'Present',
          current: true,
          highlights: ['Built interactive component libraries serving 30k users.'],
        },
      ],
      education: [
        {
          institution: 'Trinity College Dublin',
          degree: 'BSc in Computer Science',
          fieldOfStudy: 'Computer Science',
          startYear: '2019',
          endYear: '2023',
        },
      ],
      atsHealthScore: 91,
      formattingIssues: [],
      strengths: ['Pristine modern React component patterns'],
      improvements: [],
      keywordVector: ['React', 'TypeScript', 'Tailwind CSS', 'Vite', 'Jest'],
    },
    appliedJobId: 'job_01',
    matchScore: 89,
    status: 'Shortlisted' as const,
    workStatus: 'open_to_work' as const,
    currentCompany: '',
    appliedAt: '2026-07-18T15:30:00Z',
    coverNote: 'Passionate about building responsive, fast frontend experiences with Tailwind and React.',
  },
  {
    id: 'usr_cand_09',
    name: 'Maya Patel',
    email: 'maya.patel@fincloud.com',
    headline: 'Full Stack & FinTech Systems Engineer',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    resume: {
      id: 'res_maya_09',
      fileName: 'Maya_Patel_CV.pdf',
      uploadedAt: '2026-07-19T09:00:00Z',
      rawText: 'Maya Patel - 3 years with TypeScript, React, Node.js, Express, PostgreSQL, Redis, REST APIs.',
      fullName: 'Maya Patel',
      email: 'maya.patel@fincloud.com',
      phone: '+1 (555) 887-3344',
      summary: 'Full Stack Developer building secure banking and transactional systems with Node.js and React.',
      extractedSkills: {
        technical: ['TypeScript', 'React', 'Node.js', 'Express', 'PostgreSQL', 'REST APIs', 'Tailwind CSS'],
        soft: ['Security Compliance', 'Code Review'],
        tools: ['Docker', 'Git', 'Postman'],
        certifications: [],
      },
      workExperience: [
        {
          company: 'FinTech Cloud Labs',
          role: 'Full Stack Engineer',
          startDate: '2022-09',
          endDate: 'Present',
          current: true,
          highlights: ['Built payment transaction ledger with ACID compliance in PostgreSQL.'],
        },
      ],
      education: [
        {
          institution: 'Georgia Tech',
          degree: 'BS in Computer Science',
          fieldOfStudy: 'Computer Science',
          startYear: '2018',
          endYear: '2022',
        },
      ],
      atsHealthScore: 90,
      formattingIssues: [],
      strengths: ['Strong transactional database and security practices'],
      improvements: [],
      keywordVector: ['TypeScript', 'React', 'Node.js', 'Express', 'PostgreSQL'],
    },
    appliedJobId: 'job_01',
    matchScore: 87,
    status: 'Shortlisted' as const,
    workStatus: 'already_working' as const,
    currentCompany: 'FinTech Cloud Labs',
    appliedAt: '2026-07-19T10:15:00Z',
    coverNote: 'Experienced in building scalable TypeScript services with PostgreSQL persistence.',
  },
  {
    id: 'usr_cand_10',
    name: 'Jason Miller',
    email: 'jason.miller@devops.net',
    headline: 'Software & Cloud Automation Engineer',
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
    resume: {
      id: 'res_jason_10',
      fileName: 'Jason_Miller_Resume.pdf',
      uploadedAt: '2026-07-17T11:00:00Z',
      rawText: 'Jason Miller - 2 years in React, Node.js, Express, Docker, PostgreSQL, Linux, Git CI/CD.',
      fullName: 'Jason Miller',
      email: 'jason.miller@devops.net',
      phone: '+1 (555) 667-2211',
      summary: 'Software Engineer with dual passion for full stack web development and automated container pipelines.',
      extractedSkills: {
        technical: ['React', 'Node.js', 'Express', 'Docker', 'PostgreSQL', 'Git', 'Tailwind CSS'],
        soft: ['Continuous Improvement', 'Agile Collaboration'],
        tools: ['Docker', 'GitHub Actions', 'Linux'],
        certifications: [],
      },
      workExperience: [
        {
          company: 'AgileCloud Ops',
          role: 'Associate Software Engineer',
          startDate: '2023-05',
          endDate: 'Present',
          current: true,
          highlights: ['Automated deployment pipelines and built React internal management consoles.'],
        },
      ],
      education: [
        {
          institution: 'University of Washington',
          degree: 'BS in Informatics',
          fieldOfStudy: 'Software Engineering',
          startYear: '2019',
          endYear: '2023',
        },
      ],
      atsHealthScore: 86,
      formattingIssues: [],
      strengths: ['Good balance of full stack and Docker deployment experience'],
      improvements: ['Add deeper TypeScript coverage'],
      keywordVector: ['React', 'Node.js', 'Docker', 'PostgreSQL'],
    },
    appliedJobId: 'job_01',
    matchScore: 84,
    status: 'Under Review' as const,
    workStatus: 'open_to_work' as const,
    currentCompany: '',
    appliedAt: '2026-07-17T12:30:00Z',
    coverNote: 'Ready to contribute immediately to full stack React & Node projects!',
  },
  {
    id: 'usr_cand_04',
    name: 'David Chen',
    email: 'david.chen@frontend.dev',
    headline: 'Junior Web Developer (1.5 yrs exp)',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    resume: {
      id: 'res_david_04',
      fileName: 'David_Chen_WebDev.pdf',
      uploadedAt: '2026-07-19T16:45:00Z',
      rawText: 'David Chen - Junior Frontend Dev with HTML, CSS, JavaScript, React, Tailwind CSS, Git.',
      fullName: 'David Chen',
      email: 'david.chen@frontend.dev',
      phone: '+1 (555) 321-6549',
      summary: 'Junior Frontend Developer eager to build clean React components.',
      extractedSkills: {
        technical: ['React', 'JavaScript', 'HTML5/CSS3', 'Tailwind CSS'],
        soft: ['Enthusiastic', 'Quick Learner'],
        tools: ['Git', 'VS Code'],
        certifications: [],
      },
      workExperience: [
        {
          company: 'Pixel Design Agency',
          role: 'Junior Web Developer',
          startDate: '2023-01',
          endDate: 'Present',
          current: true,
          highlights: ['Built responsive marketing landing pages with HTML, CSS, React.'],
        },
      ],
      education: [
        {
          institution: 'Community College',
          degree: 'Associate Degree',
          fieldOfStudy: 'Web Development',
          startYear: '2020',
          endYear: '2022',
        },
      ],
      atsHealthScore: 78,
      formattingIssues: ['Missing TypeScript expertise and backend Node.js experience'],
      strengths: ['Solid foundation in HTML/CSS and basic React'],
      improvements: ['Learn TypeScript, Node.js, and Express to reach 80%+ threshold for Full Stack roles'],
      keywordVector: ['React', 'JavaScript', 'HTML', 'CSS', 'Tailwind CSS'],
    },
    appliedJobId: 'job_01',
    matchScore: 68, // <80% Match Pool
    status: 'Under Review' as const,
    workStatus: 'already_working' as const,
    currentCompany: 'Pixel Design Agency',
    appliedAt: '2026-07-19T14:10:00Z',
    coverNote: 'Eager to transition to full stack development!',
  },
];

export const INITIAL_APPLICATIONS: JobApplication[] = [];

export const SAMPLE_PRESET_RESUMES = [
  {
    name: 'Alex Morgan (Full Stack 94% Match for Job 1)',
    resume: SAMPLE_STUDENT_RESUME,
  },
  {
    name: 'Elena Rostova (AI Developer 96% Match for Job 2)',
    resume: INITIAL_CANDIDATE_POOL[2].resume,
  },
  {
    name: 'David Chen (Junior Frontend Dev - Needs Skill Gap Bridge)',
    resume: INITIAL_CANDIDATE_POOL[3].resume,
  },
];

export const INITIAL_NOTIFICATIONS: NotificationMessage[] = [
  {
    id: 'notif_01',
    recipientRole: 'student',
    recipientEmail: 'alex.morgan@email.com',
    senderRole: 'recruiter',
    senderName: 'Sarah Jenkins (TechForge Lead Recruiter)',
    senderAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    subject: '🎉 Interview Invitation: Senior Full Stack Engineer at TechForge',
    content: `Hi Alex,\n\nYour application and ATS resume parsed with an outstanding 94% match for our Senior Full Stack Engineer role at TechForge Inc! We were particularly impressed by your 42% query optimization wins in PostgreSQL and your production React architecture experience.\n\nWe would love to invite you to a 45-minute technical conversation. Please see details below and let us know your availability.`,
    type: 'INVITATION',
    jobId: 'job_01',
    jobTitle: 'Senior Full Stack Engineer',
    candidateId: 'usr_student_01',
    candidateName: 'Alex Morgan',
    interviewDate: '2026-07-26T15:00:00Z',
    meetingLink: 'https://meet.google.com/aura-ats-techforge-interview',
    timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    read: false,
    replies: [
      {
        id: 'reply_01',
        senderRole: 'student',
        senderName: 'Alex Morgan',
        message: 'Thank you Sarah! I am excited about TechForge. The proposed time works great for me.',
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      },
    ],
  },
  {
    id: 'notif_02',
    recipientRole: 'student',
    recipientEmail: 'alex.morgan@email.com',
    senderRole: 'recruiter',
    senderName: 'Sarah Jenkins (TechForge)',
    senderAvatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    subject: 'Application Status Updated: Shortlisted',
    content: `Congratulations Alex! Your candidate profile has been moved to "Shortlisted" status for Senior Full Stack Engineer. Our engineering manager has reviewed your resume breakdown and skill breakdown.`,
    type: 'STATUS_UPDATE',
    jobId: 'job_01',
    jobTitle: 'Senior Full Stack Engineer',
    timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
    read: true,
  },
  {
    id: 'notif_03',
    recipientRole: 'recruiter',
    recipientEmail: 'recruiter@techforge.io',
    senderRole: 'student',
    senderName: 'Elena Rostova',
    senderAvatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
    subject: 'Inquiry regarding AI Systems Architect position',
    content: `Hello Sarah,\n\nI noticed the AI Systems Architect posting at TechForge. I have 4 years of experience with PyTorch and Generative AI integrations. Could you clarify if the role supports full remote work? Thank you!`,
    type: 'INQUIRY',
    jobId: 'job_02',
    jobTitle: 'AI Systems Architect',
    candidateId: 'usr_cand_02',
    candidateName: 'Elena Rostova',
    timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    read: false,
  },
];

