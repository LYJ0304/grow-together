import { spacing } from '../theme/spacing';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

export type MessageSample = { text: string; style: StyleProp<TextStyle> };

// Measure the supported messages at the current width/font scale before they are
// shown. Hidden copies never enter the accessibility tree. Content stays in normal
// flow so an unexpected message is still readable rather than clipped.
export function ReservedMessage({
  message,
  samples,
  textStyle,
  style,
  nativeID,
  alert = false,
  betweenFields = false,
  testID,
}: {
  message?: string;
  samples: readonly (MessageSample | string)[];
  textStyle: StyleProp<TextStyle>;
  style?: StyleProp<ViewStyle>;
  nativeID?: string;
  alert?: boolean;
  betweenFields?: boolean;
  testID?: string;
}) {
  return (
    <View
      testID={testID}
      style={[style, styles.row, betweenFields && styles.fieldGap]}
    >
      <View
        style={[styles.row, styles.overlap, styles.hidden]}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        aria-hidden
      >
        {samples.map((sample, index) => (
          <Text
            key={index}
            accessible={false}
            style={[
              typeof sample === 'string' ? textStyle : sample.style,
              styles.text,
              styles.overlap,
            ]}
          >
            {typeof sample === 'string' ? sample : sample.text}
          </Text>
        ))}
      </View>
      {message ? (
        <Text
          nativeID={nativeID}
          accessibilityRole={alert ? 'alert' : undefined}
          accessibilityLiveRegion="polite"
          style={[textStyle, styles.text]}
        >
          {message}
        </Text>
      ) : null}
    </View>
  );
}
const styles = StyleSheet.create({
  // Full-width siblings share one row. The tallest message sets its height
  // in the first layout pass, before scroll targets are measured.
  row: { flexDirection: 'row', alignItems: 'flex-start' },
  // The warning occupies the gap itself and can grow for wrapped text.
  fieldGap: { minHeight: spacing.section, alignItems: 'center' },
  overlap: { width: '100%', marginEnd: '-100%', flexShrink: 0 },
  hidden: { opacity: 0 },
  text: { width: '100%', marginTop: 0, marginBottom: 0 },
});
