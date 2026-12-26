import {
  ACHIEVEMENTS_LIST,
  EXTRA_PROJECTS,
  PROFILE,
  SOFT_SKILLS,
  STATIONS,
  TECH_STACK
} from '../data/portfolioData.js';
import { isArabic } from './i18n.js';

/**
 * Arabic overlay translations.
 * Strict rule: ALL company/organization names, course providers, university/college,
 * ITI, project names, technologies, and core job/tech terms remain in English.
 */

const PROFILE_AR = {
  name: 'مـحـمـد اللـــقانى',
  title: 'رحلــــــــتى',
  subtitle: 'Software Engineer · .NET & Angular',
  tagline: 'تجول بين المحطات والمشاريع والمهارات التي صنعت مسيرتي.',
  location: 'كفر الشيخ، مصر · جاهز للانتقال'
};

const STATIONS_AR = {
  university: {
    navLabel: 'الجامعة',
    title: 'BHI — Higher Institute for Engineering & Technology',
    subtitle: 'بكالوريوس هندسة الحاسب · جيد جداً (GPA 3.27/4)',
    period: '2020 – 2025',
    highlights: [
      'بكالوريوس هندسة الحاسب (2020 – 2025) · جيد جداً (GPA 3.27/4)',
      'مشروع التخرج: Shoryan — BloodBank (تقدير +A)',
      'الأساسيات: C++, C#, OOP, Algorithms, Data Structures & Logic Design'
    ],
    ctaLabel: 'استعرض دراسة حالة Shoryan',
    projects: {
      shoryan: {
        role: 'مشروع التخرج · تقدير +A',
        description:
          'نظام إدارة بنك دم مبني بـ Clean Architecture (Domain, Application, Infrastructure, API, MVC). يتابع أكياس الدم والبلازما والصفائح والمتبرعين والحجوزات، ومشاركات المجتمع، ومصادقة JWT + Email OTP، وشات لحظي بـ SignalR، ومهام بريد في الخلفية بـ Hangfire، وواجهات AI للتوصية والتنبؤ.'
      }
    }
  },
  route: {
    navLabel: 'Route',
    title: 'Route Academy',
    subtitle: 'دبلومة Full-Stack Web Development',
    period: 'أبريل 2023 – مارس 2024',
    highlights: [
      'مسار Full-Stack: HTML, CSS, JS, Bootstrap, Angular, C#, ASP.NET Core, EF Core, LINQ & Redis',
      'التدريب على +15 مشروع عملي متدرج (HTML/CSS → Bootstrap → JS → Full-Stack .NET APIs)',
      'مشروع التخرج: Talabat Ordering REST API (Layered Architecture + Redis + JWT)'
    ],
    ctaLabel: 'شاهد مشاريع Talabat و Route',
    projects: {
      talabat: {
        role: 'مشروع ختام Route · Ordering REST API',
        description:
          'Ordering REST API مبني بـ ASP.NET Core (.NET 6) وفق معمارية الطبقات (Core, Repository, Services, API)، ويتضمن مصادقة ASP.NET Identity + JWT، وكتالوج منتجات، وسلة تسوق مدعومة بـ Redis، وإدارة طلبات وطرق توصيل، وقاعدتي بيانات منفصلتين لـ Store و Identity مع EF Core migrations و AutoMapper و Swagger.'
      },
      'route-web-labs': {
        role: 'تدريب عملي: HTML/CSS · Bootstrap · JavaScript',
        description:
          'تنفيذ مجموعة كبيرة من المشاريع العملية طوال فترة Route: تصميمات HTML/CSS (Bakery, Fokir, Leon, Mealify)، ومواقع Bootstrap (Daniels, DevFolio)، وتطبيقات JS تفاعلية (Weather, Games, Bookmarks, Quote Generator, Login System)، وتطبيقات Backend بـ C#/.NET.'
      }
    }
  },
  orange: {
    navLabel: 'Orange',
    title: 'Orange Digital Center',
    subtitle: 'تدريب Software Engineering',
    period: 'أغسطس 2024 – أكتوبر 2024',
    highlights: [
      'تصميم هياكل قواعد بيانات Relational و NoSQL لبيانات التطبيقات',
      'تحسين الأداء عبر تحسين قواعد البيانات وإدارة البيانات بكفاءة',
      'التعاون ضمن فرق Agile باستخدام Git طوال دورة التطوير'
    ],
    ctaLabel: 'عرض المهارات والتقنيات'
  },
  army: {
    navLabel: 'الخدمة العسكرية',
    title: 'الخدمة العسكرية',
    subtitle: 'الموقف من التجنيد: أُنهيت بنجاح',
    period: 'مكتملة',
    highlights: [
      'إتمام الخدمة العسكرية الوطنية',
      'اكتساب الانضباط والمرونة التشغيلية والعمل القيادي ضمن فريق',
      'جاهز للعمل بدوام كامل وتحقيق أثر هندسي حقيقي'
    ],
    ctaLabel: 'عرض جميع المحطات'
  },
  iti: {
    navLabel: 'ITI',
    title: 'ITI — Information Technology Institute',
    subtitle: 'الدبلومة الاستثنائية 11 شهر · المركز الأول على المسار (#1)',
    period: 'أكتوبر 2025 – سبتمبر 2026 (11 شهر)',
    highlights: [
      'المركز الأول (#1) في ITI — الأول على الدفعة',
      'دبلومة مكثفة استثنائية لمدة 11 شهر (BI-Infused CRM & Software Engineering)',
      'مشروع التخرج: GreenMind — منصة زراعية مدعومة بـ AI + RAG ومنشورة Online'
    ],
    ctaLabel: 'استعرض دراسة حالة GreenMind',
    projects: {
      'green-mind': {
        role: 'مشروع تخرج ITI · المركز الأول (#1) · Live Deployed',
        description:
          'منصة ذكاء اصطناعي زراعية لدعم القرار مبنية بـ Clean Architecture (ASP.NET Core 10, EF Core, SQL Server). تعتمد على وكلاء وإضافات Microsoft Semantic Kernel، ونظام RAG مبني على ملفات EU PDFs عبر PdfPig، ودردشة عربية السياق، وتحليل أمراض النبات بالرؤية الحاسوبية، وبيانات WeatherAPI و NASA POWER، وموافقات بشرية على المهام، مع SignalR و Serilog و rate limiting واختبارات xUnit.'
      }
    }
  },
  certificates: {
    navLabel: 'الشهادات',
    title: 'الشهادات والاعتمادات',
    subtitle: 'تعلم موثق عبر أبرز المنصات العالمية',
    period: 'تطور مستمر',
    highlights: [
      'ALX, Coursera, Edraak, GDSC, ITI, ITIDA, Orange, Route, RouteUp & Udacity',
      'تصفح جميع الـ 17 شهادة منظمة حسب الجهة في شجرة تفاعلية'
    ],
    ctaLabel: 'افتح شجرة الشهادات'
  },
  achievements: {
    navLabel: 'الإنجازات',
    title: 'الإنجازات والتكريمات',
    subtitle: 'التميز والتكريم والتنفيذ العملي',
    period: 'أبرز المحطات',
    highlights: [
      'المركز الأول (#1) في ITI — الأول على الدفعة',
      'تكريم من وزير الاتصالات المهندس رأفت هندي والدكتورة هبة صالح (رئيسة ITI)',
      'ضمن أوائل الدفعة في BHI (جيد جداً · GPA 3.27/4)',
      'أكثر من 10 شهادات في Agile والمهارات الشخصية و UX و Software Engineering'
    ],
    ctaLabel: 'افتح قاعة الإنجازات'
  },
  'next-chapter': {
    navLabel: 'الخطوة القادمة؟',
    title: 'الفصل القادم',
    subtitle: 'مسيرة · أثر · نمو',
    period: '2026 وما بعدها',
    highlights: [
      'خلينا نبني حاجة مؤثرة سوا.',
      'متاح لفرص Software Engineer (.NET / Backend / AI)'
    ],
    ctaLabel: 'تواصل وعرض الـ CV'
  }
};

const EXTRA_PROJECTS_AR = {
  shopiva: {
    role: 'متجر إلكتروني متعدد الأدوار REST API · مشروع جماعي',
    stationTitle: 'مشروع جماعي',
    description:
      'REST API لمتجر إلكتروني متعدد الأدوار (Admin, Seller, Customer) مبني بـ ASP.NET Core (.NET 10) و EF Core و SQL Server، مع تخزين سلة التسوق في Redis، ودفع Stripe، ومصادقة JWT + refresh tokens، وتحقق Email OTP، ومراجعات المنتجات، و pagination، و FluentValidation و MailKit و Swagger.'
  },
  bookify: {
    role: 'نظام إدارة مكتبة وكتب · MVC Web App',
    stationTitle: 'مشروع مميز',
    description:
      'تطبيق ويب لإدارة الكتب والنسخ والمؤلفين والتصنيفات باستخدام ASP.NET Core MVC (.NET 10)، مع نظام صلاحيات Identity وصفحات 2FA، ورفع أغلفة الكتب عبر Cloudinary، و AutoMapper، ونوافذ AJAX تفاعلية سلسة.'
  },
  'event-booking': {
    role: 'نظام حجز فعاليات · 3-Layer REST API',
    stationTitle: 'مشروع مميز',
    description:
      'REST API ثلاثي الطبقات (DAL, BLL, PL) لاستعراض وحجز الفعاليات مع إدارة التصنيفات والأسعار والمواعيد والمواقع، ومصادقة JWT، وأدوار Admin/User، وبيانات أولية، و FluentValidation، و Mapster، و OpenAPI Swagger UI.'
  }
};

const SOFT_SKILLS_AR = {
  Negotiation: {
    name: 'التفاوض',
    detail: 'التوفيق بين أصحاب المصلحة والوصول لاتفاقات عملية'
  },
  'Presentation Skills': {
    name: 'مهارات العرض',
    detail: 'شرح المعماريات الهندسية والتقنية بوضوح وثقة'
  },
  'Team Collaboration': {
    name: 'العمل الجماعي',
    detail: 'تسليم المشاريع الجماعية بسلاسة ضمن Agile sprints'
  },
  'Problem Solving': {
    name: 'حل المشكلات',
    detail: 'تفكيك التحديات الهندسية المعقدة وحلها بشكل منظم'
  },
  Communication: {
    name: 'التواصل',
    detail: 'تواصل واضح بالعربية والإنجليزية (Upper-Intermediate)'
  },
  'Leadership & Discipline': {
    name: 'القيادة والانضباط',
    detail: 'مسؤولية مثبتة من التفوق الأكاديمي والخبرة العسكرية'
  },
  'Time Management': {
    name: 'إدارة الوقت',
    detail: 'الموازنة بين المواعيد النهائية والدبلومات المكثفة والمشاريع'
  },
  Adaptability: {
    name: 'المرونة والتكيف',
    detail: 'سرعة تعلم التقنيات والأدوات وسير عمل AI الجديدة'
  }
};

const TECH_CATEGORIES_AR = {
  Language: 'لغة برمجة',
  'CS Foundations': 'أساسيات علوم الحاسب',
  'Backend / Web API': 'Backend / Web API',
  'Web Framework': 'إطار عمل ويب',
  ORM: 'ORM',
  'Data Querying': 'استعلام بيانات',
  Architecture: 'معمارية برمجية',
  Engineering: 'هندسة برمجيات',
  'Real-Time & Jobs': 'تواصل لحظي ومهام خلفية',
  'Frontend SPA': 'Frontend SPA',
  'Frontend UI': 'واجهات Frontend',
  'Relational DB': 'قاعدة بيانات علائقية',
  'Data Modeling': 'نمذجة بيانات',
  Caching: 'تخزين مؤقت Caching',
  'AI & LLM Agents': 'AI & LLM Agents',
  'GenAI Systems': 'أنظمة GenAI',
  'BI-Infused CRM': 'BI-Infused CRM',
  DevOps: 'DevOps',
  'Testing & Quality': 'اختبارات وجودة',
  'CS Core': 'أساسيات CS',
  Workflow: 'سير العمل'
};

const ACHIEVEMENTS_AR = [
  {
    title: 'المركز الأول (#1) — ITI',
    detail: 'حصلت على الترتيب الأول على دفعة الدبلومة الاحترافية الاستثنائية (11 شهر) في Information Technology Institute (ITI).',
    badge: 'المركز #1'
  },
  {
    title: 'تكريم من الوزير رأفت هندي والدكتورة هبة صالح',
    detail: 'تكريم رسمي من وزير الاتصالات وتكنولوجيا المعلومات (م. رأفت هندي) ورئيسة ITI (د. هبة صالح) بمناسبة تحقيق المركز الأول.',
    badge: 'تكريم وطني'
  },
  {
    title: 'من أوائل الدفعة — BHI (مشروع تخرج +A)',
    detail: 'التخرج ضمن أوائل طلاب هندسة الحاسب في BHI (جيد جداً · GPA 3.27 / 4.0) مع مشروع تخرج Shoryan بتقدير +A.',
    badge: 'متفوق · +A'
  },
  {
    title: '17 شهادة موثقة من 10 جهات',
    detail: 'إتمام 17 شهادة في Agile والمهارات الشخصية و UX Design و System Design وتطوير Production APIs و Software Engineering عبر (ALX, Coursera, Edraak, GDSC, ITI, ITIDA, Orange, Route, RouteUp, Udacity).',
    badge: '17 شهادة'
  },
  {
    title: 'تدريب Software Engineering — Orange Digital Center',
    detail: 'تم اختياري للتدريب في Orange Digital Center مع التركيز على تصميم قواعد البيانات وتحسين الأداء و Git والعمل بنهج Agile.',
    badge: 'تدريب عملي'
  }
];

export function getLocalizedProfile() {
  if (!isArabic()) return PROFILE;
  return { ...PROFILE, ...PROFILE_AR };
}

export function getLocalizedStations() {
  if (!isArabic()) return STATIONS;
  return STATIONS.map((st) => {
    const ar = STATIONS_AR[st.id];
    if (!ar) return st;
    return {
      ...st,
      navLabel: ar.navLabel ?? st.navLabel,
      title: ar.title ?? st.title,
      subtitle: ar.subtitle ?? st.subtitle,
      period: ar.period ?? st.period,
      ctaLabel: ar.ctaLabel ?? st.ctaLabel,
      highlights: st.highlights.map((h, i) => ({
        ...h,
        text: ar.highlights?.[i] ?? h.text
      })),
      projects: (st.projects || []).map((p) => {
        const pAr = ar.projects?.[p.id];
        return pAr ? { ...p, ...pAr } : p;
      })
    };
  });
}

export function getLocalizedStation(stationOrId) {
  const id = typeof stationOrId === 'string' ? stationOrId : stationOrId?.id;
  return getLocalizedStations().find((s) => s.id === id) || stationOrId;
}

export function getLocalizedExtraProjects() {
  if (!isArabic()) return EXTRA_PROJECTS;
  return EXTRA_PROJECTS.map((p) => {
    const ar = EXTRA_PROJECTS_AR[p.id];
    return ar ? { ...p, ...ar } : p;
  });
}

export function getLocalizedTechStack() {
  if (!isArabic()) return TECH_STACK;
  return TECH_STACK.map((t) => ({
    ...t,
    category: TECH_CATEGORIES_AR[t.category] || t.category
  }));
}

export function getLocalizedSoftSkills() {
  if (!isArabic()) return SOFT_SKILLS;
  return SOFT_SKILLS.map((s) => {
    const ar = SOFT_SKILLS_AR[s.name];
    return ar ? { ...s, ...ar } : s;
  });
}

export function getLocalizedAchievements() {
  if (!isArabic()) return ACHIEVEMENTS_LIST;
  return ACHIEVEMENTS_AR;
}
