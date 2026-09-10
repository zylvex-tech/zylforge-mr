import SwiftUI

/// Renders Markdown content using AttributedString.
/// Supports headings, bold, italic, code, lists, tables, and links.
struct MarkdownView: View {
    let markdown: String

    var body: some View {
        VStack(alignment: .leading, spacing: ZfSpacing.sm) {
            ForEach(Array(parseBlocks().enumerated()), id: \.offset) { _, block in
                blockView(block)
            }
        }
    }

    // MARK: - Block Parsing

    private enum Block: Identifiable {
        case heading(level: Int, text: String)
        case paragraph(text: String)
        case unorderedList(items: [String])
        case orderedList(items: [String])
        case codeBlock(code: String, language: String?)
        case table(headers: [String], rows: [[String]])
        case horizontalRule
        case blockquote(text: String)

        var id: String {
            switch self {
            case .heading(_, let text): return "h-\(text)"
            case .paragraph(let text): return "p-\(text.prefix(20))"
            case .unorderedList(let items): return "ul-\(items.first?.prefix(20) ?? "")"
            case .orderedList(let items): return "ol-\(items.first?.prefix(20) ?? "")"
            case .codeBlock(let code, _): return "cb-\(code.prefix(20))"
            case .table(let headers, _): return "t-\(headers.first ?? "")"
            case .horizontalRule: return "hr-\(UUID().uuidString)"
            case .blockquote(let text): return "bq-\(text.prefix(20))"
            }
        }
    }

    private func parseBlocks() -> [Block] {
        var blocks: [Block] = []
        let lines = markdown.components(separatedBy: "\n")
        var i = 0

        while i < lines.count {
            let line = lines[i]

            // Empty line
            if line.trimmingCharacters(in: .whitespaces).isEmpty {
                i += 1
                continue
            }

            // Horizontal rule
            if line.trimmingCharacters(in: .whitespaces).allSatisfy({ $0 == "-" || $0 == "*" || $0 == "_" }) &&
                line.trimmingCharacters(in: .whitespaces).count >= 3 {
                blocks.append(.horizontalRule)
                i += 1
                continue
            }

            // Heading
            if line.hasPrefix("#") {
                let level = line.prefix(while: { $0 == "#" }).count
                let text = String(line.drop(while: { $0 == "#" })).trimmingCharacters(in: .whitespaces)
                blocks.append(.heading(level: min(level, 3), text: text))
                i += 1
                continue
            }

            // Code block
            if line.hasPrefix("```") {
                let lang = String(line.dropFirst(3)).trimmingCharacters(in: .whitespaces)
                var codeLines: [String] = []
                i += 1
                while i < lines.count && !lines[i].hasPrefix("```") {
                    codeLines.append(lines[i])
                    i += 1
                }
                blocks.append(.codeBlock(code: codeLines.joined(separator: "\n"), language: lang.isEmpty ? nil : lang))
                i += 1
                continue
            }

            // Blockquote
            if line.hasPrefix("> ") {
                var quoteLines: [String] = []
                while i < lines.count && lines[i].hasPrefix("> ") {
                    quoteLines.append(String(lines[i].dropFirst(2)))
                    i += 1
                }
                blocks.append(.blockquote(text: quoteLines.joined(separator: "\n")))
                continue
            }

            // Table
            if line.contains("|") && i + 1 < lines.count && lines[i + 1].contains("---") {
                let headers = parseTableRow(line)
                i += 2 // skip header and separator
                var rows: [[String]] = []
                while i < lines.count && lines[i].contains("|") && !lines[i].trimmingCharacters(in: .whitespaces).isEmpty {
                    rows.append(parseTableRow(lines[i]))
                    i += 1
                }
                blocks.append(.table(headers: headers, rows: rows))
                continue
            }

            // Unordered list
            if line.hasPrefix("- ") || line.hasPrefix("* ") {
                var items: [String] = []
                while i < lines.count && (lines[i].hasPrefix("- ") || lines[i].hasPrefix("* ")) {
                    items.append(String(lines[i].dropFirst(2)))
                    i += 1
                }
                blocks.append(.unorderedList(items: items))
                continue
            }

            // Ordered list
            if let firstChar = line.first, firstChar.isNumber,
               line.count > 2, line.dropFirst().first == "." || line.dropFirst().first == ")" {
                var items: [String] = []
                while i < lines.count {
                    let l = lines[i]
                    if let fc = l.first, fc.isNumber,
                       l.count > 2, l.dropFirst().first == "." || l.dropFirst().first == ")" {
                        items.append(String(l.drop(while: { $0 != " " && $0 != "." && $0 != ")" }).dropFirst()))
                        i += 1
                    } else {
                        break
                    }
                }
                blocks.append(.orderedList(items: items))
                continue
            }

            // Paragraph (default)
            var paraLines: [String] = []
            while i < lines.count && !lines[i].trimmingCharacters(in: .whitespaces).isEmpty &&
                    !lines[i].hasPrefix("#") && !lines[i].hasPrefix("```") &&
                    !lines[i].hasPrefix("> ") && !lines[i].hasPrefix("- ") &&
                    !lines[i].hasPrefix("* ") {
                paraLines.append(lines[i])
                i += 1
            }
            if !paraLines.isEmpty {
                blocks.append(.paragraph(text: paraLines.joined(separator: " ")))
            }
        }

        return blocks
    }

    private func parseTableRow(_ line: String) -> [String] {
        line.split(separator: "|")
            .map { $0.trimmingCharacters(in: .whitespaces) }
            .filter { !$0.isEmpty }
    }

    // MARK: - Block Views

    @ViewBuilder
    private func blockView(_ block: Block) -> some View {
        switch block {
        case .heading(let level, let text):
            switch level {
            case 1:
                Text(parseInline(text)).zfLargeTitle()
            case 2:
                Text(parseInline(text)).zfTitle()
            default:
                Text(parseInline(text)).zfHeadline()
            }

        case .paragraph(let text):
            Text(parseInline(text))
                .zfBody()

        case .unorderedList(let items):
            VStack(alignment: .leading, spacing: 4) {
                ForEach(Array(items.enumerated()), id: \.offset) { _, item in
                    HStack(alignment: .top, spacing: ZfSpacing.sm) {
                        Text("•")
                            .zfBody()
                            .foregroundStyle(.zfTeal)
                        Text(parseInline(item))
                            .zfBody()
                    }
                }
            }

        case .orderedList(let items):
            VStack(alignment: .leading, spacing: 4) {
                ForEach(Array(items.enumerated()), id: \.offset) { index, item in
                    HStack(alignment: .top, spacing: ZfSpacing.sm) {
                        Text("\(index + 1).")
                            .zfBody()
                            .foregroundStyle(.zfTeal)
                            .frame(width: 24, alignment: .trailing)
                        Text(parseInline(item))
                            .zfBody()
                    }
                }
            }

        case .codeBlock(let code, _):
            ScrollView(.horizontal, showsIndicators: false) {
                Text(code)
                    .font(.system(.body, design: .monospaced))
                    .foregroundStyle(.zfTeal)
                    .padding(ZfSpacing.md)
            }
            .background(Color.zfZinc900)
            .clipShape(RoundedRectangle(cornerRadius: ZfRadius.sm))

        case .table(let headers, let rows):
            ScrollView(.horizontal, showsIndicators: false) {
                VStack(alignment: .leading, spacing: 0) {
                    // Headers
                    HStack(spacing: ZfSpacing.md) {
                        ForEach(headers, id: \.self) { header in
                            Text(header)
                                .zfCallout()
                                .fontWeight(.semibold)
                                .frame(minWidth: 80, alignment: .leading)
                        }
                    }
                    .padding(.vertical, ZfSpacing.sm)

                    Divider()

                    // Rows
                    ForEach(Array(rows.enumerated()), id: \.offset) { _, row in
                        HStack(spacing: ZfSpacing.md) {
                            ForEach(Array(row.enumerated()), id: \.offset) { colIndex, cell in
                                Text(cell)
                                    .zfCallout()
                                    .frame(minWidth: 80, alignment: .leading)
                            }
                        }
                        .padding(.vertical, ZfSpacing.xs)
                    }
                }
            }
            .padding(ZfSpacing.sm)
            .background(.zfSurface)
            .clipShape(RoundedRectangle(cornerRadius: ZfRadius.sm))

        case .horizontalRule:
            Divider()
                .padding(.vertical, ZfSpacing.sm)

        case .blockquote(let text):
            HStack(spacing: ZfSpacing.sm) {
                Rectangle()
                    .fill(.zfTeal)
                    .frame(width: 3)

                Text(parseInline(text))
                    .zfCallout()
                    .foregroundStyle(.zfSecondaryLabel)
            }
            .padding(.leading, ZfSpacing.sm)
        }
    }

    // MARK: - Inline Parsing

    private func parseInline(_ text: String) -> AttributedString {
        var result = AttributedString(text)

        // Bold: **text**
        while let boldRange = result.range(of: "**") {
            guard let endRange = result[boldRange.upperBound...].range(of: "**") else { break }
            let contentRange = boldRange.upperBound..<endRange.lowerBound
            result[contentRange].font = .body.bold()
            result.removeSubrange(endRange)
            result.removeSubrange(boldRange)
        }

        // Italic: *text*
        while let italicRange = result.range(of: "*") {
            guard let endRange = result[italicRange.upperBound...].range(of: "*") else { break }
            let contentRange = italicRange.upperBound..<endRange.lowerBound
            result[contentRange].font = .body.italic()
            result.removeSubrange(endRange)
            result.removeSubrange(italicRange)
        }

        // Inline code: `text`
        while let codeRange = result.range(of: "`") {
            guard let endRange = result[codeRange.upperBound...].range(of: "`") else { break }
            let contentRange = codeRange.upperBound..<endRange.lowerBound
            result[contentRange].font = .system(.body, design: .monospaced)
            result[contentRange].foregroundColor = .zfTeal
            result[contentRange].backgroundColor = Color.zfZinc800.opacity(0.3)
            result.removeSubrange(endRange)
            result.removeSubrange(codeRange)
        }

        return result
    }
}
