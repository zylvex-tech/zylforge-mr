import SwiftUI

// MARK: - App Tab View

/// Main tab-based navigation.
struct AppTabView: View {
    @EnvironmentObject var appState: AppState

    var body: some View {
        TabView {
            HomeScreen()
                .tabItem {
                    Label("Home", systemImage: "house.fill")
                }

            LearnScreen()
                .tabItem {
                    Label("Learn", systemImage: "book.fill")
                }

            PracticeScreen()
                .tabItem {
                    Label("Practice", systemImage: "pencil.and.ruler.fill")
                }

            ProjectsScreen()
                .tabItem {
                    Label("Projects", systemImage: "folder.fill")
                }

            ProfileScreen()
                .tabItem {
                    Label("Profile", systemImage: "person.fill")
                }
        }
        .tint(.zfTeal)
    }
}
