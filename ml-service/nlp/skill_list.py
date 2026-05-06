# Curated skill vocabulary for NLP extraction.
# Organized by category for structured output.
# Add/remove skills as needed.

TECHNICAL_SKILLS = {
    # Programming Languages
    "python", "javascript", "typescript", "java", "c++", "c#", "c", "go", "golang",
    "rust", "ruby", "php", "swift", "kotlin", "scala", "r", "matlab", "perl",
    "objective-c", "dart", "lua", "haskell", "elixir", "clojure", "groovy",

    # Frontend
    "react", "reactjs", "react.js", "angular", "angularjs", "vue", "vuejs", "vue.js",
    "nextjs", "next.js", "nuxtjs", "svelte", "html", "html5", "css", "css3",
    "sass", "scss", "less", "tailwind", "tailwindcss", "bootstrap", "material ui",
    "chakra ui", "ant design", "jquery", "redux", "zustand", "mobx", "webpack",
    "vite", "babel", "jest", "cypress", "playwright", "storybook",

    # Backend
    "nodejs", "node.js", "express", "expressjs", "fastapi", "django", "flask",
    "spring", "spring boot", "laravel", "rails", "ruby on rails", "asp.net",
    "nestjs", "fastify", "koa", "hapi", "graphql", "rest", "restful", "grpc",
    "soap", "microservices", "serverless",

    # Databases
    "mongodb", "mysql", "postgresql", "postgres", "sqlite", "redis", "elasticsearch",
    "cassandra", "dynamodb", "firebase", "supabase", "oracle", "sql server",
    "mariadb", "couchdb", "neo4j", "influxdb",

    # Cloud & DevOps
    "aws", "azure", "gcp", "google cloud", "docker", "kubernetes", "k8s",
    "terraform", "ansible", "jenkins", "github actions", "gitlab ci", "circleci",
    "linux", "unix", "nginx", "apache", "helm", "prometheus", "grafana",
    "cloudformation", "heroku", "vercel", "netlify", "digitalocean",

    # Data Science & ML
    "machine learning", "deep learning", "artificial intelligence", "ai", "ml",
    "tensorflow", "pytorch", "keras", "scikit-learn", "sklearn", "pandas",
    "numpy", "scipy", "matplotlib", "seaborn", "plotly", "opencv", "nlp",
    "natural language processing", "computer vision", "data analysis",
    "data science", "big data", "apache spark", "hadoop", "airflow",
    "tableau", "power bi", "looker", "dbt", "mlflow", "hugging face",
    "transformers", "bert", "gpt", "llm", "langchain", "rag",

    # Mobile
    "android", "ios", "react native", "flutter", "xamarin", "ionic", "cordova",

    # Version Control & Tools
    "git", "github", "gitlab", "bitbucket", "jira", "confluence", "trello",
    "figma", "sketch", "adobe xd", "postman", "swagger", "openapi",

    # Architecture & Concepts
    "mvc", "mvvm", "clean architecture", "solid", "design patterns", "agile",
    "scrum", "kanban", "tdd", "bdd", "ci/cd", "devops", "sre",
    "system design", "oop", "functional programming", "api design",
    "message queues", "kafka", "rabbitmq", "websockets", "event-driven",

    # Security
    "cybersecurity", "oauth", "jwt", "ssl", "tls", "penetration testing",
    "owasp", "encryption", "authentication", "authorization",

    # Testing
    "unit testing", "integration testing", "selenium", "puppeteer",
    "mocha", "chai", "pytest", "junit", "testng",
}

SOFT_SKILLS = {
    "communication", "teamwork", "leadership", "problem solving", "critical thinking",
    "time management", "adaptability", "creativity", "collaboration", "attention to detail",
    "project management", "analytical thinking", "decision making", "multitasking",
    "presentation", "negotiation", "mentoring", "conflict resolution",
}

# All skills combined (used for quick lookup)
ALL_SKILLS = TECHNICAL_SKILLS | SOFT_SKILLS

# Experience level keywords mapped to approximate year ranges
EXPERIENCE_KEYWORDS = {
    "fresher": 0,
    "entry level": 0,
    "entry-level": 0,
    "junior": 1,
    "associate": 1,
    "mid": 3,
    "mid-level": 3,
    "senior": 5,
    "sr.": 5,
    "lead": 7,
    "principal": 8,
    "staff": 8,
    "manager": 5,
    "architect": 8,
}

# Common job title patterns
JOB_TITLE_PATTERNS = [
    r"software engineer", r"software developer", r"frontend developer",
    r"backend developer", r"full stack developer", r"fullstack developer",
    r"data scientist", r"data analyst", r"data engineer", r"ml engineer",
    r"devops engineer", r"cloud engineer", r"site reliability engineer",
    r"mobile developer", r"android developer", r"ios developer",
    r"ui/ux designer", r"product manager", r"scrum master",
    r"technical lead", r"engineering manager", r"cto", r"vp of engineering",
    r"qa engineer", r"test engineer", r"security engineer",
    r"systems architect", r"solutions architect",
]
