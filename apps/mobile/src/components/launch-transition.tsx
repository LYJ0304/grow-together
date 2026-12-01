import { colors } from '../theme/colors';
import { router, usePathname } from 'expo-router';
import {
  type ComponentRef,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';

type LaunchRoute = '/' | '/app-name' | '/welcome';
type Position = { x: number; y: number; width: number };
type Transition = {
  source: string;
  destination: LaunchRoute;
  from: Position;
  origin: { x: number; y: number };
  to?: Position;
};

const TransitionContext = createContext<{
  transition: Transition | null;
  progress: Animated.Value;
  outgoingOpacity: Animated.Value;
  introFinished: boolean;
  finishIntro: () => void;
  navigate: (
    destination: LaunchRoute,
    title: ComponentRef<typeof Text> | null,
  ) => void;
  setDestination: (screen: LaunchRoute, position: Position) => void;
} | null>(null);

export function LaunchTransitionProvider({ children }: PropsWithChildren) {
  const pathname = usePathname();
  const previousPath = useRef(pathname);
  const root = useRef<ComponentRef<typeof View>>(null);
  const viewport = useRef<{ width: number; height: number } | null>(null);
  const pending = useRef(false);
  const progress = useRef(new Animated.Value(0)).current;
  const outgoingOpacity = useRef(new Animated.Value(1)).current;
  const [transition, setTransition] = useState<Transition | null>(null);
  const [introFinished, setIntroFinished] = useState(false);
  const finishIntro = useCallback(() => setIntroFinished(true), []);

  useEffect(() => {
    if (pathname !== '/') finishIntro();
  }, [pathname, finishIntro]);

  const clear = useCallback(() => {
    progress.stopAnimation();
    outgoingOpacity.stopAnimation();
    outgoingOpacity.setValue(1);
    pending.current = false;
    setTransition(null);
  }, [progress, outgoingOpacity]);

  const onRootLayout = useCallback(
    ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
      if (
        viewport.current &&
        (viewport.current.width !== layout.width ||
          viewport.current.height !== layout.height)
      ) {
        clear();
      }
      viewport.current = { width: layout.width, height: layout.height };
    },
    [clear],
  );

  useEffect(() => {
    if (
      transition &&
      previousPath.current === transition.destination &&
      pathname !== transition.destination
    ) {
      clear();
    }
    previousPath.current = pathname;
  }, [pathname, transition, clear]);

  useEffect(() => {
    if (!transition?.to || pathname !== transition.destination) return;
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start(({ finished }) => {
      if (finished) clear();
    });
    return () => animation.stop();
  }, [transition, pathname, progress, clear]);

  const navigate = useCallback(
    async (
      destination: LaunchRoute,
      title: ComponentRef<typeof Text> | null,
    ) => {
      if (pending.current) return;
      if (pathname === '/' && destination === '/welcome') {
        router.replace(destination);
        return;
      }
      pending.current = true;
      const reduceMotion =
        await AccessibilityInfo.isReduceMotionEnabled().catch(() => true);
      if (reduceMotion || !title || !root.current) {
        router.push(destination);
        pending.current = false;
        return;
      }
      root.current.measureInWindow((rootX, rootY) => {
        title.measureInWindow((x, y, width) => {
          if (width <= 0) {
            router.push(destination);
            pending.current = false;
            return;
          }
          progress.setValue(0);
          outgoingOpacity.setValue(1);
          setTransition({
            source: pathname,
            destination,
            from: { x: x - rootX, y: y - rootY, width },
            origin: { x: rootX, y: rootY },
          });
          requestAnimationFrame(() => {
            Animated.timing(outgoingOpacity, {
              toValue: 0,
              duration: 120,
              useNativeDriver: Platform.OS !== 'web',
            }).start(({ finished }) => {
              if (finished) router.push(destination);
            });
          });
        });
      });
    },
    [pathname, progress, outgoingOpacity],
  );

  const setDestination = useCallback(
    (screen: LaunchRoute, position: Position) => {
      setTransition((current) => {
        if (
          !current ||
          current.destination !== screen ||
          current.to ||
          position.width <= 0
        )
          return current;
        return {
          ...current,
          to: {
            ...position,
            x: position.x - current.origin.x,
            y: position.y - current.origin.y,
          },
        };
      });
    },
    [],
  );

  return (
    <TransitionContext.Provider
      value={{
        transition,
        progress,
        outgoingOpacity,
        introFinished,
        finishIntro,
        navigate,
        setDestination,
      }}
    >
      <View ref={root} onLayout={onRootLayout} style={styles.container}>
        {children}
        {transition && (
          <View
            style={StyleSheet.absoluteFill}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            testID="launch-transition"
          >
            <Animated.Text
              style={[
                styles.title,
                {
                  position: 'absolute',
                  width: transition.from.width + 2,
                  transformOrigin: 'top left',
                  transform: [
                    {
                      translateX: progress.interpolate({
                        inputRange: [0, 1],
                        outputRange: [
                          transition.from.x,
                          transition.to?.x ?? transition.from.x,
                        ],
                      }),
                    },
                    {
                      translateY: progress.interpolate({
                        inputRange: [0, 1],
                        outputRange: [
                          transition.from.y,
                          transition.to?.y ?? transition.from.y,
                        ],
                      }),
                    },
                    {
                      scale: progress.interpolate({
                        inputRange: [0, 1],
                        outputRange: [
                          1,
                          (transition.to?.width ?? transition.from.width) /
                            transition.from.width,
                        ],
                      }),
                    },
                  ],
                },
              ]}
              testID="launch-transition-title"
            >
              같이 키우기
            </Animated.Text>
          </View>
        )}
      </View>
    </TransitionContext.Provider>
  );
}

export function useLaunchTransition(
  screen: LaunchRoute,
  automaticDestination?: LaunchRoute,
  automaticDelay: number | null = screen === '/' ? 1000 : 700,
) {
  const context = useContext(TransitionContext);
  if (!context) throw new Error('LaunchTransitionProvider is required');
  const titleRef = useRef<ComponentRef<typeof Text>>(null);
  const advanced = useRef(false);
  const pathname = usePathname();
  const {
    transition,
    setDestination,
    finishIntro,
    navigate: startTransition,
  } = context;

  const navigate = useCallback(
    (destination: LaunchRoute) => {
      advanced.current = true;
      if (screen === '/') finishIntro();
      startTransition(destination, titleRef.current);
    },
    [screen, finishIntro, startTransition],
  );

  useEffect(() => {
    if (
      !automaticDestination ||
      automaticDelay === null ||
      pathname !== screen ||
      transition ||
      advanced.current
    )
      return;
    const timer = setTimeout(
      () => navigate(automaticDestination),
      automaticDelay,
    );
    return () => clearTimeout(timer);
  }, [
    automaticDestination,
    automaticDelay,
    pathname,
    screen,
    transition,
    navigate,
  ]);

  const measureTitle = useCallback(() => {
    if (
      pathname !== screen ||
      transition?.destination !== screen ||
      transition.to
    )
      return;
    titleRef.current?.measureInWindow((x, y, width) => {
      setDestination(screen, { x, y, width });
    });
  }, [transition, pathname, screen, setDestination]);

  useEffect(() => {
    const frame = requestAnimationFrame(measureTitle);
    return () => cancelAnimationFrame(frame);
  }, [measureTitle]);

  return {
    titleRef,
    onTitleLayout: measureTitle,
    titleHidden:
      transition?.source === screen || transition?.destination === screen,
    busy: transition !== null,
    fadeStyle: {
      opacity:
        transition?.destination === screen
          ? context.progress.interpolate({
              inputRange: [0, 0.9, 1],
              outputRange: [0, 0, 1],
            })
          : transition?.source === screen
            ? context.outgoingOpacity
            : 1,
    },
    navigate,
  };
}

export function useLaunchIntro() {
  const context = useContext(TransitionContext);
  if (!context) throw new Error('LaunchTransitionProvider is required');
  return { finished: context.introFinished, finish: context.finishIntro };
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  title: {
    fontFamily: 'Jua',
    fontSize: 35,
    lineHeight: 44,
    letterSpacing: -0.7,
    color: colors.brand,
    textAlign: 'center',
  },
});
