package com.zylvex.zylforgetutorial.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.SpanStyle
import androidx.compose.ui.text.buildAnnotatedString
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.withStyle
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.zylvex.zylforgetutorial.ui.theme.ZfTeal
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc200
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc400
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc800
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc900

/**
 * A minimal Markdown renderer covering:
 *  - # / ## / ### headings
 *  - - and * bullet lists
 *  - 1. ordered lists
 *  - **bold** and *italic*
 *  - `inline code`
 *  - > blockquotes
 *  - | table | rows |
 *  - blank-line paragraph separation
 *
 * Renders inside a Column (not LazyColumn) so it works inside scrollable parents.
 */
@Composable
fun MarkdownText(
    markdown: String,
    modifier: Modifier = Modifier,
) {
    val blocks = parseMarkdownBlocks(markdown)

    Column(modifier = modifier.fillMaxWidth()) {
        blocks.forEach { block ->
            when (block) {
                is MdBlock.Heading -> {
                    val style = when (block.level) {
                        1 -> MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold)
                        2 -> MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold)
                        else -> MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.SemiBold)
                    }
                    val color = if (block.level == 1) ZfTeal else ZfZinc200
                    Spacer(Modifier.height(if (block.level == 1) 12.dp else 8.dp))
                    Text(
                        text = block.text,
                        style = style,
                        color = color,
                        modifier = Modifier.fillMaxWidth().padding(bottom = 4.dp),
                    )
                }
                is MdBlock.Paragraph -> {
                    Text(
                        text = parseInline(block.text),
                        style = MaterialTheme.typography.bodyMedium,
                        color = ZfZinc200,
                        modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
                    )
                }
                is MdBlock.BulletList -> {
                    Column(modifier = Modifier.fillMaxWidth().padding(vertical = 2.dp)) {
                        block.items.forEach { item ->
                            Row(modifier = Modifier.padding(vertical = 2.dp)) {
                                Text("• ", color = ZfTeal, style = MaterialTheme.typography.bodyMedium)
                                Text(parseInline(item), color = ZfZinc200, style = MaterialTheme.typography.bodyMedium)
                            }
                        }
                    }
                }
                is MdBlock.OrderedList -> {
                    Column(modifier = Modifier.fillMaxWidth().padding(vertical = 2.dp)) {
                        block.items.forEachIndexed { i, item ->
                            Row(modifier = Modifier.padding(vertical = 2.dp)) {
                                Text("${i + 1}. ", color = ZfTeal, style = MaterialTheme.typography.bodyMedium)
                                Text(parseInline(item), color = ZfZinc200, style = MaterialTheme.typography.bodyMedium)
                            }
                        }
                    }
                }
                is MdBlock.Blockquote -> {
                    Card(
                        modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
                        shape = RoundedCornerShape(8.dp),
                        colors = CardDefaults.cardColors(containerColor = ZfZinc900),
                    ) {
                        Text(
                            text = parseInline(block.text),
                            style = MaterialTheme.typography.bodyMedium.copy(fontStyle = FontStyle.Italic),
                            color = ZfZinc400,
                            modifier = Modifier.padding(12.dp),
                        )
                    }
                }
                is MdBlock.Table -> {
                    TableRenderer(block)
                }
                is MdBlock.HorizontalRule -> {
                    Spacer(Modifier.height(8.dp))
                    Spacer(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(1.dp)
                            .background(ZfZinc800)
                    )
                    Spacer(Modifier.height(8.dp))
                }
            }
        }
        Spacer(Modifier.height(8.dp))
    }
}

// ─── Table Renderer ───────────────────────────────────────────────────────────

@Composable
private fun TableRenderer(table: MdBlock.Table) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 8.dp)
            .background(ZfZinc900, RoundedCornerShape(8.dp))
            .padding(8.dp)
    ) {
        // Header row
        if (table.headers.isNotEmpty()) {
            Row(modifier = Modifier.fillMaxWidth().padding(bottom = 4.dp)) {
                table.headers.forEach { header ->
                    Text(
                        text = parseInline(header),
                        color = ZfTeal,
                        fontWeight = FontWeight.Bold,
                        style = MaterialTheme.typography.bodySmall,
                        modifier = Modifier.weight(1f).padding(horizontal = 4.dp),
                    )
                }
            }
            // Separator
            Spacer(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(1.dp)
                    .background(ZfZinc800)
            )
        }
        // Data rows
        table.rows.forEach { row ->
            Row(modifier = Modifier.fillMaxWidth().padding(vertical = 3.dp)) {
                row.forEach { cell ->
                    Text(
                        text = parseInline(cell),
                        color = ZfZinc200,
                        style = MaterialTheme.typography.bodySmall,
                        modifier = Modifier.weight(1f).padding(horizontal = 4.dp),
                    )
                }
            }
        }
    }
}

// ─── Block Types ──────────────────────────────────────────────────────────────

private sealed class MdBlock {
    data class Heading(val level: Int, val text: String) : MdBlock()
    data class Paragraph(val text: String) : MdBlock()
    data class BulletList(val items: List<String>) : MdBlock()
    data class OrderedList(val items: List<String>) : MdBlock()
    data class Blockquote(val text: String) : MdBlock()
    data class Table(val headers: List<String>, val rows: List<List<String>>) : MdBlock()
    data object HorizontalRule : MdBlock()
}

// ─── Parser ───────────────────────────────────────────────────────────────────

private fun parseMarkdownBlocks(markdown: String): List<MdBlock> {
    val result = mutableListOf<MdBlock>()
    val lines = markdown.lines()
    var i = 0

    while (i < lines.size) {
        val line = lines[i].trimEnd()

        // Blank line — skip
        if (line.isBlank()) { i++; continue }

        // Horizontal rule: --- or *** or ___
        if (line.matches(Regex("^[-*_]{3,}$"))) {
            result.add(MdBlock.HorizontalRule)
            i++
            continue
        }

        // Heading: # / ## / ###
        val headingMatch = Regex("^(#{1,3})\\s+(.+)").matchEntire(line)
        if (headingMatch != null) {
            val level = headingMatch.groupValues[1].length
            val text = headingMatch.groupValues[2].trim()
            result.add(MdBlock.Heading(level, text))
            i++
            continue
        }

        // Table: starts with |
        if (line.startsWith("|") && i + 1 < lines.size && lines[i + 1].trim().matches(Regex("^\\|?\\s*:?-+:?\\s*(\\|\\s*:?-+:?\\s*)*\\|?\\s*$"))) {
            val headers = line.split("|").map { it.trim() }.filter { it.isNotEmpty() }
            i += 2 // skip header and separator
            val rows = mutableListOf<List<String>>()
            while (i < lines.size && lines[i].trim().startsWith("|")) {
                val cells = lines[i].split("|").map { it.trim() }.filter { it.isNotEmpty() }
                rows.add(cells)
                i++
            }
            result.add(MdBlock.Table(headers, rows))
            continue
        }

        // Blockquote: >
        if (line.startsWith(">")) {
            val quoteLines = mutableListOf<String>()
            while (i < lines.size && (lines[i].trim().startsWith(">") || (lines[i].isNotBlank() && quoteLines.isNotEmpty() && !lines[i].trim().startsWith("#")))) {
                quoteLines.add(lines[i].removePrefix(">").trim())
                i++
            }
            result.add(MdBlock.Blockquote(quoteLines.joinToString(" ").trim()))
            continue
        }

        // Bullet list: - or *
        if (line.trimStart().startsWith("- ") || line.trimStart().startsWith("* ")) {
            val items = mutableListOf<String>()
            while (i < lines.size && (lines[i].trim().startsWith("- ") || lines[i].trim().startsWith("* ") || (lines[i].isNotBlank() && lines[i].startsWith("  ")))) {
                val itemLine = lines[i].trim()
                if (itemLine.startsWith("- ") || itemLine.startsWith("* ")) {
                    items.add(itemLine.removePrefix("- ").removePrefix("* ").trim())
                } else if (items.isNotEmpty()) {
                    items[items.lastIndex] = items.last() + " " + itemLine.trim()
                }
                i++
            }
            result.add(MdBlock.BulletList(items))
            continue
        }

        // Ordered list: 1. 2. etc
        if (line.trimStart().matches(Regex("^\\d+\\.\\s.+"))) {
            val items = mutableListOf<String>()
            while (i < lines.size && (lines[i].trim().matches(Regex("^\\d+\\.\\s.+")) || (lines[i].isNotBlank() && lines[i].startsWith("  ")))) {
                val itemLine = lines[i].trim()
                if (itemLine.matches(Regex("^\\d+\\.\\s.+"))) {
                    items.add(itemLine.replaceFirst(Regex("^\\d+\\.\\s"), "").trim())
                } else if (items.isNotEmpty()) {
                    items[items.lastIndex] = items.last() + " " + itemLine.trim()
                }
                i++
            }
            result.add(MdBlock.OrderedList(items))
            continue
        }

        // Plain paragraph — collect consecutive non-blank lines
        val paraLines = mutableListOf<String>()
        while (i < lines.size && lines[i].isNotBlank() && !lines[i].trim().startsWith("#") && !lines[i].trim().startsWith(">") && !lines[i].trim().startsWith("|") && !lines[i].trim().matches(Regex("^[-*_]{3,}$"))) {
            paraLines.add(lines[i].trim())
            i++
        }
        if (paraLines.isNotEmpty()) {
            result.add(MdBlock.Paragraph(paraLines.joinToString(" ")))
        }
    }

    return result
}

// ─── Inline Parser ────────────────────────────────────────────────────────────

private fun parseInline(text: String): AnnotatedString {
    return buildAnnotatedString {
        var i = 0
        while (i < text.length) {
            when {
                text.startsWith("**", i) -> {
                    val end = text.indexOf("**", i + 2)
                    if (end > i) {
                        withStyle(SpanStyle(fontWeight = FontWeight.Bold, color = ZfZinc200)) {
                            append(text.substring(i + 2, end))
                        }
                        i = end + 2
                    } else {
                        append(text[i]); i++
                    }
                }
                text.startsWith("`", i) -> {
                    val end = text.indexOf("`", i + 1)
                    if (end > i) {
                        withStyle(SpanStyle(fontFamily = FontFamily.Monospace, color = ZfTeal, fontSize = 13.sp, background = ZfZinc900.hashCode().toLong().toInt().let { ZfZinc900 })) {
                            append(text.substring(i + 1, end))
                        }
                        i = end + 1
                    } else {
                        append(text[i]); i++
                    }
                }
                text.startsWith("*", i) && !text.startsWith("**", i) -> {
                    val end = text.indexOf("*", i + 1)
                    if (end > i) {
                        withStyle(SpanStyle(fontStyle = FontStyle.Italic)) {
                            append(text.substring(i + 1, end))
                        }
                        i = end + 1
                    } else {
                        append(text[i]); i++
                    }
                }
                else -> {
                    append(text[i]); i++
                }
            }
        }
    }
}
