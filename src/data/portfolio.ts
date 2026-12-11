// Single source of truth for all portfolio content.
// Both the classic site and the 3D gallery read from here, so edit resume details in this file only.

export const profile = {
  name: "Siddhant Srivastava",
  shortName: "Siddhant",
  tagline: "Software Developer & Student at Georgia Tech",
  intro: "I have a passion for building and learning new things!",
  location: "Atlanta, GA",
  email: "sid.srivastava@outlook.com",
  phone: { display: "+1 (678) 477-8285", href: "tel:+16784778285" },
  github: "https://github.com/sid8285",
  linkedin: "https://www.linkedin.com/in/siddhant-srivastava8285",
  resume: "/resume.pdf",
  headshot: "/sidface.JPG",
};

export const quickFacts = [
  "Based in Atlanta, GA",
  "B.S.M.S. CS student @ Georgia Institute of Technology",
  "Graduating in May 2027",
  "2+ years of industry experience",
];

export interface SkillGroup {
  title: string;
  description: string;
  tech: string[];
}

export const skillGroups: SkillGroup[] = [
  {
    title: "Languages",
    description: "Full-stack development with modern frameworks and technologies",
    tech: ["Python", "Go", "Java", "C++"],
  },
  {
    title: "Frameworks",
    description: "Modern frameworks and libraries for building robust applications",
    tech: ["React", "Node.js", "Express", "Spring Boot"],
  },
  {
    title: "Cloud & DevOps",
    description: "Deployment, infrastructure, and development operations",
    tech: ["AWS", "Docker", "Google Cloud Platform", "Kubernetes"],
  },
  {
    title: "Collaboration",
    description: "Team player with excellent communication and project management skills",
    tech: ["Agile", "Git", "Team Leadership", "Mentoring"],
  },
];

export interface Experience {
  title: string;
  company: string;
  location: string;
  period: string;
  achievements: string[];
  technologies: string[];
}

export const experiences: Experience[] = [
  {
    title: "Software Engineer Intern",
    company: "NCR Voyix",
    location: "Atlanta, GA",
    period: "May 2026 - Present",
    achievements: [
      "Refactored metrics GraphQL APIs in Go, reducing average query response times by 56% (200ms → 150ms) across production services.",
      "Designed and implemented an agentic skills framework leveraging GitHub Copilot, GPT, and Claude, enabling dynamic sub-agent creation and task delegation; introduced folder-scoped Markdown context files consolidating monorepo context, reducing token consumption by 45% and deployed to production across the engineering team.",
      "Configured Kubernetes controllers to manage container image lifecycle across distributed store clusters, supporting reliable backend deployments at scale.",
    ],
    technologies: ["Go", "GraphQL", "Google Cloud Platform", "Kubernetes", "Claude"],
  },
  {
    title: "Research Assistant",
    company: "Georgia Institute of Technology",
    location: "Atlanta, GA",
    period: "April 2025 - Present",
    achievements: [
      "Developed a computer vision pipeline to estimate gestational weight gain from clinical and publicly sourced image data, implementing deep learning models with OpenCV for real-time inference, targeting deployment for maternal health screening across Sub-Saharan Africa.",
      "Engineered fairness-aware model evaluation using TIDE-based identity annotation, enabling bias detection and counterfactual analysis across demographic attributes to ensure equitable model performance across diverse patient populations.",
    ],
    technologies: ["Python", "PyTorch", "OpenCV", "TensorFlow"],
  },
  {
    title: "Software Engineer Intern",
    company: "Centene Corporation",
    location: "St. Louis, MO",
    period: "May 2025 - December 2025",
    achievements: [
      "Designed and implemented a scalable large file ingestion pipeline using Spring Boot, AWS S3, Lambda, Step Functions, and DynamoDB to process and route document uploads to FileNet based on file size and business logic.",
      "Automated end-to-end file processing workflow including SFTP transfer, metadata generation, API integration, and scheduled status polling using AWS EventBridge and Secrets Manager, ensuring document lifecycle management.",
      "Designed and implemented cloud-native API auth framework with Spring Boot, OAuth 2.0/JWT, and Axway Gateway, integrating CyberArk for credential management and Radiant Logic for AD group-to-scope mapping.",
      "Implemented a CI/CD-ready microservice with automated token issuance/validation and Entra Key integration.",
    ],
    technologies: ["Java", "Spring Boot", "AWS", "OAuth 2.0", "Kubernetes"],
  },
];

export interface Project {
  title: string;
  description: string;
  technologies: string[];
  githubUrl: string;
  /** Set only when there is a real deployed demo. */
  liveUrl?: string;
  /** Featured projects get a large card with a screenshot and key features. */
  featured?: { image: string; features: string[] };
}

export const projects: Project[] = [
  {
    title: "Trade Lens",
    description: "A full-stack web platform for real-time stock analysis and market insights gathered by scraping data from Reddit.",
    technologies: ["TypeScript", "Python", "TursoDB", "Google Cloud"],
    githubUrl: "https://www.github.com/sid8285/tradelens",
    featured: {
      image: "/tradeLens1.png",
      features: ["Weekly updates", "Sentiment analysis", "Clean dashboard", "Mobile friendly"],
    },
  },
  {
    title: "BORD",
    description: "Task management app which utilizes monetary incentives to complete the tasks you set out to do.",
    technologies: ["Python", "Qwen3-VL", "Stripe", "AWS", "PostgreSQL"],
    githubUrl: "https://github.com/sid8285/BORD",
    featured: {
      image: "/BORD.png",
      features: ["Monetary incentives", "Task completion tracking", "Goal setting", "Progress visualization"],
    },
  },
  {
    title: "Sid's BlockChain",
    description: "Using python, I created my very own blockchain from scratch.",
    technologies: ["Python"],
    githubUrl: "https://www.github.com/sid8285/blockchain_project",
  },
  {
    title: "Portfolio Website",
    description: "Custom portfolio website detailing my projects and skills. You are viewing it right now!",
    technologies: ["TypeScript", "React", "AWS"],
    githubUrl: "https://www.github.com/sid8285/Personal-Portfolio",
  },
  {
    title: "Edge Sync Platform",
    description: "An edge-to-cloud transaction sync lab with two Go services that record sales locally and upload them to a central cloud when connectivity allows.",
    technologies: ["Go", "Docker", "Kubernetes"],
    githubUrl: "https://github.com/sid8285/edge-sync-service",
  },
];
