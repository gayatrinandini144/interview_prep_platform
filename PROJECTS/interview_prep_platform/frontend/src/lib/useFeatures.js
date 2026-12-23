import { useEffect, useState } from 'react';
import client from '../api/client';

let cached = null;

/** { ai: boolean } — whether the server has an AI key configured. */
export function useFeatures() {
  const [features, setFeatures] = useState(cached || { ai: false });
  useEffect(() => {
    if (cached) return;
    client
      .get('/features')
      .then(({ data }) => {
        cached = data;
        setFeatures(data);
      })
      .catch(() => {});
  }, []);
  return features;
}
