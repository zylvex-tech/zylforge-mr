import SwiftUI

struct ProjectsScreen: View {
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: ZfSpacing.lg) {
                    // Header
                    VStack(alignment: .leading, spacing: ZfSpacing.sm) {
                        Text("Projects")
                            .zfLargeTitle()
                        Text("Apply your skills to real engineering challenges")
                            .zfBody()
                            .foregroundStyle(.zfSecondaryLabel)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.horizontal, ZfSpacing.md)

                    // Coming soon card
                    VStack(spacing: ZfSpacing.lg) {
                        Image(systemName: "folder.fill")
                            .font(.system(size: 56))
                            .foregroundStyle(.zfZinc500)

                        VStack(spacing: ZfSpacing.sm) {
                            Text("Projects Coming Soon")
                                .zfTitle()

                            Text("Project-based learning lets you apply what you've learned to real engineering problems. Design, build, and document complete projects.")
                                .zfBody()
                                .foregroundStyle(.zfSecondaryLabel)
                                .multilineTextAlignment(.center)
                        }

                        // Preview of what's coming
                        VStack(alignment: .leading, spacing: ZfSpacing.sm) {
                            Text("What to expect")
                                .zfHeadline()

                            projectPreviewRow(icon: "wrench.and.screwdriver.fill", title: "Hands-on Projects", description: "Design real parts and assemblies")
                            projectPreviewRow(icon: "doc.text.fill", title: "Documentation", description: "Create BOMs, drawings, and reports")
                            projectPreviewRow(icon: "checkmark.seal.fill", title: "Verification", description: "Validate designs against requirements")
                            projectPreviewRow(icon: "person.2.fill", title: "Peer Review", description: "Get feedback from instructors")
                        }
                        .padding(ZfSpacing.md)
                        .background(.zfSurface)
                        .clipShape(RoundedRectangle(cornerRadius: ZfRadius.md))
                    }
                    .padding(.horizontal, ZfSpacing.md)
                    .padding(.top, ZfSpacing.xl)
                }
                .padding(.vertical, ZfSpacing.lg)
            }
            .background(.zfBackground)
        }
    }

    private func projectPreviewRow(icon: String, title: String, description: String) -> some View {
        HStack(spacing: ZfSpacing.md) {
            Image(systemName: icon)
                .font(.title3)
                .foregroundStyle(.zfTeal)
                .frame(width: 32)

            VStack(alignment: .leading, spacing: 2) {
                Text(title)
                    .zfCallout()
                    .fontWeight(.medium)
                Text(description)
                    .zfCaption()
                    .foregroundStyle(.zfSecondaryLabel)
            }
        }
        .padding(.vertical, 4)
    }
}
