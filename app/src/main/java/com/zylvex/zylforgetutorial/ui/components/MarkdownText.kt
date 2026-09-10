package com.zylvex.zylforgetutorial.ui.components

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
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

/**
 * A minimal, dependency-free Markdown renderer covering the subset used by the
 * bundled ZylForge help docs:
 *  - # / ## / ### headings
 *  - - and * bullet lists
 *  - 1. ordered lists
 *  - **bold** and *italic*
 *  - `inline code`
 *  - blank-line paragraph separation
 *  - > blockquotes
 *
 * This avoids pulling in a full markdown library while still rendering the real
 * documentation files shipped in assets/docs.
 */
@Composable
fun MarkdownText(
    markdown: String,
    modifier: Modifier = Modifier,
) {
    val paragraphs: List<List<String>> = markdown.split(Regex("(?m)^\\s*$"))
        .map { it.trim('\n', ' ').lines() }
        .filter { it.isNotEmpty() && it.any { line -> line.isNotBlank() } }

    LazyColumn(modifier = modifier.padding(16.dp)) {
        items(paragraphs) { block ->
            val first = block.first().trim()
            when {
                first.startsWith("# ") -> Text(
                    text = first.removePrefix("# "),
                    style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold),
                    color = ZfTeal,
                    modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp),
                )
                first.startsWith("## ") -> Text(
                    text = first.removePrefix("## "),
                    style = MaterialTheme.typography.titleLarge.copy(fontWeight = FontWeight.Bold),
                    color = ZfZinc200,
                    modifier = Modifier.fillMaxWidth().padding(top = 12.dp, bottom = 4.dp),
                )
                first.startsWith("### ") -> Text(
                    text = first.removePrefix("### "),
                    style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.SemiBold),
                    color = ZfZinc200,
                    modifier = Modifier.fillMaxWidth().padding(top = 8.dp, bottom = 2.dp),
                )
                first.startsWith("> ") -> Text(
                    text = block.joinToString("\n") { it.removePrefix("> ").trim() },
                    style = MaterialTheme.typography.bodyMedium.copy(fontStyle = FontStyle.Italic),
                    color = ZfZinc400,
                    modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp, horizontal = 8.dp),
                )
                first.startsWith("- ") || first.startsWith("* ") -> {
                    androidx.compose.foundation.layout.Column(
                        modifier = Modifier.fillMaxWidth().padding(vertical = 2.dp),
                    ) {
                        block.forEach { line ->
                            val content = line.removePrefix("- ").removePrefix("* ").trim()
                            if (content.isBlank()) return@forEach
                            androidx.compose.foundation.layout.Row(modifier = Modifier.padding(vertical = 2.dp)) {
                                Text("• ", color = ZfTeal, style = MaterialTheme.typography.bodyMedium)
                                Text(parseInline(content), color = ZfZinc200, style = MaterialTheme.typography.bodyMedium)
                            }
                        }
                    }
                }
                first.matches(Regex("^\\d+\\. .*")) -> {
                    androidx.compose.foundation.layout.Column(
                        modifier = Modifier.fillMaxWidth().padding(vertical = 2.dp),
                    ) {
                        block.forEachIndexed { index, line ->
                            val content = line.replaceFirst(Regex("^\\d+\\. "), "").trim()
                            if (content.isBlank()) return@forEachIndexed
                            androidx.compose.foundation.layout.Row(modifier = Modifier.padding(vertical = 2.dp)) {
                                Text("${index + 1}. ", color = ZfTeal, style = MaterialTheme.typography.bodyMedium)
                                Text(parseInline(content), color = ZfZinc200, style = MaterialTheme.typography.bodyMedium)
                            }
                        }
                    }
                }
                else -> Text(
                    text = parseInline(block.joinToString(" ")),
                    style = MaterialTheme.typography.bodyMedium,
                    color = ZfZinc200,
                    modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp),
                )
            }
        }
    }
}

/**
 * Parses **bold**, *italic*, and `code` spans into an [AnnotatedString].
 */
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
                        withStyle(SpanStyle(fontFamily = FontFamily.Monospace, color = ZfTeal, fontSize = 13.sp)) {
                            append(text.substring(i + 1, end))
                        }
                        i = end + 1
                    } else {
                        append(text[i]); i++
                    }
                }
                text.startsWith("*", i) -> {
                    val end = text.indexOf("*", i + 1)
                    if (end > i && !text.startsWith("**", i)) {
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
