// Upgrade exact former defaults only; preserve individually customised CMS metadata.
const values = {
  "home": {
    "old": [
      "Integrity Consultancy | Education Recruitment Across India",
      "Find teaching jobs and hire exceptional faculty across India. Build Trust. Achieve More."
    ],
    "next": [
      "Integrity Consultancy | Teaching Jobs & Faculty Recruitment",
      "Integrity Consultancy connects teachers, JEE and NEET faculty and academic leaders with schools, coaching institutes and colleges across India. Explore jobs or hire faculty."
    ]
  },
  "pages": {
    "jobs": {
      "old": [
        "Find your next teaching opportunity",
        "Explore teaching and academic leadership roles across India."
      ],
      "next": [
        "Teaching Jobs & Faculty Vacancies in India",
        "Explore published teaching jobs, subject-specific faculty vacancies and academic leadership opportunities across India. Search by subject, experience and location."
      ]
    },
    "about": {
      "old": [
        "About Integrity Consultancy",
        "Education-focused recruitment for educators and institutions across India."
      ],
      "next": [
        "About Integrity Consultancy",
        "Learn about Integrity Consultancy, an education-focused recruitment service connecting teaching professionals and institutions across India."
      ]
    },
    "services": {
      "old": [
        "Education recruitment services",
        "Specialist recruitment support for the education sector."
      ],
      "next": [
        "Education & Faculty Recruitment Services",
        "Explore faculty recruitment, academic leadership hiring, confidential academic search and placement coordination for the education sector across India."
      ]
    },
    "employer-services": {
      "old": [
        "Employer services",
        "Recruitment for schools, coaching networks, colleges and education organisations."
      ],
      "next": [
        "Recruitment Services for Schools & Institutes",
        "Find recruitment support for schools, coaching institutes, colleges and education organisations. Discuss your teaching faculty and academic hiring needs."
      ]
    },
    "career-services": {
      "old": [
        "Career services",
        "Practical guidance for teaching professionals at every career stage."
      ],
      "next": [
        "Career Services for Teachers & Faculty",
        "Explore career guidance, recruitment preparation and teaching portfolios for educators seeking their next academic opportunity."
      ]
    },
    "consultation": {
      "old": [
        "Career consultation",
        "Request a one-to-one career consultation with our recruitment team."
      ],
      "next": [
        "Career Consultation for Teachers",
        "Request a one-to-one career consultation with the education recruitment team to discuss your teaching experience, goals and next steps."
      ]
    },
    "demo-lectures": {
      "old": [
        "Show your teaching expertise.",
        "Create a faculty profile and submit a private demo lecture for recruitment review."
      ],
      "next": [
        "Teaching Demo Lecture & Faculty Portfolio",
        "Create a faculty profile and submit a private demo lecture to demonstrate your teaching expertise for authorised recruitment review."
      ]
    },
    "categories": {
      "old": [
        "Explore faculty categories",
        "Discover teaching and educational fields we support."
      ],
      "next": [
        "Teaching & Faculty Job Categories",
        "Explore JEE and NEET faculty, school education, higher education and academic leadership recruitment categories."
      ]
    },
    "subjects": {
      "old": [
        "Subject-wise opportunities",
        "Find roles that match your subject specialisation."
      ],
      "next": [
        "Subject-wise Teaching Opportunities",
        "Explore teaching opportunities by subject, including Physics, Chemistry, Mathematics, Biology, English and Computer Science."
      ]
    },
    "locations": {
      "old": [
        "Location-wise opportunities",
        "Explore teaching roles by your preferred location."
      ],
      "next": [
        "Teaching Opportunities by Location in India",
        "Explore teaching and faculty opportunities by preferred location across India, including Delhi NCR, Kota, Jaipur, Mumbai and other cities."
      ]
    },
    "hire-faculty": {
      "old": [
        "Find the educators who make a difference.",
        "Tell us about your institution and the people you need."
      ],
      "next": [
        "Hire Teachers & Academic Faculty in India",
        "Submit your institution’s hiring requirements for subject experts, school teachers, coaching faculty and academic leadership through Integrity Consultancy."
      ]
    },
    "process": {
      "old": [
        "A clear path to the right match.",
        "A people-first recruitment process."
      ],
      "next": [
        "Education Recruitment & Placement Process",
        "Learn how Integrity Consultancy supports educators and institutions through a structured recruitment process from application to joining."
      ]
    },
    "partners": {
      "old": [
        "Partner institutions",
        "Institution information is published only with approval."
      ],
      "next": [
        "Partner Institutions",
        "Explore approved institution information and recruitment collaborations with Integrity Consultancy."
      ]
    },
    "success-stories": {
      "old": [
        "Success stories",
        "Verified experiences from the Integrity Consultancy community."
      ],
      "next": [
        "Recruitment Success Stories",
        "Explore approved experiences published by the Integrity Consultancy community."
      ]
    },
    "blog": {
      "old": [
        "Ideas for a brighter academic future.",
        "Practical guidance for educators and institutions."
      ],
      "next": [
        "Teaching Careers & Recruitment Insights",
        "Explore practical career insights, teaching preparation and recruitment guidance for educators and institutions."
      ]
    },
    "whatsapp": {
      "old": [
        "Stay connected.",
        "Discover approved WhatsApp community links and recruitment updates."
      ],
      "next": [
        "Educator Community & Recruitment Updates",
        "Find approved WhatsApp community links and education recruitment updates through Integrity Consultancy."
      ]
    },
    "faq": {
      "old": [
        "Your questions, answered.",
        "Everything you need to know to get started."
      ],
      "next": [
        "Teaching Jobs & Recruitment FAQs",
        "Find answers to frequently asked questions about faculty profiles, teaching opportunities and institutional recruitment."
      ]
    },
    "contact": {
      "old": [
        "Let’s start a conversation.",
        "We’re here to help with teaching opportunities and hiring."
      ],
      "next": [
        "Contact Integrity Consultancy",
        "Contact the Integrity Consultancy recruitment team for teaching opportunities, faculty placement enquiries and institutional hiring across India."
      ]
    }
  }
};

export function upgradeSeoDefaults(config, previous = config) {
  for (const [i, key] of ['title', 'description'].entries()) {
    if (previous.seo?.[key] === values.home.old[i]) config.seo[key] = values.home.next[i];
  }
  for (const [page, pair] of Object.entries(values.pages)) {
    for (const [i, key] of ['seoTitle', 'seoDescription'].entries()) {
      if (previous.pages?.[page]?.[key] === pair.old[i]) config.pages[page][key] = pair.next[i];
    }
  }
  return config;
}
