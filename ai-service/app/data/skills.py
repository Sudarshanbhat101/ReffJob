"""A deliberately broad, flat skills vocabulary used for extraction and job matching.
Grouped only for readability — matching is case-insensitive against the flattened set.
"""

SKILL_GROUPS: dict[str, list[str]] = {
    "languages": [
        "python", "java", "javascript", "typescript", "c", "c++", "c#", "go", "golang", "rust",
        "kotlin", "swift", "php", "ruby", "r", "scala", "dart", "sql", "html", "css", "matlab",
        "perl", "shell", "bash", "powershell",
    ],
    "frontend": [
        "react", "react.js", "reactjs", "angular", "vue", "vue.js", "next.js", "nextjs", "redux",
        "tailwind", "tailwindcss", "bootstrap", "jquery", "webpack", "vite", "sass", "material ui", "mui",
    ],
    "backend": [
        "node", "node.js", "nodejs", "express", "express.js", "django", "flask", "fastapi",
        "spring", "spring boot", "springboot", "rails", "ruby on rails", "laravel", ".net", "asp.net",
        "graphql", "rest", "restful", "grpc", "microservices",
    ],
    "data": [
        "mysql", "postgresql", "postgres", "mongodb", "redis", "sqlite", "oracle", "cassandra",
        "elasticsearch", "dynamodb", "firebase", "supabase", "neo4j", "pandas", "numpy", "scikit-learn",
        "sklearn", "tensorflow", "pytorch", "keras", "spark", "hadoop", "kafka", "airflow",
    ],
    "cloud_devops": [
        "aws", "azure", "gcp", "google cloud", "docker", "kubernetes", "k8s", "terraform", "jenkins",
        "ci/cd", "cicd", "github actions", "gitlab ci", "ansible", "nginx", "linux", "git", "github",
        "gitlab", "bitbucket",
    ],
    "cs_fundamentals": [
        "data structures", "algorithms", "dsa", "oop", "object oriented programming", "dbms",
        "operating systems", "computer networks", "system design", "distributed systems",
        "design patterns", "multithreading", "concurrency",
    ],
    "mobile": ["android", "ios", "flutter", "react native", "swiftui", "jetpack compose"],
    "testing": ["jest", "pytest", "junit", "selenium", "cypress", "mocha", "testing library", "unit testing"],
    "other": [
        "machine learning", "deep learning", "nlp", "computer vision", "data analysis",
        "data science", "agile", "scrum", "jira", "figma", "ui/ux", "api design", "oauth", "jwt",
    ],
}

ALL_SKILLS: list[str] = sorted({s for group in SKILL_GROUPS.values() for s in group}, key=len, reverse=True)

ACTION_VERBS = [
    "built", "developed", "designed", "implemented", "led", "created", "optimized", "improved",
    "architected", "launched", "automated", "reduced", "increased", "deployed", "engineered",
    "managed", "collaborated", "delivered", "migrated", "refactored", "mentored", "scaled",
]

SECTION_HEADERS = {
    "education": ["education", "academic background", "academics"],
    "experience": ["experience", "work experience", "employment", "internship", "internships", "professional experience"],
    "projects": ["projects", "personal projects", "academic projects"],
    "skills": ["skills", "technical skills", "technologies", "tech stack"],
    "certifications": ["certifications", "certificates", "licenses"],
    "achievements": ["achievements", "awards", "honors"],
}
