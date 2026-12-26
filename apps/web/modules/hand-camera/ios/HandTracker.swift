import CoreMedia
import Foundation
import MediaPipeTasksCommon
import MediaPipeTasksVision

/// One hand in one camera frame, as fractions of the upright, unmirrored picture:
/// the same numbers the web app gets from MediaPipe.
struct TrackedHand {
  let points: [NormalizedLandmark]
  /// "Left", "Right" or nil.
  let handedness: String?
}

/// The app's single hand landmarker. Loading takes a moment, so it is kept for
/// the whole session. Only use it on `queue`.
final class HandTracker {
  static let shared = HandTracker()

  /// Camera frames arrive here too, so a slow frame makes the camera drop the
  /// next ones instead of queueing them.
  let queue = DispatchQueue(label: "hand-camera.tracker", qos: .userInteractive)

  private var landmarker: HandLandmarker?
  private var lastTimestamp = 0

  func load() throws {
    guard landmarker == nil else { return }
    NetworkBlocker.install()
    guard let model = Bundle(for: HandTracker.self).path(forResource: "hand_landmarker", ofType: "task")
      ?? Bundle.main.path(forResource: "hand_landmarker", ofType: "task")
    else {
      throw CocoaError(.fileNoSuchFile)
    }
    // Same settings as the web app (useHandTracker.ts), which the letter rules were tuned with.
    landmarker = try HandLandmarker(
      options: HandLandmarkerOptions(
        baseOptions: BaseOptions(modelAssetPath: model, delegate: .cpu),
        runningMode: .video,
        numHands: 1
      )
    )
  }

  func detect(_ buffer: CMSampleBuffer) throws -> TrackedHand? {
    guard let landmarker else { return nil }
    // Timestamps must keep rising, including across two camera sessions.
    let seconds = CMTimeGetSeconds(CMSampleBufferGetPresentationTimeStamp(buffer))
    lastTimestamp = max(Int(seconds * 1000), lastTimestamp + 1)
    let result = try landmarker.detect(
      videoFrame: MPImage(sampleBuffer: buffer),
      timestampInMilliseconds: lastTimestamp
    )
    guard let points = result.landmarks.first, points.count >= 21 else { return nil }
    return TrackedHand(points: points, handedness: result.handedness.first?.first?.categoryName)
  }
}
