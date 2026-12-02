
export const JOB_TYPES = [
  { value: 'full_time', label: 'Full-time' },
  { value: 'part_time', label: 'Part-time' },
  { value: 'contract', label: 'Contract' },
  { value: 'internship', label: 'Internship' },
  { value: 'freelance', label: 'Freelance' },
];

export const EXPERIENCE_LEVELS = [
  { value: 'entry', label: 'Entry' },
  { value: 'mid', label: 'Mid' },
  { value: 'senior', label: 'Senior' },
  { value: 'lead', label: 'Lead' },
];

function labelFor(options, value) {
  return options.find((item) => item.value === value)?.label ?? value;
}

export function jobTypeLabel(value) {
  return labelFor(JOB_TYPES, value);
}

export function experienceLabel(value) {
  return value ? labelFor(EXPERIENCE_LEVELS, value) : 'Any experience';
}

function withThousands(value) {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatSalaryRange(min, max) {
  if (min == null && max == null) {
    return 'Salary not specified';
  }

  if (min != null && max != null) {
    return `৳${withThousands(min)} - ৳${withThousands(max)}`;
  }

  if (min != null) {
    return `From ৳${withThousands(min)}`;
  }

  return `Up to ৳${withThousands(max)}`;
}
