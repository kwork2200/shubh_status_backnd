import { useQuery } from '@tanstack/react-query';
import { getList } from '../api/client';
import { Label, Select } from './ui';

type Topic = { key: string; name: string | { en?: string }; active: boolean };

export function NotificationTopic({ value, onChange, automatic = false, locked = false }: {
  value: string; onChange: (key: string) => void; automatic?: boolean; locked?: boolean;
}) {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['notification-topics'],
    queryFn: () => getList('/notification-topics'),
    staleTime: 0,
  });
  const topics: Topic[] = (data?.items ?? []).filter((topic: Topic) => topic.active);
  const label = automatic ? 'Notify on publish' : 'Notification topic *';
  return (
    <div>
      <Label>{label}</Label>
      <Select aria-label={label} value={value} disabled={locked || isLoading}
        onChange={event => onChange(event.target.value)}>
        <option value="">{automatic ? 'No notification' : 'Select a topic'}</option>
        {value && !topics.some(topic => topic.key === value) && <option disabled value={value}>{value} (unavailable)</option>}
        {topics.map(topic => <option key={topic.key} value={topic.key}>
          {(typeof topic.name === 'string' ? topic.name : topic.name?.en) || topic.key}
        </option>)}
      </Select>
      <p className="mt-1.5 text-xs text-muted">
        {locked ? 'Notification already triggered. Edits will not resend it.'
          : isError ? 'Could not load topics. Reopen this form to retry.'
          : automatic && !value ? 'No push will be sent. Select a topic to notify subscribers at publication.'
          : automatic ? 'Send once when active and published, only to users with this topic on.'
          : 'Only users with this topic on will receive the message.'}
      </p>
    </div>
  );
}
