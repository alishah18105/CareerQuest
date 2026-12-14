import { useContext } from 'react';
import { CareerQuestContext } from '../context/careerQuestStore';

export function useCareerQuest() {
  const ctx = useContext(CareerQuestContext);
  if (!ctx) {
    throw new Error('useCareerQuest must be used within a CareerQuestProvider');
  }
  return ctx;
}
