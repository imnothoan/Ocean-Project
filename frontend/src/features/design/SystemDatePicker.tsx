import { localDateKey, localTime, parseLocalDate } from './eventDates';

export type PickerProps = {
  label: string;
  mode: 'date' | 'time';
  value: Date;
  minimumDate?: Date;
  maximumDate?: Date;
  onChange: (value: Date) => void;
  onDismiss: () => void;
};

export default function SystemDatePicker({
  label,
  mode,
  value,
  minimumDate,
  maximumDate,
  onChange,
}: PickerProps) {
  return (
    <input
      aria-label={label}
      type={mode}
      value={mode === 'date' ? localDateKey(value) : localTime(value)}
      min={minimumDate && localDateKey(minimumDate)}
      max={maximumDate && localDateKey(maximumDate)}
      onChange={(event) => {
        if (!event.target.validity.valid) return;
        const next =
          mode === 'date'
            ? parseLocalDate(event.target.value)
            : new Date(localDateKey(value) + 'T' + event.target.value);
        if (next && Number.isFinite(next.getTime())) onChange(next);
      }}
      style={{
        minHeight: 48,
        width: '100%',
        font: 'inherit',
        fontSize: 18,
        border: '1px solid #b8cbd2',
        borderRadius: 10,
        padding: 8,
        color: '#183845',
        backgroundColor: '#fff',
        boxSizing: 'border-box',
      }}
    />
  );
}
