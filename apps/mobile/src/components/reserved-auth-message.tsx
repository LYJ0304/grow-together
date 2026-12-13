import { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

export type AuthMessageSample = { text: string; style: StyleProp<TextStyle> };

// Measure the supported messages at the current width/font scale before they are
// shown. Hidden copies never enter the accessibility tree. Content stays in normal
// flow so an unexpected message is still readable rather than clipped.
export function ReservedAuthMessage({
  message,
  samples,
  textStyle,
  style,
  nativeID,
  alert = false,
  testID,
}: {
  message?: string;
  samples: readonly AuthMessageSample[];
  textStyle: StyleProp<TextStyle>;
  style?: StyleProp<ViewStyle>;
  nativeID?: string;
  alert?: boolean;
  testID: string;
}) {
  const [heights, setHeights] = useState<Record<number, number>>({});
  return (
    <View
      testID={testID}
      style={[style, { minHeight: Math.max(0, ...Object.values(heights)) }]}
    >
      <View
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        aria-hidden
      >
        {samples.map((sample, index) => (
          <Text
            key={index}
            accessible={false}
            style={[sample.style, styles.text, styles.measure]}
            onLayout={({ nativeEvent: { layout } }) => {
              const height = Math.ceil(layout.height);
              setHeights((current) =>
                current[index] === height
                  ? current
                  : { ...current, [index]: height },
              );
            }}
          >
            {sample.text}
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
  text: { marginTop: 0, marginBottom: 0 },
  measure: { position: 'absolute', top: 0, left: 0, right: 0, opacity: 0 },
});
