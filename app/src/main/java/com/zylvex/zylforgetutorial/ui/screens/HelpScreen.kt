package com.zylvex.zylforgetutorial.ui.screens

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import com.zylvex.zylforgetutorial.ui.components.MarkdownText
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc950
import java.io.BufferedReader

/**
 * Renders a bundled Markdown help document from assets/docs/<path>.md.
 *
 * The "Learn more" affordances across the app navigate here with a doc path
 * such as "geometry-basics". Documents are the real engineering documentation
 * shipped with the desktop product, copied into app assets — no network needed.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HelpScreen(docPath: String, onNavigateBack: () -> Unit) {
    val context = LocalContext.current
    val markdown = remember(docPath) {
        runCatching {
            context.assets.open("docs/$docPath.md").use { stream ->
                BufferedReader(stream.reader()).readText()
            }
        }.getOrDefault("# Document not found\n\nThe requested help topic (`$docPath`) is not bundled in this build.")
    }

    val title = remember(docPath) {
        docPath.substringAfterLast("/").replaceFirstChar { it.uppercase() }.replace("-", " ")
    }

    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        topBar = {
            TopAppBar(
                title = { Text(title, color = MaterialTheme.colorScheme.onSurface) },
                navigationIcon = {
                    IconButton(onClick = onNavigateBack) {
                        Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back", tint = MaterialTheme.colorScheme.onSurface)
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = ZfZinc950,
                ),
            )
        },
    ) { innerPadding ->
        Box(modifier = Modifier.fillMaxSize().padding(innerPadding)) {
            Column(modifier = Modifier.fillMaxSize()) {
                MarkdownText(markdown = markdown, modifier = Modifier.fillMaxSize())
            }
        }
    }
}
