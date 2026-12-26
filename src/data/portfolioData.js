export const PROFILE = {
  name: 'Mohamed Esam Ellakany',
  monogram: 'M',
  title: 'MY JOURNEY',
  subtitle: 'Software Engineer · .NET & Angular',
  tagline:
    'Walk through the milestones, projects, and skills that built my career.',
  location: 'Kafr El-Shaikh, EG · Ready to Relocate',
  email: 'mohamedesamellakany33@gmail.com',
  phone: '+20 109 671 0329',
  whatsapp: '201096710329',
  github: 'https://github.com/Mohamed-Ellakany',
  linkedin: 'https://www.linkedin.com/in/mohamed-esam-ellakany',
  cvUrl: './cv/Mohamed-Ellakany-CV.pdf',
  cvDriveUrl: 'https://drive.google.com/file/d/1Mi7mfevuw9DiA17Mv0F2uPvFLaWP7CLt/view?usp=drivesdk',
  cvDriveFolderUrl: 'https://drive.google.com/drive/folders/1LjapVQKnUB-0JIVU5a_ORQWqjredVv9s',
  nightTimeLabel: '11:42 PM',
  dayTimeLabel: '10:30 AM'
};

export const PATH_CONTROL_POINTS = [
  [0, 0, 8],
  [0, 0, 0],
  [-2.6, 0.0, -24],
  [3.6, 0.45, -50],
  [-2.2, 1.25, -78],
  [3.6, 2.35, -104],
  [-1.6, 3.85, -128],
  [0, 6.2, -154]
];

// Ordered chronologically based on Mohamed's latest CV
export const STATIONS = [
  {
    id: 'university',
    number: '01',
    navLabel: 'University',
    title: 'BHI — Higher Institute for Engineering & Technology',
    subtitle: 'Bachelor of Computer Engineering · Very Good (GPA 3.27/4)',
    period: '2020 – 2025',
    accentColor: '#f5b041',
    glowColor: 0xffb347,
    ringColor: 0xffb347,
    side: 'left',
    buildingPos: [-13.5, 0, -22],
    buildingRotY: Math.PI * 0.34,
    ringPos: [-7.6, 0, -22],
    triggerRadius: 5.5,
    collider: { x: -13.5, z: -22, halfW: 6.4, halfD: 5.2, rotY: Math.PI * 0.34 },
    highlights: [
      { icon: 'graduation-cap', text: 'Bachelor of Computer Engineering (2020 – 2025) · Very Good (GPA 3.27/4)' },
      { icon: 'heart-pulse', text: 'Graduation Project: Shoryan — BloodBank (Graded A+)' },
      { icon: 'cpu', text: 'Foundations: C++, C#, OOP, Algorithms, Data Structures & Logic Design' }
    ],
    tags: ['C++', 'C#', 'OOP', 'Algorithms', 'Data Structures', 'Logic Design', 'SQL Server'],
    projects: [
      {
        id: 'shoryan',
        name: 'Shoryan (BloodBank)',
        role: 'BSc Graduation Project · Graded A+',
        category: 'Full-Stack .NET',
        githubUrl: 'https://github.com/Mohamed-Ellakany/BloodBankWebSolution',
        description:
          'Blood bank management system built with Clean Architecture (Domain, Application, Infrastructure, API, MVC). Tracks blood bags, plasma & platelets, donors & reservations, community posts, JWT + Email OTP auth, SignalR real-time chat, Hangfire background email jobs, and AI blood recommendation/prediction endpoints.',
        stack: ['ASP.NET Core (.NET 10)', 'C#', 'EF Core', 'SQL Server', 'SignalR', 'Hangfire', 'JWT'],
        accent: '#ef4444'
      }
    ],
    ctaLabel: 'Explore Shoryan Case Study',
    modalTarget: 'project:shoryan'
  },
  {
    id: 'route',
    number: '02',
    navLabel: 'Route',
    title: 'Route Academy',
    subtitle: 'Full-Stack Web Development Diploma',
    period: 'Apr 2023 – Mar 2024',
    accentColor: '#38bdf8',
    glowColor: 0x38bdf8,
    ringColor: 0x38bdf8,
    side: 'right',
    buildingPos: [14.2, 0.45, -48],
    buildingRotY: -Math.PI * 0.36,
    ringPos: [8.4, 0.45, -48],
    triggerRadius: 5.5,
    collider: { x: 14.2, z: -48, halfW: 6.2, halfD: 4.8, rotY: -Math.PI * 0.36 },
    highlights: [
      { icon: 'layers', text: 'Full-Stack path: HTML, CSS, JS, Bootstrap, Angular, C#, ASP.NET Core, EF Core, LINQ & Redis' },
      { icon: 'code-2', text: 'Trained on 15+ progressive projects (HTML/CSS → Bootstrap → JS → Full-Stack .NET APIs)' },
      { icon: 'cpu', text: 'Capstone highlight: Talabat Ordering REST API (Layered Architecture + Redis + JWT)' }
    ],
    tags: ['HTML', 'CSS', 'JavaScript', 'Bootstrap', 'Angular', 'C#', 'ASP.NET', 'EF Core', 'LINQ', 'Redis'],
    projects: [
      {
        id: 'talabat',
        name: 'Talabat',
        role: 'Route Capstone · Ordering REST API',
        category: 'Full-Stack .NET',
        githubUrl: 'https://github.com/Mohamed-Ellakany/Talabat',
        description:
          'Layered ASP.NET Core (.NET 6) Ordering REST API (Core, Repository, Services, API) featuring ASP.NET Identity + JWT auth, products catalog, Redis-backed shopping baskets, orders with delivery methods, Repository pattern, separate Store & Identity databases with EF Core migrations, AutoMapper & Swagger.',
        stack: ['ASP.NET Core (.NET 6)', 'C#', 'EF Core', 'SQL Server', 'Redis', 'JWT', 'AutoMapper'],
        accent: '#38bdf8'
      },
      {
        id: 'route-web-labs',
        name: '15+ Hands-On Web Labs',
        role: 'HTML/CSS · Bootstrap · JavaScript Training',
        category: 'Frontend / Web',
        githubUrl: 'https://github.com/Mohamed-Ellakany?tab=repositories',
        description:
          'Built a wide progression of practical projects throughout Route: HTML/CSS layouts (Bakery, Fokir, Leon, Mealify), Bootstrap sites (Daniels, DevFolio), interactive JS apps (Weather, Games, Bookmarks, Quote Generator, Login System), and C#/.NET backend practice.',
        stack: ['HTML5', 'CSS3', 'Bootstrap', 'JavaScript', 'Angular', 'C#'],
        accent: '#0ea5e9'
      }
    ],
    ctaLabel: 'View Talabat & Route Projects',
    modalTarget: 'project:talabat'
  },
  {
    id: 'orange',
    number: '03',
    navLabel: 'Orange',
    title: 'Orange Digital Center',
    subtitle: 'Software Engineering Internship',
    period: 'Aug 2024 – Oct 2024',
    accentColor: '#ff7900',
    glowColor: 0xff7900,
    ringColor: 0xff7900,
    side: 'left',
    buildingPos: [-13.8, 1.2, -74],
    buildingRotY: Math.PI * 0.34,
    ringPos: [-7.5, 1.2, -74],
    triggerRadius: 5.6,
    collider: { x: -13.8, z: -74, halfW: 6.2, halfD: 4.8, rotY: Math.PI * 0.34 },
    highlights: [
      { icon: 'database', text: 'Designed relational & NoSQL database structures for application data' },
      { icon: 'zap', text: 'Improved performance via database optimization & efficient data handling' },
      { icon: 'git-branch', text: 'Collaborated in Agile teams using Git throughout development' }
    ],
    tags: ['Relational DB', 'NoSQL', 'Optimization', 'Agile', 'Git', 'Backend'],
    projects: [],
    ctaLabel: 'View Engineering Stack',
    modalTarget: 'skills'
  },
  {
    id: 'army',
    number: '04',
    navLabel: 'Army Service',
    title: 'Army Service',
    subtitle: 'Military Status: Completed',
    period: 'Completed',
    accentColor: '#eab308',
    glowColor: 0xeab308,
    ringColor: 0xeab308,
    side: 'right',
    buildingPos: [13.8, 2.25, -98],
    buildingRotY: -Math.PI * 0.36,
    ringPos: [8.2, 2.25, -98],
    triggerRadius: 5.4,
    collider: { x: 13.8, z: -98, halfW: 5.4, halfD: 5.4, rotY: -Math.PI * 0.36 },
    highlights: [
      { icon: 'shield-check', text: 'Completed National Military Service' },
      { icon: 'compass', text: 'Built discipline, operational resilience, and team leadership' },
      { icon: 'rocket', text: 'Ready for full-time engineering impact' }
    ],
    tags: ['Discipline', 'Leadership', 'Team Operations', 'Resilience'],
    projects: [],
    ctaLabel: 'View All Milestones',
    modalTarget: 'achievements'
  },
  {
    id: 'iti',
    number: '05',
    navLabel: 'ITI',
    title: 'ITI — Information Technology Institute',
    subtitle: 'Exceptional 11-Month Diploma · Ranked #1 in Track',
    period: 'Oct 2025 – Sep 2026 (11 Months)',
    accentColor: '#f43f5e',
    glowColor: 0xf43f5e,
    ringColor: 0xf43f5e,
    side: 'left',
    buildingPos: [-12.6, 3.6, -120],
    buildingRotY: Math.PI * 0.34,
    ringPos: [-7.0, 3.6, -120],
    triggerRadius: 5.6,
    collider: { x: -12.6, z: -120, halfW: 6.4, halfD: 5.0, rotY: Math.PI * 0.34 },
    highlights: [
      { icon: 'trophy', text: 'Ranked First Place (#1) in ITI — Top Graduate' },
      { icon: 'calendar', text: 'Exceptional 11-Month Intensive Diploma (BI-Infused CRM & Software Engineering)' },
      { icon: 'leaf', text: 'Graduation Project: GreenMind — Deployed AI + RAG Agricultural Platform' }
    ],
    tags: ['Software Engineering', 'ASP.NET Core 10', 'Semantic Kernel', 'RAG', 'Dynamics 365', 'EF Core', 'SQL Server', 'xUnit'],
    projects: [
      {
        id: 'green-mind',
        name: 'GreenMind',
        role: 'ITI Graduation Project · Ranked #1 · Live Deployed',
        category: 'AI / RAG',
        githubUrl: 'https://github.com/Mohamed-Ellakany/GreenMind-Backend',
        liveUrl: 'https://green-mind-silk.vercel.app',
        description:
          'Production-minded GenAI agricultural decision-support platform built with Clean Architecture (ASP.NET Core 10, EF Core, SQL Server). Features Microsoft Semantic Kernel agents & plugins, RAG grounded in EU compliance PDFs (PdfPig chunking), Arabic-first chat, vision disease analysis, WeatherAPI & NASA POWER telemetry, human-in-the-loop task approvals, SignalR, Serilog, rate limiting, and xUnit tests.',
        stack: ['.NET 10', 'Semantic Kernel', 'RAG', 'EF Core', 'SQL Server', 'SignalR', 'Serilog', 'xUnit'],
        accent: '#22c55e'
      }
    ],
    ctaLabel: 'View GreenMind Case Study',
    modalTarget: 'project:green-mind'
  },
  {
    id: 'certificates',
    number: '06',
    navLabel: 'Certificates',
    title: 'Certificates & Credentials',
    subtitle: 'Verified Learning Across Leading Global Platforms',
    period: 'Continuous Growth',
    accentColor: '#10b981',
    glowColor: 0x10b981,
    ringColor: 0x10b981,
    side: 'right',
    buildingPos: [12.0, 4.9, -138],
    buildingRotY: -Math.PI * 0.32,
    ringPos: [6.8, 4.9, -138],
    triggerRadius: 5.5,
    collider: { x: 12.0, z: -138, halfW: 5.2, halfD: 4.8, rotY: -Math.PI * 0.32 },
    highlights: [
      { icon: 'award', text: 'ALX, Coursera, Edraak, GDSC, ITI, ITIDA, Orange, Route, RouteUp & Udacity' },
      { icon: 'folder-tree', text: 'Browse all 17 certificates organized by platform in an interactive tree' }
    ],
    tags: ['ALX', 'Coursera', 'Edraak', 'GDSC', 'ITI', 'ITIDA', 'Orange', 'Route', 'RouteUp', 'Udacity'],
    projects: [],
    ctaLabel: 'Open Certificates Tree',
    modalTarget: 'certificates'
  },
  {
    id: 'achievements',
    number: '07',
    navLabel: 'Achievements',
    title: 'Achievements & Honors',
    subtitle: 'Recognition, Excellence & Real-World Delivery',
    period: 'Career Highlights',
    accentColor: '#c77dff',
    glowColor: 0xc77dff,
    ringColor: 0xc77dff,
    side: 'left',
    buildingPos: [-11.5, 5.1, -142],
    buildingRotY: Math.PI * 0.3,
    ringPos: [-6.4, 5.1, -142],
    triggerRadius: 5.2,
    collider: { x: -11.5, z: -142, halfW: 4.5, halfD: 4.5, rotY: Math.PI * 0.3 },
    highlights: [
      { icon: 'trophy', text: 'Ranked First Place (#1) in ITI — Top Graduate' },
      { icon: 'award', text: 'Honored by Minister of Communications Raafat Hindi & Dr. Heba Saleh (ITI President)' },
      { icon: 'graduation-cap', text: 'Among the Top Students of the Cohort at BHI (GPA 3.27/4)' },
      { icon: 'file-badge', text: '10+ Certificates across Agile, Soft Skills, UX & Software Engineering' }
    ],
    tags: ['Rank #1 ITI', 'Minister Honored', 'Top BHI Graduate', '10+ Certificates', 'Agile', 'Soft Skills'],
    projects: [],
    ctaLabel: 'Open Achievements Hall',
    modalTarget: 'achievements'
  },
  {
    id: 'next-chapter',
    number: '08',
    navLabel: "What's Next?",
    title: 'The Next Chapter',
    subtitle: 'Career · Impact · Growth',
    period: '2026 & Beyond',
    accentColor: '#ffb347',
    glowColor: 0xffb347,
    ringColor: 0xffb347,
    side: 'center',
    buildingPos: [0, 6.2, -155],
    buildingRotY: 0,
    ringPos: [0, 6.2, -148.5],
    triggerRadius: 6.0,
    collider: { x: 0, z: -158, halfW: 7.5, halfD: 2.5, rotY: 0 },
    highlights: [
      { icon: 'sparkles', text: "Let's build something impactful together." },
      { icon: 'briefcase', text: 'Open to Software Engineer (.NET / Backend / AI) roles' }
    ],
    tags: ['Contact Me', 'Show CV', 'Download CV', 'LinkedIn', 'GitHub'],
    projects: [],
    ctaLabel: 'Connect & View CV',
    modalTarget: 'contact'
  }
];

export const TECH_STACK = [
  { name: 'C#', category: 'Language', color: '#a855f7', badge: 'C#' },
  { name: 'C++', category: 'CS Foundations', color: '#6366f1', badge: 'C++' },
  { name: 'ASP.NET Core (.NET 10)', category: 'Backend / Web API', color: '#7c3aed', badge: '.NET' },
  { name: 'ASP.NET Core MVC', category: 'Web Framework', color: '#6d28d9', badge: 'MVC' },
  { name: 'Entity Framework Core', category: 'ORM', color: '#8b5cf6', badge: 'EF' },
  { name: 'LINQ', category: 'Data Querying', color: '#9333ea', badge: 'LINQ' },
  { name: 'Clean Architecture', category: 'Architecture', color: '#10b981', badge: 'CA' },
  { name: 'System Design', category: 'Engineering', color: '#059669', badge: 'SYS' },
  { name: 'SignalR & Hangfire', category: 'Real-Time & Jobs', color: '#0ea5e9', badge: 'RT' },
  { name: 'Angular', category: 'Frontend SPA', color: '#f43f5e', badge: 'Ng' },
  { name: 'JavaScript', category: 'Language', color: '#f59e0b', badge: 'JS' },
  { name: 'TypeScript', category: 'Language', color: '#3178c6', badge: 'TS' },
  { name: 'HTML5, CSS3 & Bootstrap', category: 'Frontend UI', color: '#f97316', badge: 'UI' },
  { name: 'SQL Server & SSMS', category: 'Relational DB', color: '#ef4444', badge: 'SQL' },
  { name: 'PostgreSQL', category: 'Relational DB', color: '#336791', badge: 'PG' },
  { name: 'MongoDB', category: 'Data Modeling', color: '#47a248', badge: 'MDB' },
  { name: 'NoSQL Databases', category: 'Data Modeling', color: '#14b8a6', badge: 'NoSQL' },
  { name: 'Redis', category: 'Caching', color: '#dc2626', badge: 'Rds' },
  { name: 'Microsoft Semantic Kernel', category: 'AI & LLM Agents', color: '#c084fc', badge: 'AI' },
  { name: 'RAG & PdfPig', category: 'GenAI Systems', color: '#a855f7', badge: 'RAG' },
  { name: 'Microsoft Dynamics 365', category: 'BI-Infused CRM', color: '#2563eb', badge: 'D365' },
  { name: 'Docker', category: 'DevOps', color: '#0284c7', badge: 'Dkr' },
  { name: 'xUnit & FluentValidation', category: 'Testing & Quality', color: '#22c55e', badge: 'TST' },
  { name: 'OOP, DSA & Logic Design', category: 'CS Core', color: '#64748b', badge: 'CS' },
  { name: 'Git & Agile / Scrum', category: 'Workflow', color: '#10b981', badge: 'Git' }
];

export const SOFT_SKILLS = [
  { name: 'Negotiation', detail: 'Aligning stakeholders & reaching practical agreements', badge: 'NEG' },
  { name: 'Presentation Skills', detail: 'Explaining technical architectures clearly & confidently', badge: 'PRE' },
  { name: 'Team Collaboration', detail: 'Delivering team projects smoothly in Agile sprints', badge: 'TEAM' },
  { name: 'Problem Solving', detail: 'Breaking down complex engineering challenges cleanly', badge: 'PS' },
  { name: 'Communication', detail: 'Clear Arabic & Upper-Intermediate English communication', badge: 'COM' },
  { name: 'Leadership & Discipline', detail: 'Proven accountability from top academic & military experience', badge: 'LEAD' },
  { name: 'Time Management', detail: 'Balancing deadlines across intensive diplomas & projects', badge: 'TIME' },
  { name: 'Adaptability', detail: 'Rapidly learning new stacks, tools & AI workflows', badge: 'ADP' }
];

export const EXTRA_PROJECTS = [
  {
    id: 'shopiva',
    name: 'Shopiva',
    role: 'Multi-Role E-Commerce REST API · Team Project',
    category: 'Full-Stack .NET',
    stationTitle: 'Team Project',
    period: '.NET 10',
    githubUrl: 'https://github.com/Mohamed-Ellakany/Shopiva',
    description:
      'Multi-role e-commerce REST API (Admin, Seller, Customer) built with ASP.NET Core (.NET 10), EF Core, SQL Server, Redis cart caching, Stripe payments, JWT + refresh tokens, email OTP verification, product reviews, pagination, FluentValidation, MailKit & Swagger.',
    stack: ['ASP.NET Core (.NET 10)', 'C#', 'SQL Server', 'Redis', 'Stripe', 'JWT', 'FluentValidation'],
    accent: '#8b5cf6'
  },
  {
    id: 'bookify',
    name: 'Bookify',
    role: 'Book Catalog Management · MVC Web App',
    category: 'Full-Stack .NET',
    stationTitle: 'Featured Project',
    period: '.NET 10',
    githubUrl: 'https://github.com/Mohamed-Ellakany/Bookify.Solution',
    description:
      'ASP.NET Core MVC (.NET 10) catalog management app for books, copies, authors & categories featuring role-based Identity with two-factor authentication pages, Cloudinary cover uploads, AutoMapper, and smooth AJAX modal forms.',
    stack: ['ASP.NET Core MVC', 'C#', 'EF Core', 'SQL Server', 'Cloudinary', 'AutoMapper'],
    accent: '#0ea5e9'
  },
  {
    id: 'event-booking',
    name: 'Event Booking System',
    role: '3-Layer Event Booking REST API',
    category: 'Full-Stack .NET',
    stationTitle: 'Featured Project',
    period: '.NET 9',
    githubUrl: 'https://github.com/Mohamed-Ellakany/Event-Booking-System.Solution',
    description:
      'Three-layer REST API (DAL, BLL, PL) for browsing and booking events with categories, pricing, date & location management, JWT auth, Admin/User roles, seeded data, FluentValidation, Mapster, and OpenAPI Swagger UI.',
    stack: ['ASP.NET Core (.NET 9)', 'C#', 'EF Core', 'SQL Server', 'JWT', 'Mapster'],
    accent: '#f59e0b'
  }
];

export const ACHIEVEMENTS_LIST = [
  {
    title: 'First Place (#1) — ITI',
    detail: 'Ranked #1 across the exceptional 11-month Information Technology Institute (ITI) Professional Diploma cohort.',
    badge: 'Rank #1'
  },
  {
    title: 'Honored by Minister Raafat Hindi & Dr. Heba Saleh',
    detail: 'Officially honored by the Minister of Communications & IT (H.E. Raafat Hindi) and the ITI President (Dr. Heba Saleh) for achieving First Place.',
    badge: 'National Honor'
  },
  {
    title: 'Top of Cohort — BHI (A+ Graduation Project)',
    detail: 'Graduated among the top Computer Engineering students at BHI (Very Good · GPA 3.27 / 4.0) with an A+ graduation project (Shoryan).',
    badge: 'Top Student · A+'
  },
  {
    title: '17 Verified Certificates Across 10 Platforms',
    detail: 'Earned 17 certificates spanning Agile, Soft Skills, UX Design, System Design, Production APIs, and Software Engineering (ALX, Coursera, Edraak, GDSC, ITI, ITIDA, Orange, Route, RouteUp, Udacity).',
    badge: '17 Certs'
  },
  {
    title: 'Software Engineering Internship — Orange Digital Center',
    detail: 'Selected for Orange Digital Center internship focusing on database design, performance optimization, Git, and Agile collaboration.',
    badge: 'Internship'
  }
];
