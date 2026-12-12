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
  /** Main picture on the simple (classic) page. */
  simplePhoto: "/photos/gt-sign.jpg",
};

export const quickFacts = [
  "Based in Atlanta, GA",
  "B.S. CS (Artificial Intelligence), Georgia Tech, May 2026",
  "M.S. CS (Computing Systems), Georgia Tech, May 2027",
  "2+ years of industry experience across 4 roles",
];

export interface SkillGroup {
  title: string;
  description: string;
  tech: string[];
}

export const skillGroups: SkillGroup[] = [
  {
    title: "Languages",
    description: "What I write production code, research code and side projects in",
    tech: ["Python", "Java", "Go", "C", "C++", "SQL", "PySpark", "TypeScript/JavaScript", "HTML/CSS", "Swift"],
  },
  {
    title: "Cloud & Backend",
    description: "Services, pipelines and infrastructure",
    tech: ["AWS", "Databricks", "FastAPI", "Spring Boot", "Node.js", "Google Cloud Platform", "Kubernetes", "MySQL"],
  },
  {
    title: "ML & Computer Vision",
    description: "Training and evaluating models",
    tech: ["TensorFlow", "Keras", "OpenCV", "YOLOv3"],
  },
  {
    title: "Frontend",
    description: "Web and Apple-platform interfaces",
    tech: ["React.js", "SwiftUI"],
  },
];

export interface Education {
  school: string;
  degree: string;
  focus: string;
  location: string;
  graduation: string;
  gpa: string;
  coursework?: string[];
}

export const education: Education[] = [
  {
    school: "Georgia Institute of Technology",
    degree: "Master of Science in Computer Science",
    focus: "Computing Systems",
    location: "Atlanta, GA",
    graduation: "May 2027",
    gpa: "4.0/4.0",
    coursework: ["Data Structures & Algorithms", "Machine Learning", "System Design"],
  },
  {
    school: "Georgia Institute of Technology",
    degree: "Bachelor of Science in Computer Science",
    focus: "Artificial Intelligence",
    location: "Atlanta, GA",
    graduation: "May 2026",
    gpa: "3.6/4.0",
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
    period: "May 2026 - August 2026",
    achievements: [
      "Designed and implemented an agentic AI skills framework leveraging LLMs (GPT, Claude) and GitHub Copilot, enabling dynamic sub-agent creation and task delegation; introduced folder-scoped Markdown context files consolidating monorepo context, reducing token consumption by 56% and deployed to production.",
      "Refactored metrics GraphQL APIs in Go (Golang), reducing average query response times by 25% (200ms → 150ms) across production services.",
      "Configured Kubernetes controllers to manage container image lifecycle across distributed store clusters, supporting reliable backend deployments at scale.",
    ],
    technologies: ["Go", "GraphQL", "Kubernetes", "LLMs (GPT, Claude)", "GitHub Copilot"],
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
    location: "Saint Louis, MO",
    period: "May 2025 - December 2025",
    achievements: [
      "Built and deployed a large-scale file ingestion pipeline using Java, Spring Boot, AWS S3, Step Functions, and DynamoDB, processing multi-GB uploads and routing to FileNet, reducing latency by 35%.",
      "Automated end-to-end file processing workflow including SFTP transfer, metadata generation, API integration, and scheduled status polling using AWS EventBridge and Secrets Manager to manage full document lifecycle.",
      "Designed and implemented cloud-native API auth framework with Spring Boot, OAuth 2.0/JWT, and Axway Gateway, integrating CyberArk for credential management and Radiant Logic for AD group-to-scope mapping.",
    ],
    technologies: ["Java", "Spring Boot", "AWS", "DynamoDB", "OAuth 2.0/JWT", "CyberArk"],
  },
  {
    title: "Software Engineer Intern",
    company: "World Wide Technology",
    location: "Saint Louis, MO",
    period: "May 2024 - April 2025",
    achievements: [
      "Built automated cleanup utilities in PowerShell on Microsoft Azure to retire M365 applications unused 5+ years, containerizing services with Docker for scalable cloud deployment; scoped data retention, dry-run design, exception handling, and alerting with team leads and senior engineers.",
      "Wrote integration tests validating cleanup behavior and authored an Ansible playbook to deploy the utility to an Azure Virtual Machine.",
    ],
    technologies: ["PowerShell", "Microsoft Azure", "Docker", "Ansible"],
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
    description: "A full-stack commitment-stakes app: put money on your goals, prove you did them with a photo. Uses Stripe authorize-and-capture holds and Qwen3-VL photo verification of task completion, hardened against fraud attack types.",
    technologies: ["Python", "Qwen3-VL", "Stripe", "FastAPI", "TypeScript"],
    githubUrl: "https://github.com/sid8285/BORD",
    featured: {
      image: "/BORD.png",
      features: ["Monetary incentives", "Task completion tracking", "Goal setting", "Progress visualization"],
    },
  },
  {
    title: "CosmoSim",
    description:
      "Georgia Tech team project extending CosmoSim, an open-source simulator of LEO satellite network capacity (IMC 2025), with a congestion-aware beam allocator. I built the evaluation: analysis scripts, tables and figures across 1,680 simulation runs, showing up to 6% more delivered throughput than the best baseline and much less stranded capacity.",
    technologies: ["Python", "NetworkX", "pandas", "Matplotlib"],
    githubUrl: "https://github.com/nkim205/CosmoSim",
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
