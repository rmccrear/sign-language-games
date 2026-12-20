import { useImperativeHandle, useRef, useState, type ComponentRef, type Ref } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
} from 'react-native';

export type PageScrollHandle = { scrollToTop: () => void };
export type PageScrollProps = ScrollViewProps & { ref?: Ref<PageScrollHandle> };

type ScrollViewInstance = ComponentRef<typeof ScrollView>;

const MORE_THRESHOLD = 40;

/**
 * ScrollView wrapper that shows a "More below" pill while more than 40px of
 * content is hidden below the viewport, and exposes scrollToTop via ref.
 */
export function PageScroll({
  ref,
  children,
  onLayout,
  onContentSizeChange,
  onScroll,
  ...props
}: PageScrollProps) {
  const scrollRef = useRef<ScrollViewInstance>(null);
  const viewportH = useRef(0);
  const contentH = useRef(0);
  const offsetY = useRef(0);
  const [more, setMore] = useState(false);

  const update = () => {
    const hidden = contentH.current - viewportH.current - offsetY.current;
    const next = hidden > MORE_THRESHOLD;
    setMore((prev) => (prev === next ? prev : next));
  };

  useImperativeHandle(
    ref,
    () => ({ scrollToTop: () => scrollRef.current?.scrollTo({ y: 0, animated: false }) }),
    [],
  );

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
    <View style={styles.root}>
      <ScrollView
        ref={scrollRef}
        {...props}
        onLayout={handleLayout}
        onContentSizeChange={handleContentSizeChange}
        onScroll={handleScroll}
        scrollEventThrottle={32}
      >
        {children}
      </ScrollView>
      {more ? (
        <View style={styles.pillWrap} pointerEvents="box-none">
          <Pressable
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
            <Text style={styles.pillText}>↓ More below</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  pillWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 12,
    alignItems: 'center',
  },
  pill: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2B2D42',
    borderRadius: 999,
    minHeight: 44,
    paddingHorizontal: 18,
  },
  pillText: { color: '#FFFFFF', fontSize: 14, fontWeight: '900' },
});
