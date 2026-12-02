import { projects } from './projects';

export const profile = {
  name: 'Akshaj',
  initial: 'A',
  role: 'Developer.',
  interest: 'Gamer.',
  school: 'Scaler School of Technology',
  location: 'Bengaluru',
  github: 'https://github.com/akshaj658',
  linkedin: 'https://linkedin.com/in/akshaj-g-a28511378',
  discord: 'n0tsync',
  email: 'mailto:akshaj658@gmail.com',
  toolkit: ['Java', 'Python', 'TypeScript'],
};

type DossierPage = {
  id: 'background' | 'philosophy' | 'journey';
  label: string;
  heading: string;
  copy?: string;
  records?: ReadonlyArray<{ title: string; description: string; date?: string; dateLabel?: string }>;
};

export const dossier: readonly DossierPage[] = [
  {
    id: 'background',
    label: 'Background',
    heading: 'Learning by building',
    copy: 'I build full-stack apps and AI tools, with interests in backend engineering, machine learning, and system design. Between builds, I play Call of Duty: Mobile.',
  },
  {
    id: 'philosophy',
    label: 'Build Philosophy',
    heading: 'Follow the data to the interface.',
    copy: 'I like the point in a build where the API, the data model, and the interface finally work together.',
    records: projects.flatMap(({ name, contribution }) => contribution ? [{ title: name, description: contribution }] : []),
  },
  {
    id: 'journey',
    label: 'Journey',
    heading: 'Project milestones',
    records: [
      {
        date: '2026-10', dateLabel: 'Oct 2026', title: 'Qravikon frontend',
        description: 'Improved the responsive interface, fixed routing, and updated the frontend build configuration.',
      },
      {
        date: '2026-12', dateLabel: 'Dec 2026', title: 'Interactive portfolio',
        description: 'Brought Qravikon, SynchroRAG, and Esports Manager together as interactive 3D project cores.',
      },
    ],
  },
];
