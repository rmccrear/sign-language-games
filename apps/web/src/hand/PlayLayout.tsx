import type { ReactNode } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { PageScroll } from '../nav/PageScroll';
import { colors, layout, space } from '../ui/theme';

const HEADER = 64;
const PAD = layout.pagePad;
const GAP = space.lg;

export type PlayLayoutProps = { lead: ReactNode; camera: ReactNode; extra?: ReactNode };

/**
 * Shared layout for the two camera games. Uses two columns beside on wide
 * screens and a single column otherwise, sizing the camera so the overlays
 * drawn at its bottom stay visible on short windows.
 */
export function PlayLayout({ lead, camera, extra }: PlayLayoutProps) {
  const { width, height } = useWindowDimensions();
  const beside = width >= 900;

  const besideCameraWidth = Math.round(
    Math.max(
      320,
      Math.min(640, ((height - HEADER - 2 * PAD) * 4) / 3, width * 0.58),
    ),
  );

  const stackedCameraMaxWidth = Math.round(
    Math.max(280, Math.min(640, ((height - HEADER - 2 * PAD - 190) * 4) / 3)),
  );

  return (
    <View style={styles.page}>
      {/* No "more below" pill: only hints are ever below, and it would pop up mid-sign. */}
      <PageScroll contentContainerStyle={styles.scrollContent} extraBelow={Infinity}>
        {/* One tree for both layouts so crossing 900px only changes styles and never
            remounts the camera (which would restart the video). */}
        <View
          style={
            beside
              ? {
                  gap: GAP,
                  width: '100%',
                  maxWidth: 1080,
                  alignSelf: 'center',
                  paddingLeft: besideCameraWidth + GAP,
                  minHeight: Math.ceil(besideCameraWidth * 0.75),
                }
              : { gap: GAP }
          }
        >
          <View style={{ gap: GAP }}>{lead}</View>
          <View
            style={
              beside
                ? {
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    width: besideCameraWidth,
                  }
                : {
                    width: '100%',
                    maxWidth: stackedCameraMaxWidth,
                    alignSelf: 'center',
                  }
            }
          >
            {camera}
          </View>
          <View style={{ gap: GAP }}>{extra}</View>
        </View>
      </PageScroll>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.bg },
  scrollContent: { padding: PAD, paddingBottom: space.xxxl },
});
