import { useEffect, useImperativeHandle, useRef, useState, type ComponentRef, type Ref } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
} from 'react-native';

import { Tappable } from '../ui/Tappable';
import { colors, fontSize, fontWeight, layout, radius, space } from '../ui/theme';

export type PageScrollHandle = { scrollToTop: () => void };
export type PageScrollProps = ScrollViewProps & {
  ref?: Ref<PageScrollHandle>;
  moreLabel?: string;
  /** Height at the end of the page that is not worth the pill (help text, for example). */
  extraBelow?: number;
};

type ScrollViewInstance = ComponentRef<typeof ScrollView>;

const MORE_THRESHOLD = 40;
const EXTRA_MARGIN = 8;

/**
 * ScrollView wrapper that shows a "More below" pill in its own strip below the
 * ScrollView (so it can never cover page content) when the content runs past
 * the bottom of the screen, and exposes scrollToTop via ref.
 */
export function PageScroll({
  ref,
  children,
  moreLabel = 'More below',
  extraBelow = 0,
  onLayout,
  onContentSizeChange,
  onScroll,
  style,
  ...props
}: PageScrollProps) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const rootH = useRef(0);
  const viewportH = useRef(0);
  const contentH = useRef(0);
  const offsetY = useRef(0);
  const [more, setMore] = useState(false);

  const update = () => {
    // Use the root height, not the ScrollView's own height: the strip makes the
    // ScrollView shorter, which would make the pill flicker in and out.
    const hidden = contentH.current - rootH.current - offsetY.current;
    // Once the player has scrolled they know there is more, so the pill gets out of the way.
    const atTop = offsetY.current < MORE_THRESHOLD;
    // With measured extras, anything past them is real content, so cue it at once.
    const next = atTop && hidden > Math.max(MORE_THRESHOLD, extraBelow + EXTRA_MARGIN);
    setMore((prev) => (prev === next ? prev : next));
  };

  // The extras are measured after the page is laid out.
  useEffect(update, [extraBelow]);

  useImperativeHandle(
    ref,
    () => ({ scrollToTop: () => scrollRef.current?.scrollTo({ y: 0, animated: false }) }),
    [],
  );

  const handleRootLayout = (e: LayoutChangeEvent) => {
    rootH.current = e.nativeEvent.layout.height;
    update();
  };

  const handleLayout = (e: LayoutChangeEvent) => {
    viewportH.current = e.nativeEvent.layout.height;
    update();
    onLayout?.(e);
  };

  const handleContentSizeChange = (w: number, h: number) => {
    contentH.current = h;
    update();
    onContentSizeChange?.(w, h);
  };

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    offsetY.current = e.nativeEvent.contentOffset.y;
    update();
    onScroll?.(e);
  };

  return (
    <View style={styles.root} onLayout={handleRootLayout}>
      <ScrollView
        ref={scrollRef}
        {...props}
        style={[{ flex: 1 }, style]}
        onLayout={handleLayout}
        onContentSizeChange={handleContentSizeChange}
        onScroll={handleScroll}
        scrollEventThrottle={32}
      >
        {children}
      </ScrollView>
      {more ? (
        <View style={styles.strip}>
          <Tappable
            accessibilityRole="button"
            accessibilityLabel="Scroll down for more"
            onPress={() =>
              scrollRef.current?.scrollTo({
                y: offsetY.current + viewportH.current * 0.8,
                animated: true,
              })
            }
            style={styles.pill}
          >
            <Text style={styles.pillText}>↓ {moreLabel}</Text>
          </Tappable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  strip: {
    alignItems: 'center',
    paddingTop: space.xs,
    paddingBottom: space.sm,
    backgroundColor: colors.bg,
    borderTopWidth: 2,
    borderTopColor: colors.line,
  },
  pill: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink,
    borderRadius: radius.pill,
    minHeight: layout.hit,
    paddingHorizontal: space.xl,
  },
  pillText: { color: colors.onDark, fontSize: fontSize.sm, fontWeight: fontWeight.black },
});
