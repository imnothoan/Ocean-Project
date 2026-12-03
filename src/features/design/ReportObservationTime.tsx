import { tr } from '../../i18n/messages';
import { View } from 'react-native';
import { PhoneDatePicker } from './PhoneDatePicker';
import { localDateKey, localTime } from './eventDates';
import { useLiveData } from './live';

export function ReportObservationTime() {
  const { c } = useLiveData();
  const now = new Date();
  const day = c.values.observedOn || localDateKey(now);
  const time = c.values.observedTime || localTime(now);
  function change(value: string, next: string) {
    c.setValue('observedOn', value);
    c.setValue('observedTime', next);
  }
  return (
    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
      <PhoneDatePicker
        label={tr('Observation date')}
        value={day}
        displayValue
        maximumDate={now}
        onChange={(value) => change(value, time)}
      />
      <PhoneDatePicker
        label={tr('Observation time')}
        mode="time"
        value={time}
        displayValue
        onChange={(value) => change(day, value)}
      />
    </View>
  );
}
