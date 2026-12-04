import LaunchLogo from './launch-logo';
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
type Position = { x: number; y: number; width: number; height: number };
const emblemTravelMs = 420;
// Sample the curve so the same interpolation runs on native and web while
// the shared progress value remains a clock for the Welcome reveal.
const travelSteps = Array.from({ length: 21 }, (_, index) => index / 20);
const travelCurve = travelSteps.map(Easing.inOut(Easing.quad));

function reveal(
  progress: Animated.Value,
  startMs: number,
  endMs: number,
  offset: number,
) {
  const inputRange = [startMs / emblemTravelMs, endMs / emblemTravelMs];
  return {
    opacity: progress.interpolate({
      inputRange,
      outputRange: [0, 1],
      extrapolate: 'clamp',
    }),
    transform: [
      {
        translateY: progress.interpolate({
          inputRange,
          outputRange: [offset, 0],
          extrapolate: 'clamp',
        }),
      },
    ],
  };
}

const emblemRatio = 416 / 560;

function containEmblem({ x, y, width, height }: Position): Position {
  const fittedWidth = Math.min(width, height / emblemRatio);
  const fittedHeight = fittedWidth * emblemRatio;
  return {
    x: x + (width - fittedWidth) / 2,
    y: y + (height - fittedHeight) / 2,
    width: fittedWidth,
    height: fittedHeight,
  };
}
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
    anchor: ComponentRef<typeof Text> | ComponentRef<typeof View> | null,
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
      duration: transition.source === '/' ? emblemTravelMs : 500,
      easing:
        transition.source === '/' ? Easing.linear : Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    animation.start(({ finished }) => {
      if (finished) clear();
    });
    return () => animation.stop();
  }, [transition, pathname, progress, clear]);

  useEffect(() => {
    if (transition?.source !== '/' || pathname !== '/welcome') return;
    // A layout that never reports its target must not hold the overlay open.
    const fallback = transition.to ? undefined : setTimeout(clear, 500);
    const preference = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (reduced) => {
        if (reduced) clear();
      },
    );
    return () => {
      clearTimeout(fallback);
      preference.remove();
    };
  }, [transition, pathname, clear]);

  const navigate = useCallback(
    async (
      destination: LaunchRoute,
      anchor: ComponentRef<typeof Text> | ComponentRef<typeof View> | null,
    ) => {
      if (pending.current) return;
      const emblem = pathname === '/' && destination === '/welcome';
      const advance = () => {
        if (emblem) router.replace(destination);
        else router.push(destination);
      };

      pending.current = true;
      let settled = false;
      const fallback = setTimeout(() => resolve(), 120);
      function resolve(from?: Position, origin?: { x: number; y: number }) {
        if (settled) return;
        settled = true;
        clearTimeout(fallback);
        if (!from || !origin || from.width <= 0 || from.height <= 0) {
          pending.current = false;
          advance();
          return;
        }
        progress.setValue(0);
        outgoingOpacity.setValue(1);
        setTransition({ source: pathname, destination, from, origin });
        if (emblem) {
          advance();
        } else {
          requestAnimationFrame(() => {
            Animated.timing(outgoingOpacity, {
              toValue: 0,
              duration: 120,
              useNativeDriver: Platform.OS !== 'web',
            }).start(({ finished }) => {
              if (finished) advance();
            });
          });
        }
      }

      const reduced = await AccessibilityInfo.isReduceMotionEnabled().catch(
        () => true,
      );
      if (settled) return;
      if (reduced || !anchor || !root.current) {
        resolve();
        return;
      }
      root.current.measureInWindow((rootX, rootY) => {
        anchor.measureInWindow((x, y, width, height) => {
          const position = { x: x - rootX, y: y - rootY, width, height };
          resolve(emblem ? containEmblem(position) : position, {
            x: rootX,
            y: rootY,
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
          position.width <= 0 ||
          position.height <= 0
        )
          return current;
        const local = {
          ...position,
          x: position.x - current.origin.x,
          y: position.y - current.origin.y,
        };
        return {
          ...current,
          to: current.source === '/' ? containEmblem(local) : local,
        };
      });
    },
    [],
  );

  const travel = (from: number, to: number) =>
    progress.interpolate(
      transition?.source === '/'
        ? {
            inputRange: travelSteps,
            outputRange: travelCurve.map(
              (fraction) => from + (to - from) * fraction,
            ),
          }
        : { inputRange: [0, 1], outputRange: [from, to] },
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
            pointerEvents={transition.source === '/' ? 'none' : 'auto'}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            testID="launch-transition"
          >
            <Animated.View
              style={{
                position: 'absolute',
                width:
                  transition.from.width + (transition.source === '/' ? 0 : 2),
                height: transition.from.height,
                transformOrigin: 'top left',
                transform: [
                  {
                    translateX: travel(
                      transition.from.x,
                      transition.to?.x ?? transition.from.x,
                    ),
                  },
                  {
                    translateY: travel(
                      transition.from.y,
                      transition.to?.y ?? transition.from.y,
                    ),
                  },
                  {
                    scale: travel(
                      1,
                      (transition.to?.width ?? transition.from.width) /
                        transition.from.width,
                    ),
                  },
                ],
              }}
              testID={
                transition.source === '/'
                  ? 'launch-transition-emblem'
                  : 'launch-transition-title'
              }
            >
              {transition.source === '/' ? (
                <LaunchLogo played />
              ) : (
                <Text style={styles.title}>같이 키우기</Text>
              )}
            </Animated.View>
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
  const emblemRef = useRef<ComponentRef<typeof View>>(null);
  const advanced = useRef(false);
  const pathname = usePathname();
  const {
    transition,
    setDestination,
    finishIntro,
    navigate: startTransition,
  } = context;

  const navigate = useCallback(
    (destination: LaunchRoute, animateEmblem = true) => {
      if (screen === '/' && advanced.current) return;
      advanced.current = true;
      if (screen === '/') finishIntro();
      startTransition(
        destination,
        screen === '/'
          ? animateEmblem
            ? emblemRef.current
            : null
          : titleRef.current,
      );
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
    const anchor =
      transition.source === '/' ? emblemRef.current : titleRef.current;
    anchor?.measureInWindow((x, y, width, height) => {
      setDestination(screen, { x, y, width, height });
    });
  }, [transition, pathname, screen, setDestination]);

  useEffect(() => {
    const frame = requestAnimationFrame(measureTitle);
    return () => cancelAnimationFrame(frame);
  }, [measureTitle]);

  const emblemHandoff = transition?.source === '/';
  const entering = transition?.destination === screen;
  const revealHero = emblemHandoff && entering;
  return {
    titleRef,
    emblemRef,
    emblemHidden: emblemHandoff && (entering || transition?.source === screen),
    revealStyle: {
      opacity:
        emblemHandoff && entering
          ? context.progress.interpolate({
              inputRange: [0, 0.8],
              outputRange: [0.55, 1],
              extrapolate: 'clamp',
            })
          : 1,
    },
    headlineReveal: revealHero
      ? reveal(context.progress, 100, 320, 8)
      : undefined,
    descriptionReveal: revealHero
      ? reveal(context.progress, 145, 355, 6)
      : undefined,
    actionReveal: revealHero
      ? reveal(context.progress, 190, 420, 6)
      : undefined,
    onTitleLayout: measureTitle,
    titleHidden: !emblemHandoff && (transition?.source === screen || entering),
    busy: transition !== null && !emblemHandoff,
    fadeStyle: {
      opacity:
        entering && !emblemHandoff
          ? context.progress.interpolate({
              inputRange: [0, 0.9, 1],
              outputRange: [0, 0, 1],
            })
          : transition?.source === screen
            ? emblemHandoff
              ? 0
              : context.outgoingOpacity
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
