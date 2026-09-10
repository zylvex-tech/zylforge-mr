package com.zylvex.zylforgetutorial.ui.screens

import androidx.compose.ui.graphics.vector.ImageVector

data class TutorialStep(
    val index: Int,
    val title: String,
    val description: String,
    val icon: ImageVector,
    val helpDoc: String? = null,
    val details: List<String>,
)
