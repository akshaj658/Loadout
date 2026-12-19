import { assetUrl } from './assets';

export type Project = {
  id: string;
  core: string;
  name: string;
  kind: string;
  form: string;
  color: string;
  rgb: [number, number, number];
  summary: string;
  contribution?: string;
  stack: string[];
  source?: string;
  demo?: string;
  screenshot?: { src: string; alt: string; caption?: string };
  preview: string;
  layers: { name: string; title: string; body: string }[];
  hotspotLayers: [number, number, number];
};

export const projects: Project[] = [
  {
    id: 'exhacker',
    preview: assetUrl('exhacker.webp'),
    core: 'telemetry',
    name: 'exHacker',
    kind: 'Hackathon strategy',
    form: 'Strategy core',
    color: '#f1ae76',
    rgb: [1, 0.56, 0.22],
    summary: 'An AI copilot that helps hackathon teams rank ideas and turn a chosen direction into a build plan, pitch, and report.',
    stack: ['Next.js', 'TypeScript', 'FastAPI', 'LangGraph', 'Groq'],
    source: 'https://github.com/akshaj658/exHacker',
    demo: 'https://ex-hacker.vercel.app/',
    hotspotLayers: [0, 1, 2],
    layers: [
      { name: 'Interface', title: 'Choose what to build.', body: 'The Next.js interface takes a challenge statement, shows progress through the workflow, and lets the team choose or edit an idea before continuing.' },
      { name: 'Workflow', title: 'Compare possible directions.', body: 'Specialized agents analyze the challenge, identify opportunities, and score ideas. FastAPI serves the workflow and LangGraph coordinates agent execution.' },
      { name: 'Deliverables', title: 'Take the idea into the hackathon.', body: 'The selected idea becomes an MVP scope, a technical roadmap, a deck outline, several pitch scripts, and a final report.' }
    ]
  },
  {
    id: 'qravikon',
    preview: assetUrl('qravikon.webp'),
    core: 'prism',
    name: 'Qravikon',
    kind: 'Startup validation',
    form: 'Signal prism',
    color: '#b698ff',
    rgb: [0.65, 0.43, 1],
    summary: 'An AI workspace that guides founders through eight validation stages, from clarifying an idea to producing a final report.',
    contribution: 'I worked on the responsive web interface, routing, and frontend deployment.',
    stack: ['React', 'Express', 'Supabase', 'OpenAI SDK', 'Tavily'],
    source: 'https://github.com/akshaj658/qravikon',
    demo: 'https://qravikon.vercel.app/project/demo',
    hotspotLayers: [0, 1, 2],
    screenshot: {
      src: assetUrl('qravikon-demo.webp'),
      alt: 'Qravikon’s demo showing the Idea Clarification stage, workflow progress, and the project copilot.',
      caption: 'SmartStock AI demo',
    },
    layers: [
      { name: 'Brief', title: 'Start with the idea.', body: 'The founder describes an idea in a React workspace. Each project has its own validation stages and an ongoing copilot conversation.' },
      { name: 'Research', title: 'Ground the analysis.', body: 'The Express API uses a configurable AI provider and optional Tavily research to generate findings for market sizing, competitor analysis, and other stages.' },
      { name: 'Review', title: 'Keep the founder in control.', body: 'Each stage can pause for approval before the next one runs. Supabase keeps the project and its conversation together between sessions.' }
    ]
  },
  {
    id: 'synchrorag',
    preview: assetUrl('synchrorag.webp'),
    core: 'array',
    name: 'SynchroRAG',
    kind: 'Multimodal search',
    form: 'Index array',
    color: '#7dd8d6',
    rgb: [0.26, 0.87, 0.85],
    summary: 'A retrieval system for finding related moments across video, audio, images, and PDFs.',
    stack: ['Python', 'FastAPI', 'Whisper', 'Qdrant'],
    source: 'https://github.com/akshaj658/SynchroRAG',
    hotspotLayers: [2, 0, 1],
    layers: [
      { name: 'Ingest', title: 'Read across formats.', body: 'A FastAPI ingestion pipeline takes in mixed media. Whisper transcribes audio and OCR extracts text from images and documents.' },
      { name: 'Index', title: 'Give the content a timeline.', body: 'Qdrant holds the vector index. A temporal knowledge graph keeps track of relationships between pieces of content and when they occur.' },
      { name: 'Retrieve', title: 'Find the matching moment.', body: 'Hybrid retrieval brings semantic matches and temporal context together so a query can surface relevant parts of the source material.' }
    ]
  }
];
