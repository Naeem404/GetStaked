import { Redirect } from 'expo-router';
import {
  nameProblem,
  prizeProblem,
  ruleProblem,
  spotsProblem,
  toDraft,
  useDraft,
} from '@/components/sponsor/draft';
import { FundScreen } from '@/components/sponsor/fund-screen';

export default function FundNew() {
  const { typed } = useDraft();
  // Opened without the steps before it, for example after a reload.
  if (nameProblem(typed) || ruleProblem(typed) || prizeProblem(typed) || spotsProblem(typed)) {
    return <Redirect href="/sponsor/new" />;
  }
  const draft = toDraft(typed);
  return <FundScreen draft={draft} joinDays={draft.join_days} toSave={draft} step={4} />;
}
