import ExpoModulesCore

public final class HandCameraModule: Module {
  public func definition() -> ModuleDefinition {
    Name("HandCamera")

    OnCreate {
      NetworkBlocker.install()
    }

    /// Hosts of the network requests refused so far (see NetworkBlocker).
    Function("blockedHosts") { () -> [String] in
      NetworkBlocker.blockedHosts
    }

    View(HandCameraView.self) {
      Events("onHand", "onStatus", "onStats")

      Prop("showVideo") { (view: HandCameraView, show: Bool) in
        view.showVideo = show
      }
      Prop("skeletonColor") { (view: HandCameraView, color: UIColor) in
        view.skeletonColor = color
      }
      /// Motion trail for J and Z: x, y, x, y ... as fractions of the visible 4:3 frame.
      Prop("trail") { (view: HandCameraView, trail: [Double]) in
        view.trail = trail
      }
    }
  }
}
