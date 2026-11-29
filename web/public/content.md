# Prem B, AI Engineer

I build multi-agent systems, local speech AI and the products around them.

- Location: Chennai, India
- GitHub: https://github.com/11prem
- LinkedIn: https://www.linkedin.com/in/premb2004/
- Resume: /resume/Prem_B_Resume.pdf

## About

I’m an AI engineer at HCLTech in Chennai. Most days I’m inside agent pipelines: deciding what each model should see, how its work gets checked, and what happens when it’s wrong.

Outside work I build the tools I want to exist: a meeting recorder that understands Tamil without the cloud, an expense app my friends actually use. Before all this: Google Developers and two ISRO internships, and a B.Tech in computer science.

## Experience

### AI Engineer at HCLTech

2026-03 to present

Multi-agent LLM pipelines that generate, validate and review legacy core-banking code for a global financial-services client, plus LLM-assisted data-migration tooling.

### Machine Learning Engineer Intern at Google Developers

2025-04 to 2025-05

Feature-engineering pipelines across eight-plus datasets and an interactive Dash dashboard for analysis.

### Software Engineer Intern at ISRO ISTRAC

2025-01 to 2025-02

Flask telemetry dashboard on SQL pipelines; processing latency cut from 5 s to 2 s; binary-to-JSON conversion and ELK logging automated, manual data prep down 60%.

### AI & Robotics Intern at ISRO SDSC

2024-09 to 2024-10

Robotic-arm simulations in PyBullet and OpenCV with PPO and DQN agents: 92% task success, manipulation precision up 15%.

## Projects

### Multi-agent code generation

A team of LLM agents that writes, checks and reviews legacy core-banking code for a global financial-services client.

Banks still run on code written decades ago, in languages few engineers write today. In this pipeline one agent reads the functional spec, another writes the routine, a validator checks it against the platform’s rules on several dimensions, and a reviewer reads it the way a senior developer would. Failures loop back for repair. Patterns that hold up go into a shared memory, so the next run starts smarter. I also audited what the pipeline spends on tokens and rebuilt how its agents retrieve context, so each one reads a small, relevant slice instead of whole reference files.

### MeetAssist

A Windows meeting recorder that transcribes Tamil, English and Tanglish live, entirely on your own laptop.

Cloud transcription was never an option on a locked-down work laptop, and nothing local understood the way Chennai actually talks: Tamil and English in the same sentence. MeetAssist records your mic and the call’s system audio, cuts speech into utterances, and routes each one to the engine that handles it best: IndicConformer for Tamil, faster-whisper for English. Tamil and Tanglish come back as natural English, with the original always kept. An LLM is optional and only ever called when you ask for clean-up, a summary or answers about the meeting.

**Built:**

- Dual speech engines with per-utterance language routing
- IndicConformer’s mel front-end re-implemented in NumPy, encoder quantised to int8
- Silero voice-activity segmentation and echo suppression for speaker bleed
- Separate capture and recognition processes that survive device changes
- PySide6 desktop app shipped as a portable .exe, no admin rights
- API key stored encrypted with Windows DPAPI

**Stack:** Python, faster-whisper, whisper.cpp, IndicConformer, Silero VAD, ONNX Runtime, PySide6

- [Source on GitHub](https://github.com/11prem/MeetAssist)

### Resolve AI

An IT helpdesk agent that answers from your own knowledge base and only takes action when it’s safe to.

First-line IT support is mostly the same twenty questions asked a thousand ways. Resolve AI classifies the ticket, retrieves the right internal articles with semantic search, and answers with Gemini 2.5 Flash. Anything that would change a system goes through a safety gate first, and every step is written to an audit log. Roles decide who can see and do what.

**Built:**

- Retrieval-augmented answers over pgvector semantic search
- Ticket classification and guided troubleshooting
- Safety-gated tool execution with audit logging
- JWT authentication and role-based access control
- Docker deployment

**Stack:** FastAPI, React, PostgreSQL, pgvector, Gemini 2.5 Flash, Docker

- [Source on GitHub](https://github.com/11prem/Resolve-AI)

### UOMi

A shared-expense app for small groups: split four ways, settle up with a confirmation, and stop arguing about who owes what.

Friends, flatmates or a travelling group make a space and add expenses. Split equally, by exact amounts, by percentages or by shares. One rounding rule means no paisa is lost or invented. Everyone accepts or rejects their share, and a payment only changes a balance once the other person confirms it. Money is stored in whole minor units everywhere, so there are no floating-point surprises.

**Built:**

- Android app in React Native and Expo, with a demo mode that needs no server
- FastAPI backend with migrations, email one-time codes and payment reminders
- Four split modes with a single deterministic rounding rule
- Accept/reject shares and confirmed settle-ups
- Light and dark themes

**Stack:** React Native, Expo, TypeScript, TanStack Query, Zustand, Zod, FastAPI, SQLAlchemy, Alembic, PostgreSQL

- [Source on GitHub](https://github.com/11prem/UOMi)
- [Download the APK](https://github.com/11prem/UOMi/releases)

### Migration reasoning

Tools that turn messy legacy migration specs into clean target mappings: rules first, an LLM only where the rules give up.

Data-migration specs arrive as sprawling spreadsheets that no two teams write the same way. These tools read them into one canonical model, apply deterministic rules, and hand only the fields the rules can’t resolve to an LLM. Every LLM answer carries a confidence score; anything below the bar goes to a person instead of into the output. A final deterministic pass validates everything, so the reasoning step can never quietly break the result.

### AARCS

An ambulance route-clearance system that tracks the vehicle live and coordinates the traffic signals ahead of it.

Two Flutter apps, one for the ambulance driver and one for traffic control, share live GPS through Firebase, with Google Maps recalculating the route as the vehicle moves. The research behind it was published at IEEE in February 2025.

**Built:**

- Driver and traffic-control apps in Flutter
- Live tracking and route recalculation with Google Maps
- Firebase backend with role-based access

**Stack:** Flutter, Firebase, Node.js, Google Maps API

- [Source on GitHub](https://github.com/11prem/AARCS-AMBULANCE)
- [IEEE paper](https://doi.org/10.1109/PuneCon67554.2025.11379203)

### Robotic arm, reinforcement learning

A simulated robotic arm that learned pick-and-place with PPO and DQN.

Built in PyBullet with OpenCV for perception. The trained agents reached a 92% task success rate in simulation and improved manipulation precision by 15%. I documented the architecture and ran hands-on training for a team of five.

**Built:**

- PyBullet simulation with OpenCV perception
- PPO and DQN agents
- Architecture docs and team training

**Stack:** Python, PyBullet, OpenCV, NumPy, PPO, DQN

## Publication

Adaptive Real Time Path Optimization for Traffic Signal Using AARCS. IEEE, 2025-02.

A GPS-based emergency-mobility framework connecting driver apps, traffic monitoring and live location services to cut ambulance delays in city traffic.

## Education

- B.Tech, Computer Science and Engineering, Bharath Institute of Science and Technology, 2022 to 2026. CGPA 8.84 / 10

## Skills

**AI & LLMs:** Multi-agent systems, Claude Code agents & skills, Strands Agents, RAG, pgvector, Context engineering, LLM evaluation, Gemini, OpenAI-compatible APIs, Sentence Transformers

**Speech:** faster-whisper, whisper.cpp, IndicConformer, Silero VAD, ONNX Runtime, int8 quantisation

**Machine learning:** PyTorch, TensorFlow, scikit-learn, OpenCV, Reinforcement learning (PPO, DQN)

**Backend:** Python, FastAPI, Flask, SQLAlchemy, Alembic, REST APIs, JWT, RBAC

**Data:** PostgreSQL, Apache Kafka, Apache NiFi, Logstash, pandas, Polars, ETL

**Frontend & mobile:** React, TypeScript, React Native, Expo, Flutter, PySide6

**Tools:** Docker, Git, GitLab CI, Playwright, Tableau

## Languages

- Tamil (native)
- English (fluent)
- Hindi (proficient)
- Japanese (basic)
