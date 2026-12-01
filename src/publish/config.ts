// Where content is published. The deploy workflow sets VITE_GITHUB_REPO to the repository it
// builds, so a transferred repository needs no code change.
const env = import.meta.env as Record<string, string | undefined>;

export const GITHUB_API = env.VITE_GITHUB_API ?? 'https://api.github.com';

const [owner = 'mhoffmann-wbs', name = 'PracticeHub'] = (env.VITE_GITHUB_REPO ?? 'mhoffmann-wbs/PracticeHub').split('/');
export const REPO = { owner, name, base: 'main' } as const;

export const repoUrl = (path = '') => `https://github.com/${REPO.owner}/${REPO.name}${path}`;
