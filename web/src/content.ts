import type { Content } from './content.types'

// Public copy. Client work is generic by design (NDA): industry only, never client names.
export const content: Content = {
  person: {
    name: 'Prem B',
    title: 'AI Engineer',
    positioning:
      'I build multi-agent systems, local speech AI and the products around them.',
    location: 'Chennai, India',
    email: 'prem112004@gmail.com',
    links: {
      github: 'https://github.com/11prem',
      linkedin: 'https://www.linkedin.com/in/premb2004/',
    },
    resume: '/resume/Prem_B_Resume.pdf',
    bio: [
      'I’m an AI engineer at HCLTech in Chennai. Most days I’m inside agent pipelines: deciding what each model should see, how its work gets checked, and what happens when it’s wrong.',
      'Outside work I build the tools I want to exist: a meeting recorder that understands Tamil without the cloud, an expense app my friends actually use. Before all this: Google Developers and two ISRO internships, and a B.Tech in computer science.',
    ],
  },

  roles: [
    {
      org: 'HCLTech',
      title: 'AI Engineer',
      start: '2026-03',
      end: 'present',
      summary:
        'Multi-agent LLM pipelines that generate, validate and review legacy core-banking code for a global financial-services client, plus LLM-assisted data-migration tooling.',
    },
    {
      org: 'Google Developers',
      title: 'Machine Learning Engineer Intern',
      start: '2025-04',
      end: '2025-05',
      summary:
        'Feature-engineering pipelines across eight-plus datasets and an interactive Dash dashboard for analysis.',
    },
    {
      org: 'ISRO ISTRAC',
      title: 'Software Engineer Intern',
      start: '2025-01',
      end: '2025-02',
      summary:
        'Flask telemetry dashboard on SQL pipelines; processing latency cut from 5 s to 2 s; binary-to-JSON conversion and ELK logging automated, manual data prep down 60%.',
    },
    {
      org: 'ISRO SDSC',
      title: 'AI & Robotics Intern',
      start: '2024-09',
      end: '2024-10',
      summary:
        'Robotic-arm simulations in PyBullet and OpenCV with PPO and DQN agents: 92% task success, manipulation precision up 15%.',
    },
  ],

  projects: [
    {
      id: 'agents',
      title: 'Multi-agent code generation',
      kicker: 'Client work · 2026',
      summary:
        'A team of LLM agents that writes, checks and reviews legacy core-banking code for a global financial-services client.',
      story:
        'Banks still run on code written decades ago, in languages few engineers write today. In this pipeline one agent reads the functional spec, another writes the routine, a validator checks it against the platform’s rules on several dimensions, and a reviewer reads it the way a senior developer would. Failures loop back for repair. Patterns that hold up go into a shared memory, so the next run starts smarter. I also audited what the pipeline spends on tokens and rebuilt how its agents retrieve context, so each one reads a small, relevant slice instead of whole reference files.',
      built: [
        'Generator, validator, reviewer and change-processor agents, each with its own skills',
        'Multi-dimension validation with automatic repair loops',
        'A shared memory of confirmed and rejected code patterns',
        'A token and cost audit backed by run telemetry',
        'Retrieval-scoped context: sharded examples and a pattern index instead of whole-file reads',
      ],
      stack: ['Claude Code agents & skills', 'Python', 'LLM evaluation', 'Context engineering'],
      nda: true,
    },
    {
      id: 'meetassist',
      title: 'MeetAssist',
      kicker: 'Open source · 2026',
      summary:
        'A Windows meeting recorder that transcribes Tamil, English and Tanglish live, entirely on your own laptop.',
      story:
        'Cloud transcription was never an option on a locked-down work laptop, and nothing local understood the way Chennai actually talks: Tamil and English in the same sentence. MeetAssist records your mic and the call’s system audio, cuts speech into utterances, and routes each one to the engine that handles it best: IndicConformer for Tamil, faster-whisper for English. Tamil and Tanglish come back as natural English, with the original always kept. An LLM is optional and only ever called when you ask for clean-up, a summary or answers about the meeting.',
      built: [
        'Dual speech engines with per-utterance language routing',
        'IndicConformer’s mel front-end re-implemented in NumPy, encoder quantised to int8',
        'Silero voice-activity segmentation and echo suppression for speaker bleed',
        'Separate capture and recognition processes that survive device changes',
        'PySide6 desktop app shipped as a portable .exe, no admin rights',
        'API key stored encrypted with Windows DPAPI',
      ],
      stack: ['Python', 'faster-whisper', 'whisper.cpp', 'IndicConformer', 'Silero VAD', 'ONNX Runtime', 'PySide6'],
      links: [{ label: 'Source on GitHub', href: 'https://github.com/11prem/MeetAssist' }],
      images: [
        { src: '/img/meetassist-transcript.webp', alt: 'MeetAssist transcript view of a sample meeting, lines labelled You and Remote with timestamps' },
        { src: '/img/meetassist-summary.webp', alt: 'MeetAssist summary view of the same sample meeting, with key decisions, action items and open questions' },
      ],
    },
    {
      id: 'resolve',
      title: 'Resolve AI',
      kicker: 'Open source · 2026',
      summary:
        'An IT helpdesk agent that answers from your own knowledge base and only takes action when it’s safe to.',
      story:
        'First-line IT support is mostly the same twenty questions asked a thousand ways. Resolve AI classifies the ticket, retrieves the right internal articles with semantic search, and answers with Gemini 2.5 Flash. Anything that would change a system goes through a safety gate first, and every step is written to an audit log. Roles decide who can see and do what.',
      built: [
        'Retrieval-augmented answers over pgvector semantic search',
        'Ticket classification and guided troubleshooting',
        'Safety-gated tool execution with audit logging',
        'JWT authentication and role-based access control',
        'Docker deployment',
      ],
      stack: ['FastAPI', 'React', 'PostgreSQL', 'pgvector', 'Gemini 2.5 Flash', 'Docker'],
      links: [{ label: 'Source on GitHub', href: 'https://github.com/11prem/Resolve-AI' }],
      images: [{ src: '/img/resolve-ai.webp', alt: 'Resolve AI sign-in screen with Employee, Support and Admin demo roles' }],
    },
    {
      id: 'uomi',
      title: 'UOMi',
      kicker: 'Open source · 2026',
      summary:
        'A shared-expense app for small groups: split four ways, settle up with a confirmation, and stop arguing about who owes what.',
      story:
        'Friends, flatmates or a travelling group make a space and add expenses. Split equally, by exact amounts, by percentages or by shares. One rounding rule means no paisa is lost or invented. Everyone accepts or rejects their share, and a payment only changes a balance once the other person confirms it. Money is stored in whole minor units everywhere, so there are no floating-point surprises.',
      built: [
        'Android app in React Native and Expo, with a demo mode that needs no server',
        'FastAPI backend with migrations, email one-time codes and payment reminders',
        'Four split modes with a single deterministic rounding rule',
        'Accept/reject shares and confirmed settle-ups',
        'Light and dark themes',
      ],
      stack: ['React Native', 'Expo', 'TypeScript', 'TanStack Query', 'Zustand', 'Zod', 'FastAPI', 'SQLAlchemy', 'Alembic', 'PostgreSQL'],
      links: [
        { label: 'Source on GitHub', href: 'https://github.com/11prem/UOMi' },
        { label: 'Download the APK', href: 'https://github.com/11prem/UOMi/releases' },
      ],
      video: {
        webm: '/video/uomi.webm',
        mp4: '/video/uomi.mp4',
        poster: '/video/uomi.jpg',
        label: 'UOMi demo: sign in, add an expense, settle up',
      },
    },
    {
      id: 'migration',
      title: 'Migration reasoning',
      kicker: 'Client work · 2026',
      summary:
        'Tools that turn messy legacy migration specs into clean target mappings: rules first, an LLM only where the rules give up.',
      story:
        'Data-migration specs arrive as sprawling spreadsheets that no two teams write the same way. These tools read them into one canonical model, apply deterministic rules, and hand only the fields the rules can’t resolve to an LLM. Every LLM answer carries a confidence score; anything below the bar goes to a person instead of into the output. A final deterministic pass validates everything, so the reasoning step can never quietly break the result.',
      built: [
        'Deterministic → LLM reasoning → deterministic pipeline with a confidence gate',
        'A canonical model library packaged as a Python wheel and published from CI',
        'A profiling and test-case generation app with an agent-based reasoner',
        'Programmatically generated reconciliation dashboards',
      ],
      stack: ['Python', 'FastAPI', 'React', 'Strands Agents', 'pandas', 'openpyxl', 'Tableau'],
      nda: true,
    },
    {
      id: 'aarcs',
      title: 'AARCS',
      kicker: 'IEEE · 2025',
      summary:
        'An ambulance route-clearance system that tracks the vehicle live and coordinates the traffic signals ahead of it.',
      story:
        'Two Flutter apps, one for the ambulance driver and one for traffic control, share live GPS through Firebase, with Google Maps recalculating the route as the vehicle moves. The research behind it was published at IEEE in February 2025.',
      built: [
        'Driver and traffic-control apps in Flutter',
        'Live tracking and route recalculation with Google Maps',
        'Firebase backend with role-based access',
      ],
      stack: ['Flutter', 'Firebase', 'Node.js', 'Google Maps API'],
      links: [
        { label: 'Source on GitHub', href: 'https://github.com/11prem/AARCS-AMBULANCE' },
        { label: 'IEEE paper', href: 'https://doi.org/10.1109/PuneCon67554.2025.11379203' },
      ],
    },
    {
      id: 'robotarm',
      title: 'Robotic arm, reinforcement learning',
      kicker: 'ISRO SDSC · 2024',
      summary: 'A simulated robotic arm that learned pick-and-place with PPO and DQN.',
      story:
        'Built in PyBullet with OpenCV for perception. The trained agents reached a 92% task success rate in simulation and improved manipulation precision by 15%. I documented the architecture and ran hands-on training for a team of five.',
      built: ['PyBullet simulation with OpenCV perception', 'PPO and DQN agents', 'Architecture docs and team training'],
      stack: ['Python', 'PyBullet', 'OpenCV', 'NumPy', 'PPO', 'DQN'],
    },
  ],

  publication: {
    title: 'Adaptive Real Time Path Optimization for Traffic Signal Using AARCS',
    venue: 'IEEE',
    date: '2025-02',
    summary:
      'A GPS-based emergency-mobility framework connecting driver apps, traffic monitoring and live location services to cut ambulance delays in city traffic.',
  },

  education: [
    {
      degree: 'B.Tech, Computer Science and Engineering',
      school: 'Bharath Institute of Science and Technology',
      start: '2022',
      end: '2026',
      score: 'CGPA 8.84 / 10',
    },
  ],

  skills: {
    'AI & LLMs': ['Multi-agent systems', 'Claude Code agents & skills', 'Strands Agents', 'RAG', 'pgvector', 'Context engineering', 'LLM evaluation', 'Gemini', 'OpenAI-compatible APIs', 'Sentence Transformers'],
    Speech: ['faster-whisper', 'whisper.cpp', 'IndicConformer', 'Silero VAD', 'ONNX Runtime', 'int8 quantisation'],
    'Machine learning': ['PyTorch', 'TensorFlow', 'scikit-learn', 'OpenCV', 'Reinforcement learning (PPO, DQN)'],
    Backend: ['Python', 'FastAPI', 'Flask', 'SQLAlchemy', 'Alembic', 'REST APIs', 'JWT', 'RBAC'],
    Data: ['PostgreSQL', 'Apache Kafka', 'Apache NiFi', 'Logstash', 'pandas', 'Polars', 'ETL'],
    'Frontend & mobile': ['React', 'TypeScript', 'React Native', 'Expo', 'Flutter', 'PySide6'],
    Tools: ['Docker', 'Git', 'GitLab CI', 'Playwright', 'Tableau'],
  },

  languages: ['Tamil (native)', 'English (fluent)', 'Hindi (proficient)', 'Japanese (basic)'],

  reel: {
    webm: '/video/reel-16x9.webm',
    mp4: '/video/reel-16x9.mp4',
    poster: '/video/reel-poster.jpg',
    label: 'Showreel',
    duration: '0:38',
    portrait: { webm: '/video/reel-9x16.webm', mp4: '/video/reel-9x16.mp4', poster: '/video/reel-9x16-poster.jpg' },
  },

  chapters: {
    search: {
      kicker: 'In-browser semantic search',
      title: 'Search by meaning',
      lede: 'Each point in this cluster is a passage about something I’ve built. Ask in your own words. A small embedding model runs in your browser and lights up the closest ones.',
    },
    earlier: { title: 'Earlier work' },
    about: { title: 'About' },
    contact: { title: 'Contact' },
  },

  // The microphone demo in the MeetAssist chapter.
  mic: {
    cta: 'Try it: nothing leaves your browser',
    stop: 'Stop',
    asking: 'Waiting for microphone permission',
    listening: 'listening',
    blocked: 'Mic blocked, showing a demo signal',
    unavailable: 'No microphone available, showing a demo signal',
    sep: ' · ',
    speech: 'speech',
    silence: 'silence',
    segment: 'segment',
    segments: 'segments',
    seconds: 's',
    caption: 'Simple in-browser voice detection. MeetAssist itself uses Silero VAD with whisper.cpp / IndicConformer.',
  },

  // Search corpus: 2–4 sentences each, real facts only.
  passages: [
    { id: 'agents-1', target: 'agents', text: 'I build multi-agent LLM pipelines that generate code in a legacy core-banking language. One agent writes, another validates and a third reviews. The client is a global financial-services firm.' },
    { id: 'agents-2', target: 'agents', text: 'The validator checks every generated routine on several dimensions before a human sees it. When a check fails, the routine goes back to the generator for repair. The loop stops only when validation passes.' },
    { id: 'agents-3', target: 'agents', text: 'Agents share a memory of code patterns that worked and patterns that were rejected. Confirmed patterns are promoted after each run. The next generation starts with what the last one learned.' },
    { id: 'agents-4', target: 'agents', text: 'I audited the token cost of the code-generation pipeline using run telemetry. The biggest cost was agents reading whole reference files. I replaced those reads with small retrieved slices.' },
    { id: 'agents-5', target: 'agents', text: 'Context engineering is most of the job in agent systems. Each agent should see only what it needs for its step. Sharded examples and a pattern index made that possible here.' },
    { id: 'agents-6', target: 'agents', text: 'A reviewer agent reads generated code the way a senior developer would. It flags critical and major findings separately. Developers sign off on anything it can’t settle.' },
    { id: 'agents-7', target: 'agents', text: 'I wrote validation scripts that act as defence in depth around the agents. Naming rules and structural checks run as code, not as prompts. The agents can’t talk their way past them.' },
    { id: 'agents-8', target: 'agents', text: 'Running the same task across different knowledge states showed which memory changes actually improved output. Comparing runs side by side made regressions visible. Evaluation is part of the pipeline, not an afterthought.' },
    { id: 'agents-9', target: 'agents', text: 'The pipeline is built from Claude Code agents and skills. Each agent has a narrow role and its own instructions. Orchestration decides who runs when and what they see.' },
    { id: 'meet-1', target: 'meetassist', text: 'MeetAssist is a Windows meeting recorder that transcribes speech live and entirely offline. Audio never leaves the laptop. It is open source.' },
    { id: 'meet-2', target: 'meetassist', text: 'MeetAssist understands Tamil, English and Tanglish in the same sentence. Each utterance is routed to the engine that handles it best. Tamil goes to IndicConformer and English to faster-whisper.' },
    { id: 'meet-3', target: 'meetassist', text: 'Tamil and Tanglish speech is translated into natural English in the transcript. The original Tamil is always kept. A dropdown switches between English, Tanglish spelling and Tamil script.' },
    { id: 'meet-4', target: 'meetassist', text: 'MeetAssist records the microphone and the call’s system audio as separate tracks. Your voice is labelled You and everyone else Remote. It works with Teams, Zoom, Webex and Meet.' },
    { id: 'meet-5', target: 'meetassist', text: 'Voice activity detection with Silero cuts the audio into utterances before recognition. Utterances are packed into batches for efficient inference. Echo suppression removes the laptop’s own speaker bleed from the mic.' },
    { id: 'meet-6', target: 'meetassist', text: 'I re-implemented IndicConformer’s audio front-end in NumPy when the original model file couldn’t be downloaded. I then quantised the encoder to int8. It runs faster and uses far less memory with no measurable quality loss.' },
    { id: 'meet-7', target: 'meetassist', text: 'Capture and recognition run as separate processes that talk through files on disk. The recorder respawns on device changes without losing the timeline. A crash in one part never kills the recording.' },
    { id: 'meet-8', target: 'meetassist', text: 'The MeetAssist desktop app is built with PySide6 and ships as a portable executable. It needs no installer and no admin rights. Light and dark themes follow Windows.' },
    { id: 'meet-9', target: 'meetassist', text: 'An LLM is optional in MeetAssist and only called when you ask. It can clean up a transcript, write a summary with action items, or answer questions about the meeting. Any OpenAI-compatible endpoint works, including a local one.' },
    { id: 'meet-10', target: 'meetassist', text: 'The LLM API key in MeetAssist is encrypted with Windows DPAPI. It is never stored in plain text. Transcription itself makes zero network calls.' },
    { id: 'resolve-1', target: 'resolve', text: 'Resolve AI is an IT helpdesk agent built on retrieval-augmented generation. It answers from an organisation’s own knowledge base. Gemini 2.5 Flash writes the answers.' },
    { id: 'resolve-2', target: 'resolve', text: 'Resolve AI uses pgvector for semantic search over support articles. Questions are matched by meaning, not keywords. The best passages are given to the model as context.' },
    { id: 'resolve-3', target: 'resolve', text: 'Resolve AI classifies incoming tickets and guides troubleshooting step by step. Common issues are resolved without a human. Harder ones are routed on with context attached.' },
    { id: 'resolve-4', target: 'resolve', text: 'Any action that changes a system passes through a safety gate in Resolve AI. Every step is written to an audit log. Nothing happens silently.' },
    { id: 'resolve-5', target: 'resolve', text: 'Resolve AI uses JWT authentication and role-based access control. Roles decide who can see which data and trigger which tools. It deploys with Docker.' },
    { id: 'resolve-6', target: 'resolve', text: 'The Resolve AI backend is FastAPI with PostgreSQL, and the frontend is React. The whole stack runs in containers. It was designed to be pilot-ready, not a demo.' },
    { id: 'uomi-1', target: 'uomi', text: 'UOMi is a shared-expense app for friends, flatmates and travelling groups. People create a space and add expenses together. Everyone sees one clear balance per person.' },
    { id: 'uomi-2', target: 'uomi', text: 'UOMi splits an expense four ways: equally, by exact amounts, by percentages or by shares. A single rounding rule means no paisa is lost or invented. Money is stored in whole minor units, never floats.' },
    { id: 'uomi-3', target: 'uomi', text: 'In UOMi each person accepts or rejects their share of an expense. A rejected share marks the expense as disputed. Disputed expenses stay out of balances until sorted.' },
    { id: 'uomi-4', target: 'uomi', text: 'Settling up in UOMi needs a confirmation from both sides. One person records a payment and the other confirms it. Only confirmed payments change a balance.' },
    { id: 'uomi-5', target: 'uomi', text: 'The UOMi mobile app is React Native with Expo and TypeScript. TanStack Query, Zustand and Zod handle data, state and validation. It ships as an Android APK.' },
    { id: 'uomi-6', target: 'uomi', text: 'The UOMi backend is FastAPI with SQLAlchemy and Alembic migrations. It supports SQLite and PostgreSQL. Email one-time codes verify accounts and reset passwords.' },
    { id: 'uomi-7', target: 'uomi', text: 'UOMi has a demo mode that works with no server at all. Every screen runs on built-in sample data. An Act as switch lets you play any person in the group.' },
    { id: 'uomi-8', target: 'uomi', text: 'UOMi sends payment reminders automatically and shows notification cards for new shares and payments to confirm. Balances never rely on colour alone. Light and dark themes are built in.' },
    { id: 'mig-1', target: 'migration', text: 'I build tools that map legacy data-migration specs to target data models. Specs arrive as large spreadsheets written in many styles. The tools read them into one canonical model first.' },
    { id: 'mig-2', target: 'migration', text: 'The migration tools apply deterministic rules before any LLM is involved. Only fields the rules cannot resolve go to a reasoning step. A final deterministic pass validates the result.' },
    { id: 'mig-3', target: 'migration', text: 'Every LLM answer in the migration pipeline carries a confidence score. Low-confidence answers are routed to a person instead of the output. The reasoning step can never quietly break a mapping.' },
    { id: 'mig-4', target: 'migration', text: 'I packaged the canonical data model as an installable Python library. A CI pipeline builds and publishes it. Other tools consume the same model instead of re-parsing spreadsheets.' },
    { id: 'mig-5', target: 'migration', text: 'A web app built with FastAPI and React profiles migration data and generates test cases. An agent built with Strands Agents reasons over fields the rules leave open. Teams download the results as workbooks.' },
    { id: 'mig-6', target: 'migration', text: 'I generated reconciliation dashboards programmatically from real extract data. Every figure is computed from source, not typed in. Business users drill down from overall readiness to row-level mismatches.' },
    { id: 'mig-7', target: 'migration', text: 'Large spreadsheets declared thousands of empty columns and made parsing slow. Scanning only the columns actually used turned minute-long loads into about a second. Fuzzy sheet and header matching tolerates differently worded files.' },
    { id: 'aarcs-1', target: 'aarcs', text: 'AARCS is an automated ambulance route-clearance system. It tracks the ambulance live and coordinates traffic signals ahead of it. It is built with Flutter, Firebase, Node.js and Google Maps.' },
    { id: 'aarcs-2', target: 'aarcs', text: 'AARCS has two Flutter apps, one for the driver and one for traffic control. They share live GPS through Firebase. Google Maps recalculates the route as the vehicle moves.' },
    { id: 'aarcs-3', target: 'aarcs', text: 'The research behind AARCS was published at IEEE in February 2025. The paper is titled Adaptive Real Time Path Optimization for Traffic Signal Using AARCS. It proposes a GPS-based emergency-mobility framework.' },
    { id: 'robot-1', target: 'robotarm', text: 'At ISRO SDSC I trained a simulated robotic arm to pick and place objects. The agents used PPO and DQN reinforcement learning. The arm reached a 92% task success rate in simulation.' },
    { id: 'robot-2', target: 'robotarm', text: 'The robotic arm simulation was built in PyBullet with OpenCV for perception. Training improved manipulation precision by 15%. I documented the architecture and trained a team of five.' },
    { id: 'earlier-1', target: 'earlier', text: 'At ISRO ISTRAC I built a Flask telemetry dashboard on SQL pipelines. Processing latency dropped from five seconds to two. Binary-to-JSON conversion and ELK logging were automated.' },
    { id: 'earlier-2', target: 'earlier', text: 'Automating telemetry data preparation at ISRO ISTRAC cut manual work by 60%. Binary telemetry was converted to JSON automatically. Centralised ELK logging made debugging faster.' },
    { id: 'earlier-3', target: 'earlier', text: 'As a machine learning intern with Google Developers I built feature-engineering pipelines across more than eight datasets. I also built an interactive Dash dashboard. It turned the data into insights others could explore.' },
    { id: 'earlier-4', target: 'earlier', text: 'Before AI engineering I worked on real-time data systems. I have built ETL with Apache Kafka, NiFi, Logstash and PostgreSQL. Data validation with pandas and Polars is still part of most projects.' },
    { id: 'about-1', target: 'about', text: 'I’m Prem B, an AI engineer at HCLTech in Chennai, India. I build multi-agent systems, local speech AI and full-stack AI products. I’ve worked there since March 2026.' },
    { id: 'about-2', target: 'about', text: 'I graduated with a B.Tech in Computer Science and Engineering from Bharath Institute of Science and Technology in 2026. My CGPA was 8.84 out of 10. I studied there from 2022 to 2026.' },
    { id: 'about-3', target: 'about', text: 'I speak Tamil natively and English fluently. I’m proficient in Hindi and learning Japanese. Multilingual speech is personal, which is partly why MeetAssist exists.' },
    { id: 'about-4', target: 'about', text: 'My AI toolkit includes Claude Code agents and skills, Strands Agents, RAG with pgvector, Gemini and OpenAI-compatible APIs. I care most about context engineering and evaluation. Agents are only as good as what they see and how they are checked.' },
    { id: 'about-5', target: 'about', text: 'For speech I work with faster-whisper, whisper.cpp, IndicConformer, Silero VAD and ONNX Runtime. I’ve quantised models to int8 for laptop-class hardware. Local-first is a design choice, not a constraint.' },
    { id: 'about-6', target: 'about', text: 'I write Python for backends and AI, and TypeScript for web and mobile. On the server I use FastAPI, SQLAlchemy and PostgreSQL. On the client I use React, React Native, Expo and Flutter.' },
    { id: 'about-7', target: 'about', text: 'I’ve done machine learning with PyTorch, TensorFlow, scikit-learn and OpenCV. I’ve trained reinforcement-learning agents with PPO and DQN. I prefer shipping systems over notebooks.' },
    { id: 'about-8', target: 'about', text: 'I built this website myself. The particle field, the in-browser search and the voice demo are all my code. The search you are using runs a real embedding model in your browser.' },
    { id: 'about-9', target: 'about', text: 'You can reach me at prem112004@gmail.com. My code is on GitHub as 11prem, and I’m on LinkedIn as premb2004.' },
    { id: 'about-10', target: 'about', text: 'I ship with Docker, Git and GitLab CI. I test with pytest, Jest and Playwright. I document what I build so others can run it.' },
    { id: 'theme-1', target: 'meetassist', text: 'Offline, privacy-first AI is a recurring theme in my work. MeetAssist runs speech recognition entirely on the laptop. Nothing is uploaded unless the user asks.' },
    { id: 'theme-2', target: 'resolve', text: 'I design AI agents to be safe by default. Tools that change systems sit behind explicit gates. Every action leaves an audit trail.' },
    { id: 'theme-3', target: 'agents', text: 'I treat LLM cost as an engineering problem. I measure token use per run and find where context is wasted. Then I change the architecture, not just the prompt.' },
    { id: 'theme-4', target: 'migration', text: 'I combine deterministic code with LLM reasoning instead of replacing one with the other. Rules handle what rules can. The model handles the rest, with confidence gates and validation around it.' },
    { id: 'theme-5', target: 'uomi', text: 'I build complete products, not just models. UOMi has a mobile app, a backend, a design system and tests. It ships as a real Android release.' },
    { id: 'theme-6', target: 'meetassist', text: 'I’ve shipped Indian-language speech technology. MeetAssist handles code-mixed Tamil and English, which most tools get wrong. It uses AI4Bharat’s IndicConformer model.' },
  ],
}
