import { uiLocale } from '../../i18n/messages';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Platform } from 'react-native';
import type { PickerProps } from './SystemDatePicker';

export default function SystemDatePicker({
  label,
  mode,
  value,
  minimumDate,
  maximumDate,
  onChange,
  onDismiss,
}: PickerProps) {
  return (
    <DateTimePicker
      accessibilityLabel={label}
      locale={Platform.OS === 'ios' ? uiLocale() : undefined}
      mode={mode}
      value={value}
      display={Platform.OS === 'ios' ? 'spinner' : 'default'}
      themeVariant="light"
      minimumDate={minimumDate}
      maximumDate={maximumDate}
      onValueChange={(_event, selected) => onChange(selected)}
      onDismiss={onDismiss}
    />
  );
}
