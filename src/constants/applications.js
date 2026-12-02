
export const APPLICATION_STATUSES = [
  {
    value: 'pending',
    label: 'Pending',
    background: '#F3E8C8',
    color: '#6B5311',
  },
  {
    value: 'reviewed',
    label: 'Reviewed',
    background: '#E4EAF5',
    color: '#2F4A7A',
  },
  {
    value: 'shortlisted',
    label: 'Shortlisted',
    background: '#DDEBE2',
    color: '#2F6B4F',
  },
  {
    value: 'interview',
    label: 'Interview',
    background: '#E8E1F3',
    color: '#4F3B7A',
  },
  {
    value: 'offered',
    label: 'Offered',
    background: '#DCEFEA',
    color: '#1F6B5C',
  },
  {
    value: 'hired',
    label: 'Hired',
    background: '#CFE8D5',
    color: '#1F5C31',
  },
  {
    value: 'rejected',
    label: 'Rejected',
    background: '#F3DEDC',
    color: '#8A2F27',
  },
  {
    value: 'withdrawn',
    label: 'Withdrawn',
    background: '#E9E9E2',
    color: '#6B6B60',
  },
];

export function applicationStatusMeta(status) {
  return (
    APPLICATION_STATUSES.find((item) => item.value === status) ?? {
      value: status,
      label: status,
      background: '#E9E9E2',
      color: '#6B6B60',
    }
  );
}
