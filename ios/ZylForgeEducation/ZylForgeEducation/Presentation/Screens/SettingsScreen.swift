import SwiftUI

struct SettingsScreen: View {
    @EnvironmentObject private var appState: AppState
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            List {
                // Appearance
                Section("Appearance") {
                    Picker("Theme", selection: $appState.themeMode) {
                        ForEach(ThemeMode.allCases, id: \.self) { mode in
                            Text(mode.displayName).tag(mode)
                        }
                    }
                }

                // Units
                Section("Units") {
                    HStack {
                        Text("System")
                        Spacer()
                        Text("SI (Metric)")
                            .foregroundStyle(.zfSecondaryLabel)
                    }
                }

                // Content
                Section("Content") {
                    HStack {
                        Text("Schema Version")
                        Spacer()
                        Text("1")
                            .foregroundStyle(.zfSecondaryLabel)
                    }

                    HStack {
                        Text("Content Version")
                        Spacer()
                        Text("1.0.0")
                            .foregroundStyle(.zfSecondaryLabel)
                    }
                }

                // Accessibility
                Section("Accessibility") {
                    HStack {
                        Text("Dynamic Type")
                        Spacer()
                        Text("Enabled")
                            .foregroundStyle(.zfSecondaryLabel)
                    }

                    HStack {
                        Text("VoiceOver")
                        Spacer()
                        Text("Supported")
                            .foregroundStyle(.zfSecondaryLabel)
                    }

                    HStack {
                        Text("Reduce Motion")
                        Spacer()
                        Text("Respected")
                            .foregroundStyle(.zfSecondaryLabel)
                    }
                }

                // About
                Section("About") {
                    HStack {
                        Text("App")
                        Spacer()
                        Text("ZylForge Education")
                            .foregroundStyle(.zfSecondaryLabel)
                    }

                    HStack {
                        Text("Version")
                        Spacer()
                        Text("1.0.0")
                            .foregroundStyle(.zfSecondaryLabel)
                    }

                    HStack {
                        Text("Platform")
                        Spacer()
                        Text("iOS")
                            .foregroundStyle(.zfSecondaryLabel)
                    }

                    HStack {
                        Text("Bundle ID")
                        Spacer()
                        Text("com.zylvex.education")
                            .foregroundStyle(.zfSecondaryLabel)
                            .font(.caption)
                    }
                }

                // Future features
                Section("Coming Soon") {
                    comingSoonRow(icon: "person.fill", label: "Account & Sync")
                    comingSoonRow(icon: "icloud.fill", label: "Cloud Backup")
                    comingSoonRow(icon: "globe", label: "Language Selection")
                    comingSoonRow(icon: "ruler.fill", label: "Imperial Units")
                }
            }
            .navigationTitle("Settings")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Done") {
                        dismiss()
                    }
                    .foregroundStyle(.zfTeal)
                }
            }
        }
    }

    private func comingSoonRow(icon: String, label: String) -> some View {
        HStack {
            Image(systemName: icon)
                .foregroundStyle(.zfZinc500)
                .frame(width: 24)
            Text(label)
                .foregroundStyle(.zfZinc500)
            Spacer()
            Text("Soon")
                .zfCaption2()
                .foregroundStyle(.zfZinc600)
        }
    }
}

// MARK: - ThemeMode Display

extension ThemeMode {
    var displayName: String {
        switch self {
        case .system: return "System"
        case .light: return "Light"
        case .dark: return "Dark"
        }
    }
}
