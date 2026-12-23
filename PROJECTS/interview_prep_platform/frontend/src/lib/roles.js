// Each role only offers the technologies that make sense for it.
export const ROLE_TECH_MAP = {
  'Software Developer': ['MERN', 'MEAN', 'Java Full Stack', 'Python Full Stack'],
  'Frontend Developer': ['MERN', 'MEAN'],
  'Backend Developer': ['MERN', 'MEAN', 'Java Full Stack', 'Python Full Stack'],
  'Full Stack Developer': ['MERN', 'MEAN', 'Java Full Stack', 'Python Full Stack'],
  'AI/ML Engineer': ['AI/ML'],
  'Data Scientist': ['Data Science', 'AI/ML']
};
export const ROLES = Object.keys(ROLE_TECH_MAP);
export const LEVELS = ['Fresher', '1-2 Years'];
export const ALL_TECHS = ['MERN', 'MEAN', 'Java Full Stack', 'Python Full Stack', 'AI/ML', 'Data Science'];
