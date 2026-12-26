Pod::Spec.new do |s|
  s.name           = 'HandCamera'
  s.version        = '0.1.0'
  s.summary        = 'Front camera with on-device MediaPipe hand tracking'
  s.author         = 'Sign Language Games'
  s.homepage       = 'https://github.com/rmccrear/sign-language-games'
  s.license        = { :type => 'UNLICENSED' }
  s.platforms      = { :ios => '16.4' }
  s.source         = { :git => '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  # Fetched by scripts/prepare-ios.ts (gitignored). Google's CocoaPods package is
  # deprecated, so its published frameworks are bundled directly.
  s.vendored_frameworks = 'Frameworks/*.xcframework'
  s.resources = 'Resources/hand_landmarker.task'
  s.libraries = 'c++', 'sqlite3'
  s.frameworks = 'Accelerate', 'AVFoundation', 'CoreMedia', 'AudioToolbox', 'CoreGraphics',
                 'CoreImage', 'CoreVideo', 'ImageIO', 'Metal', 'QuartzCore', 'UIKit'

  s.source_files = '*.swift'
end
