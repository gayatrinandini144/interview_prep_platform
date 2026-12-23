import client from '../api/client';

/** Creates a practice session, fetches questions, and stores them so a refresh does not lose them. */
export async function startPractice({ role, technology, experience, mode = 'practice', topics, aiExtra }) {
  const { data: s } = await client.post('/sessions', { role, technology, experience, mode });
  const params = { role, technology, experience };
  if (topics && topics.length) params.topics = topics.join(',');
  const { data: q } = await client.get('/questions/generate', { params });
  let questions = q.questions;

  if (aiExtra) {
    try {
      const { data: extra } = await client.post('/questions/ai', { role, technology, experience, count: 3 });
      questions = [...questions, ...extra.questions];
    } catch (e) {
      /* AI is optional: carry on with the bank questions */
    }
  }

  const id = s.session._id;
  sessionStorage.setItem(`dojo:session:${id}`, JSON.stringify({ questions, mode, index: 0 }));
  return { id, questions, mode };
}
