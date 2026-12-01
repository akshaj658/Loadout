export const projects = [
  {
    id: 'qravikon',
    core: 'prism',
    name: 'Qravikon',
    kind: 'Startup validation',
    form: 'Signal prism',
    color: '#b698ff',
    rgb: [0.65, 0.43, 1],
    summary: 'An AI workspace for taking a startup idea through market research, pricing, and an MVP brief.',
    stack: ['React', 'Express', 'Supabase', 'Gemini', 'Tavily'],
    source: 'https://github.com/akshaj658/qravikon',
    layers: [
      { name: 'Brief', title: 'Start with the idea.', body: 'The founder describes an idea in a React workspace. Each project has its own validation stages and an ongoing copilot conversation.' },
      { name: 'Research', title: 'Ground the analysis.', body: 'The Express API brings together Tavily web research and Gemini to draft a competitor scan, market sizing, and pricing assumptions.' },
      { name: 'Review', title: 'Keep the founder in control.', body: 'Each stage can pause for approval before the next one runs. Supabase keeps the project and its conversation together between sessions.' }
    ]
  },
  {
    id: 'synchrorag',
    core: 'array',
    name: 'SynchroRAG',
    kind: 'Multimodal search',
    form: 'Index array',
    color: '#7dd8d6',
    rgb: [0.26, 0.87, 0.85],
    summary: 'A retrieval system for finding related moments across video, audio, images, and PDFs.',
    stack: ['Python', 'FastAPI', 'Whisper', 'Qdrant'],
    layers: [
      { name: 'Ingest', title: 'Read across formats.', body: 'A FastAPI ingestion pipeline takes in mixed media. Whisper transcribes audio and OCR extracts text from images and documents.' },
      { name: 'Index', title: 'Give the content a timeline.', body: 'Qdrant holds the vector index. A temporal knowledge graph keeps track of relationships between pieces of content and when they occur.' },
      { name: 'Retrieve', title: 'Find the matching moment.', body: 'Hybrid retrieval brings semantic matches and temporal context together so a query can surface relevant parts of the source material.' }
    ]
  },
  {
    id: 'esports-manager',
    core: 'telemetry',
    name: 'Esports Manager',
    kind: 'Team analytics',
    form: 'Telemetry core',
    color: '#f1ae76',
    rgb: [1, 0.56, 0.22],
    summary: 'A full-stack esports dashboard that brings team data into one visual interface.',
    stack: ['React', 'Vite', 'Supabase', 'PostgreSQL', 'Recharts'],
    layers: [
      { name: 'Store', title: 'Keep the data together.', body: 'Team data lives in PostgreSQL through Supabase. A shared data store gives the dashboard a consistent source to read from.' },
      { name: 'Connect', title: 'Build the backend.', body: 'My focus on this project was the backend and its connection to the React dashboard. Vite powers the frontend and Tailwind handles the interface styling.' },
      { name: 'Visualize', title: 'Make the numbers readable.', body: 'The React interface uses Recharts to present the team data visually. It brings my interest in esports into the software I build.' }
    ]
  }
];
