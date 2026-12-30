import UIKit

/// Simulator-only launcher. Let Safari own all reader gestures and media.
@main
final class ReaderApp: UIResponder, UIApplicationDelegate {
    var window: UIWindow?

    func application(_ application: UIApplication,
                     didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let window = UIWindow(frame: UIScreen.main.bounds)
        window.rootViewController = UIViewController()
        window.backgroundColor = .systemBackground
        window.makeKeyAndVisible()
        self.window = window

        let arguments = ProcessInfo.processInfo.arguments
        guard let i = arguments.firstIndex(of: "-readerURL"),
              i + 1 < arguments.count,
              let url = URL(string: arguments[i + 1]),
              let host = url.host,
              (["localhost", "127.0.0.1", "[::1]"].contains(host) &&
               ["http", "https"].contains(url.scheme ?? "")) ||
              (url.scheme == "https" && host == "the-projects-i-tried.github.io" &&
               url.path.hasPrefix("/online-reader")) else { return true }
        DispatchQueue.main.asyncAfter(deadline: .now() + 1) {
            application.open(url, options: [:], completionHandler: nil)
        }
        return true
    }
}
