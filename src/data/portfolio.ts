export interface ExperienceItem {
  id: string;
  period: string;
  type: string;
  role: string;
  organization: string;
  description: string;
  highlights: string[];
  current?: boolean;
}

export interface FocusPillar {
  index: string;
  title: string;
  description: string;
  capabilities: string[];
}

export interface WorkItem {
  id: string;
  year: string;
  kind: string;
  title: string;
  description: string;
  stack: string[];
  href?: string;
  linkLabel?: string;
}

export interface SocialLink {
  label: string;
  href: string;
  handle: string;
}

export const PROFILE = {
  monogram: 'AT',
  name: 'Amudan Thangavel',
  firstName: 'AMUDAN',
  lastName: 'THANGAVEL',
  role: 'Staff Engineer',
  domain: 'Data Security',
  company: 'Palo Alto Networks',
  location: 'India',
  email: 'amudandthangavel@gmail.com',
  summary:
    'Architecting resilient data security systems, policy enforcement pipelines, and high-scale distributed infrastructure.',
  aboutLead:
    'I design and ship enterprise-grade security systems where correctness, throughput, and clarity have to hold up under real-world scale.',
  aboutBody: [
    'Currently, I work as a Staff Engineer in Data Security at Palo Alto Networks, building cloud-native systems that help organizations discover, govern, and protect sensitive data across complex environments.',
    'My background bridges software engineering, cybersecurity, and applied systems—from publishing a patent in autonomous robotics and shipping open-source developer tools to leading full-stack delivery during my internship at IIT Bombay.',
  ],
  portraitWebp: './images/amudan.webp',
  portraitJpg: './images/amudan.jpg',
  portraitAlt: 'Portrait of Amudan Thangavel',
  facts: [
    {
      label: 'Current Role',
      value: 'Staff Engineer',
      sub: 'Data Security · Palo Alto Networks',
    },
    {
      label: 'Education',
      value: 'B.E. in ECE',
      sub: 'KPR Institute of Engineering & Technology',
    },
    {
      label: 'Recognition',
      value: 'Published Patent',
      sub: 'Autonomous Robotics · IIT/NIT Winner',
    },
  ],
};

export const FOCUS_PILLARS: FocusPillar[] = [
  {
    index: '01',
    title: 'Data Security Architecture',
    description:
      'Designing deterministic discovery, classification, and policy enforcement architectures that protect sensitive enterprise data without sacrificing velocity.',
    capabilities: ['DLP Pipelines', 'Zero-Trust Boundaries', 'Policy Engines', 'Data Governance'],
  },
  {
    index: '02',
    title: 'Distributed Systems',
    description:
      'Engineering fault-tolerant backend services built for horizontal scale, low latency, predictable failure modes, and deep operational observability.',
    capabilities: ['Cloud-Native Services', 'Event Streaming', 'Reliability', 'Performance Tuning'],
  },
  {
    index: '03',
    title: 'Applied AI & Security',
    description:
      'Pairing machine learning with disciplined security engineering to surface high-signal risk insights and reduce operational noise at scale.',
    capabilities: ['Risk Detection', 'Python / ML', 'Threat Analysis', 'Secure Defaults'],
  },
  {
    index: '04',
    title: 'Developer Experience & Web',
    description:
      'Crafting crisp technical interfaces, CLI tooling, and zero-friction developer workflows where engineering rigor meets thoughtful visual design.',
    capabilities: ['TypeScript / React', 'Django', 'CLI Tooling', 'Interactive 3D Web'],
  },
];

export const EXPERIENCE: ExperienceItem[] = [
  {
    id: 'panw',
    period: '2024 — PRESENT',
    type: 'Full-Time',
    role: 'Staff Engineer — Data Security',
    organization: 'Palo Alto Networks',
    current: true,
    description:
      'Leading core engineering initiatives within the Data Security group, focused on building scalable, high-reliability security platforms for enterprise environments.',
    highlights: [
      'Architecting resilient data security pipelines and policy enforcement workflows designed for large-scale production workloads.',
      'Driving end-to-end technical design, system performance improvements, and cross-team engineering alignment.',
      'Mentoring engineers and establishing pragmatic reliability, security, and maintainability standards.',
    ],
  },
  {
    id: 'iit-bombay',
    period: '2023',
    type: 'Internship · 7 Weeks',
    role: 'Full Stack Developer Intern',
    organization: 'Indian Institute of Technology (IIT) Bombay',
    description:
      'Led the design and full-stack implementation of a web platform dedicated to learning programming languages interactively.',
    highlights: [
      'Owned interface architecture, user workflows, and core application delivery end to end.',
      'Awarded a stipend of ₹15,000 in recognition of diligent engineering execution.',
    ],
  },
  {
    id: 'verzeo',
    period: '2022',
    type: 'Internship · 8 Weeks',
    role: 'Cyber Security Intern',
    organization: 'Verzeo',
    description:
      'Collaborated with cybersecurity practitioners to analyze real-world attack vectors, operating system weaknesses, and defensive controls.',
    highlights: [
      'Studied social engineering mechanics, threat modeling, and practical mitigation strategies.',
      'Hands-on exploration of system authentication security and defensive hardening.',
    ],
  },
];

export const EDUCATION = {
  period: '2020 — 2024',
  degree: 'Bachelor of Engineering — Electronics & Communication Engineering',
  institution: 'KPR Institute of Engineering and Technology, Coimbatore',
  notes:
    'Focused on software systems, cybersecurity, artificial intelligence, and robotics—representing the institute across national and international technical competitions.',
};

export const SELECTED_WORK: WorkItem[] = [
  {
    id: 'robotic-bird',
    year: '2023',
    kind: 'Published Patent · Robotics',
    title: 'Robotic Predatory Bird',
    description:
      'Bio-inspired autonomous robotics system engineered for aerospace and agricultural deterrence scenarios, culminating in a published patent alongside competition recognition.',
    stack: ['Robotics', 'Embedded Systems', 'ROS', 'Autonomous Control'],
  },
  {
    id: 'cli-typer',
    year: '2025',
    kind: 'Open Source · Developer Tool',
    title: 'CLI Typer',
    description:
      'A zero-dependency, offline curses-based typing trainer for the terminal. Features live WPM and accuracy metrics, deterministic word sequences via --seed, configurable modes, and an interactive on-screen keyboard overlay—distributed via PyPI and Homebrew.',
    stack: ['Python', 'curses', 'PyPI', 'Homebrew', 'MIT'],
    href: 'https://github.com/AmudanThangavel/cli-typer',
    linkLabel: 'View Repository',
  },
  {
    id: 'portfolio-3d',
    year: '2026',
    kind: 'Design Engineering · 3D Web',
    title: 'Interactive Data-Security Portfolio',
    description:
      'Adaptive dark/light engineering portfolio featuring a beveled 3D Data Security Shield framed by machined code brackets (< >), a floating policy.guard.ts terminal card, animated DLP inspection sweep, and WCAG-aware Swiss typography deployed for free on GitHub Pages.',
    stack: ['React', 'TypeScript', 'Three.js', 'Framer Motion', 'GitHub Pages'],
    href: 'https://github.com/AmudanThangavel/My-Portfolio',
    linkLabel: 'View Source',
  },
];

export const SOCIAL_LINKS: SocialLink[] = [
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/amudanthangavel',
    handle: 'in/amudanthangavel',
  },
  {
    label: 'GitHub',
    href: 'https://github.com/AmudanThangavel',
    handle: '@AmudanThangavel',
  },
  {
    label: 'X / Twitter',
    href: 'https://twitter.com/amudanthangavel',
    handle: '@amudanthangavel',
  },
];

export const NAV_ITEMS = [
  { id: 'about', label: 'About' },
  { id: 'focus', label: 'Focus' },
  { id: 'experience', label: 'Experience' },
  { id: 'work', label: 'Work' },
  { id: 'contact', label: 'Contact' },
];
