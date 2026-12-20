import type { ReactNode } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { PageScroll } from '../nav/PageScroll';

const HEADER = 64;
const PAD = 20;
const GAP = 16;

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
        {beside ? (
          <View style={styles.row}>
            <View style={{ width: besideCameraWidth }}>{camera}</View>
            <View style={styles.sideColumn}>
              {lead}
              {extra}
            </View>
          </View>
        ) : (
          <View style={styles.column}>
            {lead}
            <View
              style={{
                width: '100%',
                maxWidth: stackedCameraMaxWidth,
                alignSelf: 'center',
              }}
            >
              {camera}
            </View>
            {extra}
          </View>
        )}
      </PageScroll>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#FFF9EC' },
  scrollContent: { padding: PAD, paddingBottom: 32 },
  row: {
    flexDirection: 'row',
    gap: GAP,
    alignItems: 'flex-start',
    justifyContent: 'center',
    width: '100%',
    maxWidth: 1080,
    alignSelf: 'center',
  },
  sideColumn: { flex: 1, minWidth: 0, gap: GAP },
  column: { gap: GAP },
});
