export type Category = {
  slug: string;
  name: string;
  heading: string;
  metaTitle: string;
  metaDescription: string;
  keywords: RegExp;
  intro: string;
};

export const CATEGORIES: Category[] = [
  {
    slug: 'python',
    name: 'Python',
    heading: 'Free Python Courses',
    metaTitle: 'Free Python Courses — Udemy 100% Off Coupons (Updated Daily)',
    metaDescription:
      'Free Python courses on Udemy — beginner to advanced. Browse 100% off Python courses with certificates, updated every day by SkillLoot.',
    keywords: /\bpython\b/i,
    intro:
      'Learn Python for free — from first steps to automation, data work and real projects. Every course below was listed at ₹0 on Udemy when we checked; confirm the price is still zero before enrolling.',
  },
  {
    slug: 'web-development',
    name: 'Web Development',
    heading: 'Free Web Development Courses',
    metaTitle: 'Free Web Development Courses — HTML, CSS, JavaScript, React',
    metaDescription:
      'Free web development courses on Udemy: HTML, CSS, JavaScript, React, Node.js and more — 100% off coupons updated daily on SkillLoot.',
    keywords:
      /\b(html|css|javascript|typescript|react|next\.?js|node\.?js|web development|full.?stack|frontend|front-end|backend|back-end|php|laravel|wordpress|angular|vue|bootstrap|tailwind|web design)\b/i,
    intro:
      'Build websites and web apps for free. These Udemy web development courses are listed at zero cost right now — HTML, CSS, JavaScript, React, Node.js and more.',
  },
  {
    slug: 'ai-and-data',
    name: 'AI & Data Science',
    heading: 'Free AI & Data Science Courses',
    metaTitle: 'Free AI & Data Science Courses — ChatGPT, Machine Learning, SQL',
    metaDescription:
      'Free Udemy courses in AI, ChatGPT, machine learning, data science, SQL, Power BI and analytics. Updated daily by SkillLoot.',
    keywords:
      /\b(ai|a\.i\.|artificial intelligence|chatgpt|gemini|machine learning|deep learning|data science|data analysis|data analytics|data visualization|power bi|tableau|sql|pandas|numpy|llm|prompt engineering|generative)\b/i,
    intro:
      'Free courses in artificial intelligence, machine learning, data analysis and databases — including ChatGPT, SQL, Power BI and Python for data science.',
  },
  {
    slug: 'excel-and-office',
    name: 'Excel & Office',
    heading: 'Free Excel & Office Courses',
    metaTitle: 'Free Excel, Google Sheets & Office Courses — Udemy 100% Off',
    metaDescription:
      'Free Microsoft Excel, Google Sheets, Word, PowerPoint and productivity courses on Udemy. 100% off deals updated daily on SkillLoot.',
    keywords:
      /\b(excel|spreadsheets?|google sheets|microsoft office|ms office|word|powerpoint|power point|vba|macros?|typing|pivot|formulas?)\b/i,
    intro:
      'Master Excel, Google Sheets and Office tools for free — formulas, pivot tables, dashboards, macros and more.',
  },
  {
    slug: 'design',
    name: 'Design',
    heading: 'Free Design Courses',
    metaTitle: 'Free Design Courses — Canva, Photoshop, Figma, Video Editing',
    metaDescription:
      'Free Udemy design courses: Canva, Photoshop, Figma, graphic design, UI/UX, video editing and animation. Updated daily on SkillLoot.',
    keywords:
      /\b(design|canva|photoshop|figma|graphic|illustrator|ui\/ux|ux|ui|video editing|premiere pro|after effects|blender|animation|motion graphics|photography|drawing|sketching|autocad|3d)\b/i,
    intro:
      'Free courses in graphic design, UI/UX, video editing, animation and tools like Canva, Photoshop and Figma.',
  },
  {
    slug: 'digital-marketing',
    name: 'Digital Marketing',
    heading: 'Free Digital Marketing Courses',
    metaTitle: 'Free Digital Marketing Courses — SEO, Social Media, Ads',
    metaDescription:
      'Free Udemy digital marketing courses: SEO, social media marketing, Google Ads, Facebook Ads, copywriting and content marketing. Daily on SkillLoot.',
    keywords:
      /\b(marketing|seo|social media|instagram|facebook ads|google ads|content marketing|affiliate|email marketing|copywriting|dropshipping|e-?commerce|branding|freelanc)/i,
    intro:
      'Learn digital marketing for free — SEO, social media growth, Google & Facebook ads, copywriting, freelancing and e-commerce.',
  },
  {
    slug: 'business-finance',
    name: 'Business & Finance',
    heading: 'Free Business & Finance Courses',
    metaTitle: 'Free Business, Finance & Stock Market Courses — Udemy 100% Off',
    metaDescription:
      'Free Udemy business and finance courses: accounting, investing, stock market, trading, management and entrepreneurship. Updated daily by SkillLoot.',
    keywords:
      /\b(business|finance|financial|accounting|stock market|stocks?|investing|investment|trading|crypto|entrepreneur|management|leadership|sales|startup|economics)\b/i,
    intro:
      'Free courses in business, finance, investing, accounting and entrepreneurship — build skills that pay.',
  },
  {
    slug: 'programming',
    name: 'Programming',
    heading: 'Free Programming Courses',
    metaTitle: 'Free Programming Courses — Java, C++, C#, DSA & More',
    metaDescription:
      'Free programming courses on Udemy: Java, C++, C#, DSA, Git, Linux, DevOps, cybersecurity and cloud. 100% off deals updated daily on SkillLoot.',
    keywords:
      /\b(java|c\+\+|c#|programming|coding|software|developer|development|kotlin|swift|rust|golang|git|github|linux|devops|cyber ?security|ethical hacking|hacking|cloud|aws|azure|docker|kubernetes|dsa|data structures|algorithms)\b/i,
    intro:
      'Free programming and computer-science courses — Java, C++, C#, data structures, Git, Linux, DevOps, cloud and cybersecurity.',
  },
  {
    slug: 'language-learning',
    name: 'Languages',
    heading: 'Free Language Learning Courses',
    metaTitle: 'Free Language Courses — English, German, Spanish, French & More',
    metaDescription:
      'Free Udemy language courses: spoken English, grammar, German, Spanish, French, Japanese and more. Updated daily on SkillLoot.',
    keywords:
      /\b(english|german|spanish|french|japanese|korean|chinese|hindi|spoken english|grammar|language|vocabulary|ielts|toefl|communication skills)\b/i,
    intro:
      'Free language courses — improve your English, learn German, Spanish, French, Japanese and more.',
  },
];

export function categoryBySlug(slug: string): Category | undefined {
  return CATEGORIES.find(category => category.slug === slug);
}
