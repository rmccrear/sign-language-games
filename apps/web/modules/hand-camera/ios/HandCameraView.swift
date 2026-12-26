import AVFoundation
import ExpoModulesCore
import MediaPipeTasksCommon
import UIKit

/// Mirrored front camera preview with the tracked hand drawn on top. Video stays
/// in native code: JavaScript only receives the 21 points of each frame.
final class HandCameraView: ExpoView, AVCaptureVideoDataOutputSampleBufferDelegate {
  let onHand = EventDispatcher()
  let onStatus = EventDispatcher()
  let onStats = EventDispatcher()

  var showVideo = true {
    didSet { preview.opacity = showVideo ? 1 : 0 }
  }
  var skeletonColor = UIColor.cyan {
    didSet {
      bones.strokeColor = skeletonColor.cgColor
      joints.fillColor = skeletonColor.cgColor
    }
  }
  var trail: [Double] = [] {
    didSet { drawTrail() }
  }

  private static let connections: [(Int, Int)] = [
    (0, 1), (1, 2), (2, 3), (3, 4), (0, 5), (5, 6), (6, 7), (7, 8), (5, 9), (9, 10), (10, 11),
    (11, 12), (9, 13), (13, 14), (14, 15), (15, 16), (13, 17), (17, 18), (18, 19), (19, 20), (0, 17),
  ]

  private let session = AVCaptureSession()
  private let preview = AVCaptureVideoPreviewLayer()
  private let bones = CAShapeLayer()
  private let joints = CAShapeLayer()
  private let trailLayer = CAShapeLayer()

  // Used only on the main thread.
  /// Cameras holding the screen on: two can overlap while screens change.
  private static var awakeViews = Set<ObjectIdentifier>()
  private static let sleepAfterSeconds = 180.0
  private var lastHandTime = CACurrentMediaTime()

  // Used only on the tracker queue.
  private let tracker = HandTracker.shared
  private var configured = false
  private var wanted = false
  private var frames = 0
  private var trackingSeconds = 0.0
  private var statsStart = CACurrentMediaTime()

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    clipsToBounds = true
    preview.session = session
    preview.videoGravity = .resizeAspectFill
    for shape in [trailLayer, bones, joints] {
      shape.lineCap = .round
      shape.lineJoin = .round
      shape.fillColor = nil
    }
    trailLayer.strokeColor = UIColor(red: 1, green: 0.82, blue: 0.4, alpha: 1).cgColor
    for sublayer in [preview, trailLayer, bones, joints] {
      layer.addSublayer(sublayer)
    }
    let center = NotificationCenter.default
    center.addObserver(self, selector: #selector(interrupted), name: .AVCaptureSessionWasInterrupted, object: session)
    center.addObserver(self, selector: #selector(resumed), name: .AVCaptureSessionInterruptionEnded, object: session)
    center.addObserver(self, selector: #selector(failed), name: .AVCaptureSessionRuntimeError, object: session)
    // The player may have just allowed the camera in Settings.
    center.addObserver(self, selector: #selector(becameActive), name: UIApplication.didBecomeActiveNotification, object: nil)
  }

  deinit {
    NotificationCenter.default.removeObserver(self)
    let session = session
    tracker.queue.async { session.stopRunning() }
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    CATransaction.begin()
    CATransaction.setDisableActions(true)
    for sublayer in [preview, trailLayer, bones, joints] {
      sublayer.frame = bounds
    }
    // The web canvas is 640 wide with 8 px bones and 10 px trails.
    bones.lineWidth = bounds.width * 8 / 640
    trailLayer.lineWidth = bounds.width * 10 / 640
    CATransaction.commit()
    drawTrail()
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    if window == nil {
      keepAwake(false)
      stop()
    } else {
      start()
    }
  }

  // MARK: - Camera

  private func start() {
    switch AVCaptureDevice.authorizationStatus(for: .video) {
    case .authorized:
      run()
    case .notDetermined:
      report("requesting")
      AVCaptureDevice.requestAccess(for: .video) { [weak self] allowed in
        DispatchQueue.main.async {
          guard let self, self.window != nil else { return }
          if allowed { self.run() } else { self.report("denied") }
        }
      }
    default:
      report("denied")
    }
  }

  private func run() {
    lastHandTime = CACurrentMediaTime()
    report("loading")
    tracker.queue.async { [weak self] in
      guard let self else { return }
      self.wanted = true
      do {
        // Loaded even without a camera, so the simulator also checks the model.
        try self.tracker.load()
        guard try self.configure() else {
          self.report("unavailable")
          return
        }
        self.statsStart = CACurrentMediaTime()
        self.frames = 0
        self.trackingSeconds = 0
        self.session.startRunning()
        self.report("ready")
      } catch {
        NSLog("[HandCamera] start failed: %@", String(describing: error))
        self.report("error", error.localizedDescription)
      }
    }
  }

  private func stop() {
    tracker.queue.async { [weak self] in
      self?.wanted = false
      self?.session.stopRunning()
    }
  }

  /// Returns false when there is no front camera (the simulator).
  private func configure() throws -> Bool {
    if configured { return true }
    guard let camera = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .front) else {
      return false
    }
    session.beginConfiguration()
    defer { session.commitConfiguration() }
    session.sessionPreset = .vga640x480
    let input = try AVCaptureDeviceInput(device: camera)
    let output = AVCaptureVideoDataOutput()
    output.videoSettings = [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA]
    output.alwaysDiscardsLateVideoFrames = true
    output.setSampleBufferDelegate(self, queue: tracker.queue)
    guard session.canAddInput(input), session.canAddOutput(output) else { return false }
    session.addInput(input)
    session.addOutput(output)
    // Upright and unmirrored, like the pictures the web app tracks. Only the
    // preview is mirrored. The app is portrait-only, so this never changes.
    if let connection = output.connection(with: .video) {
      connection.videoOrientation = .portrait
      connection.automaticallyAdjustsVideoMirroring = false
      connection.isVideoMirrored = false
    }
    configured = true
    return true
  }

  @objc private func interrupted() { report("interrupted") }
  @objc private func resumed() { report("ready") }
  @objc private func becameActive() {
    if window != nil, !session.isRunning { start() }
  }
  @objc private func failed(_ note: Notification) {
    let error = note.userInfo?[AVCaptureSessionErrorKey] as? NSError
    NSLog("[HandCamera] session error: %@", String(describing: error))
    tracker.queue.async { [weak self] in
      // Without a camera (the simulator) the session can still report an error.
      guard let self, self.wanted, self.configured else { return }
      if error?.code == AVError.Code.mediaServicesWereReset.rawValue {
        self.session.startRunning()
        self.report("ready")
      } else {
        self.report("error", error?.localizedDescription)
      }
    }
  }

  private func report(_ status: String, _ message: String? = nil) {
    DispatchQueue.main.async { [weak self] in
      if status != "ready" { self?.keepAwake(false) }
      self?.onStatus(["status": status, "message": message as Any])
    }
  }

  /// Signing never touches the screen, so without this the phone locks mid-game.
  private func keepAwake(_ on: Bool) {
    let id = ObjectIdentifier(self)
    guard on != Self.awakeViews.contains(id) else { return }
    if on { Self.awakeViews.insert(id) } else { Self.awakeViews.remove(id) }
    UIApplication.shared.isIdleTimerDisabled = !Self.awakeViews.isEmpty
  }

  // MARK: - Frames

  func captureOutput(_: AVCaptureOutput, didOutput buffer: CMSampleBuffer, from _: AVCaptureConnection) {
    guard wanted, let pixels = CMSampleBufferGetImageBuffer(buffer) else { return }
    let size = CGSize(width: CVPixelBufferGetWidth(pixels), height: CVPixelBufferGetHeight(pixels))
    let started = CACurrentMediaTime()
    // A frame that fails is skipped, as on the web.
    guard let hand = try? autoreleasepool(invoking: { Optional.some(try tracker.detect(buffer)) }) else { return }
    let ended = CACurrentMediaTime()

    frames += 1
    trackingSeconds += ended - started
    if ended - statsStart >= 1 {
      let stats: [String: Any] = [
        "fps": Double(frames) / (ended - statsStart),
        "trackingMs": trackingSeconds / Double(frames) * 1000,
        // 0 nominal, 1 fair, 2 serious (iOS is slowing the phone), 3 critical.
        "thermal": ProcessInfo.processInfo.thermalState.rawValue,
      ]
      frames = 0
      trackingSeconds = 0
      statsStart = ended
      DispatchQueue.main.async { [weak self] in self?.onStats(stats) }
    }

    let time = CMTimeGetSeconds(CMSampleBufferGetPresentationTimeStamp(buffer)) * 1000
    DispatchQueue.main.async { [weak self] in
      guard let self, self.window != nil else { return }
      // Let a forgotten phone lock: only a hand in view keeps the screen on.
      if hand != nil { self.lastHandTime = CACurrentMediaTime() }
      self.keepAwake(CACurrentMediaTime() - self.lastHandTime < Self.sleepAfterSeconds)
      self.draw(hand, size)
      self.onHand([
        "points": hand.map { $0.points.flatMap { [Double($0.x), Double($0.y), Double($0.z)] } } ?? [],
        "handedness": hand?.handedness as Any,
        "width": size.width,
        "height": size.height,
        "time": time,
      ])
    }
  }

  // MARK: - Drawing

  private func draw(_ hand: TrackedHand?, _ picture: CGSize) {
    let bonePath = CGMutablePath()
    let jointPath = CGMutablePath()
    if let hand, bounds.width > 0 {
      // Same scaling as the preview (aspect fill), mirrored.
      let scale = max(bounds.width / picture.width, bounds.height / picture.height)
      let points = hand.points.map { point in
        CGPoint(
          x: bounds.midX - (CGFloat(point.x) - 0.5) * picture.width * scale,
          y: bounds.midY + (CGFloat(point.y) - 0.5) * picture.height * scale
        )
      }
      for (from, to) in Self.connections {
        bonePath.move(to: points[from])
        bonePath.addLine(to: points[to])
      }
      for (index, point) in points.enumerated() {
        let radius = bounds.width * (index == 0 ? 13 : 10) / 640
        jointPath.addEllipse(in: CGRect(x: point.x - radius, y: point.y - radius, width: radius * 2, height: radius * 2))
      }
    }
    setPath(bones, bonePath)
    setPath(joints, jointPath)
  }

  private func drawTrail() {
    let path = CGMutablePath()
    if trail.count >= 4 {
      let points = stride(from: 0, to: trail.count - 1, by: 2).map { index in
        CGPoint(x: bounds.width * (1 - trail[index]), y: bounds.height * trail[index + 1])
      }
      path.addLines(between: points)
    }
    setPath(trailLayer, path)
  }

  private func setPath(_ shape: CAShapeLayer, _ path: CGPath) {
    CATransaction.begin()
    CATransaction.setDisableActions(true)
    shape.path = path
    CATransaction.commit()
  }
}
