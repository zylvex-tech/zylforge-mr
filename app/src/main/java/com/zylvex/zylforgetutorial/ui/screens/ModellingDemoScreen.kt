package com.zylvex.zylforgetutorial.ui.screens

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.RotateRight
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material.icons.filled.ViewInAr
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.zylvex.zylforgetutorial.ui.components.ThreeViewport
import com.zylvex.zylforgetutorial.ui.theme.ZfGlassDark
import com.zylvex.zylforgetutorial.ui.theme.ZfTeal
import com.zylvex.zylforgetutorial.ui.theme.ZfTealDark
import com.zylvex.zylforgetutorial.ui.theme.ZfTealLight
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc200
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc400
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc500
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc700
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc800
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc900
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc950

private data class ModellingOp(val name: String, val category: String, val classification: String)

private val modellingOps = listOf(
    ModellingOp("Extrude", "Create", "GEOMETRY"),
    ModellingOp("Revolve", "Create", "GEOMETRY"),
    ModellingOp("Loft", "Create", "GEOMETRY"),
    ModellingOp("Sweep", "Create", "GEOMETRY"),
    ModellingOp("Box", "Primitive", "GEOMETRY"),
    ModellingOp("Cylinder", "Primitive", "GEOMETRY"),
    ModellingOp("Sphere", "Primitive", "GEOMETRY"),
    ModellingOp("Cone", "Primitive", "GEOMETRY"),
    ModellingOp("Torus", "Primitive", "GEOMETRY"),
    ModellingOp("Union", "Boolean", "GEOMETRY"),
    ModellingOp("Subtract", "Boolean", "GEOMETRY"),
    ModellingOp("Intersect", "Boolean", "GEOMETRY"),
    ModellingOp("Fillet", "Modify", "GEOMETRY"),
    ModellingOp("Chamfer", "Modify", "GEOMETRY"),
    ModellingOp("Shell", "Modify", "GEOMETRY"),
    ModellingOp("Draft", "Modify", "GEOMETRY"),
    ModellingOp("Mirror", "Modify", "GEOMETRY"),
    ModellingOp("Pattern", "Modify", "GEOMETRY"),
    ModellingOp("Scale", "Transform", "GEOMETRY"),
    ModellingOp("Rotate", "Transform", "GEOMETRY"),
    ModellingOp("Offset", "Transform", "GEOMETRY"),
    ModellingOp("Sew", "Heal", "GEOMETRY"),
    ModellingOp("Clean", "Heal", "GEOMETRY"),
)

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ModellingDemoScreen() {
    val infiniteTransition = rememberInfiniteTransition(label = "spin")
    val rotation by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(tween(12000, easing = LinearEasing)),
        label = "rotation",
    )

    var selectedOp by remember { mutableStateOf("Extrude") }
    var extrudeDepth by remember { mutableFloatStateOf(1f) }
    var spinning by remember { mutableStateOf(true) }
    var showGrid by remember { mutableStateOf(true) }
    var showWireframe by remember { mutableStateOf(false) }

    // Operation history
    var opHistory by remember { mutableStateOf(listOf<String>()) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(ZfZinc950, ZfGlassDark, ZfZinc950))),
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(24.dp)
                .verticalScroll(rememberScrollState()),
        ) {
            Text(
                text = "Modelling Playground",
                style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold),
                color = ZfZinc200,
            )
            Spacer(Modifier.height(4.dp))
            Text(
                text = "23 operations — all with real 3D geometry",
                style = MaterialTheme.typography.bodySmall,
                color = ZfZinc400,
            )

            Spacer(Modifier.height(20.dp))

            // Real three.js 3D preview viewport (rendered offline in a WebView)
            Card(
                shape = RoundedCornerShape(16.dp),
                colors = CardDefaults.cardColors(containerColor = ZfZinc900),
                modifier = Modifier.fillMaxWidth().height(260.dp),
            ) {
                Box(modifier = Modifier.fillMaxSize()) {
                    ThreeViewport(
                        operation = selectedOp,
                        depth = extrudeDepth.coerceIn(0.2f, 2f),
                        spinning = spinning,
                        showGrid = showGrid,
                        showWireframe = showWireframe,
                        modifier = Modifier.fillMaxSize(),
                    )

                    // Operation label overlay
                    Column(
                        modifier = Modifier.align(Alignment.BottomStart).padding(12.dp),
                    ) {
                        Text(
                            text = selectedOp,
                            style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.Bold),
                            color = ZfTeal,
                        )
                        val selectedClassification = modellingOps.find { it.name == selectedOp }?.classification ?: "SIMULATION"
                        Text(
                            text = if (selectedClassification == "GEOMETRY") "Geometry preview" else "Educational preview",
                            style = MaterialTheme.typography.labelSmall,
                            color = if (selectedClassification == "GEOMETRY") ZfTeal else ZfZinc400,
                        )
                    }
                }
            }

            Spacer(Modifier.height(12.dp))

            // Viewport controls row
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Depth", style = MaterialTheme.typography.labelMedium, color = ZfZinc400)
                Spacer(Modifier.width(8.dp))
                IconButton(
                    onClick = { extrudeDepth = (extrudeDepth - 0.2f).coerceAtLeast(0.2f) },
                    colors = IconButtonDefaults.iconButtonColors(contentColor = ZfZinc400),
                ) { Icon(Icons.Filled.Remove, "Decrease", modifier = Modifier.size(18.dp)) }
                Text(
                    text = "%.1f".format(extrudeDepth),
                    style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Bold),
                    color = ZfTeal,
                )
                IconButton(
                    onClick = { extrudeDepth = (extrudeDepth + 0.2f).coerceAtMost(2f) },
                    colors = IconButtonDefaults.iconButtonColors(contentColor = ZfZinc400),
                ) { Icon(Icons.Filled.Add, "Increase", modifier = Modifier.size(18.dp)) }
                Spacer(Modifier.weight(1f))
                IconButton(
                    onClick = { spinning = !spinning },
                    colors = IconButtonDefaults.iconButtonColors(contentColor = if (spinning) ZfTeal else ZfZinc700),
                ) { Icon(Icons.AutoMirrored.Filled.RotateRight, null, modifier = Modifier.size(16.dp)) }
                Text(if (spinning) " auto-rotating" else " paused", style = MaterialTheme.typography.labelSmall, color = ZfZinc700)
            }

            // Grid & wireframe toggles
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                FilterChip(
                    selected = showGrid,
                    onClick = { showGrid = !showGrid },
                    label = { Text("Grid", fontSize = 11.sp) },
                    colors = FilterChipDefaults.filterChipColors(
                        selectedContainerColor = ZfTeal.copy(alpha = 0.2f),
                        selectedLabelColor = ZfTeal,
                        containerColor = ZfZinc800.copy(alpha = 0.4f),
                        labelColor = ZfZinc500,
                    ),
                    border = FilterChipDefaults.filterChipBorder(
                        borderColor = ZfZinc700, selectedBorderColor = ZfTeal,
                        enabled = true, selected = showGrid,
                    ),
                )
                FilterChip(
                    selected = showWireframe,
                    onClick = { showWireframe = !showWireframe },
                    label = { Text("Wireframe", fontSize = 11.sp) },
                    colors = FilterChipDefaults.filterChipColors(
                        selectedContainerColor = ZfTeal.copy(alpha = 0.2f),
                        selectedLabelColor = ZfTeal,
                        containerColor = ZfZinc800.copy(alpha = 0.4f),
                        labelColor = ZfZinc500,
                    ),
                    border = FilterChipDefaults.filterChipBorder(
                        borderColor = ZfZinc700, selectedBorderColor = ZfTeal,
                        enabled = true, selected = showWireframe,
                    ),
                )
                Spacer(Modifier.weight(1f))
                if (opHistory.isNotEmpty()) {
                    TextButton(onClick = { opHistory = emptyList() }) {
                        Text("Clear history", fontSize = 11.sp, color = ZfZinc500)
                    }
                }
            }

            Spacer(Modifier.height(12.dp))

            // Operation history
            if (opHistory.isNotEmpty()) {
                Card(
                    shape = RoundedCornerShape(10.dp),
                    colors = CardDefaults.cardColors(containerColor = ZfZinc800.copy(alpha = 0.4f)),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Text("History", color = ZfZinc400, fontSize = 11.sp, fontWeight = FontWeight.SemiBold)
                        Spacer(Modifier.height(4.dp))
                        opHistory.takeLast(5).reversed().forEachIndexed { i, op ->
                            Text(
                                text = "${opHistory.size - i}. $op",
                                color = if (i == 0) ZfTeal else ZfZinc500,
                                fontSize = 12.sp,
                                fontWeight = if (i == 0) FontWeight.Medium else FontWeight.Normal,
                            )
                        }
                    }
                }
                Spacer(Modifier.height(12.dp))
            }

            Spacer(Modifier.height(12.dp))

            // All operations are real geometry now
            Card(
                shape = RoundedCornerShape(8.dp),
                colors = CardDefaults.cardColors(containerColor = ZfTeal.copy(alpha = 0.08f)),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text(
                    text = "All 23 operations render real 3D geometry in the viewport. Touch to orbit, pinch to zoom.",
                    style = MaterialTheme.typography.bodySmall,
                    color = ZfTeal,
                    modifier = Modifier.padding(12.dp),
                )
            }

            Spacer(Modifier.height(20.dp))
            Text(
                text = "Operations",
                style = MaterialTheme.typography.titleMedium.copy(fontWeight = FontWeight.SemiBold),
                color = ZfZinc200,
            )
            Spacer(Modifier.height(8.dp))

            val categories = modellingOps.groupBy { it.category }
            categories.forEach { (category, ops) ->
                Text(
                    text = category,
                    style = MaterialTheme.typography.labelSmall,
                    color = ZfZinc700,
                    modifier = Modifier.padding(top = 8.dp, bottom = 4.dp),
                )
                FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    ops.forEach { op ->
                        val isGeometry = op.classification == "GEOMETRY"
                        FilterChip(
                            selected = selectedOp == op.name,
                            onClick = { selectedOp = op.name; opHistory = opHistory + op.name },
                            label = {
                                Text(
                                    op.name + if (!isGeometry) " *" else "",
                                    fontSize = 12.sp,
                                )
                            },
                            leadingIcon = if (selectedOp == op.name) {
                                { Icon(Icons.Filled.CheckCircle, null, modifier = Modifier.size(14.dp)) }
                            } else null,
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = ZfTeal.copy(alpha = 0.2f),
                                selectedLabelColor = ZfTeal,
                                selectedLeadingIconColor = ZfTeal,
                                containerColor = if (isGeometry) ZfZinc800 else ZfZinc800.copy(alpha = 0.6f),
                                labelColor = if (isGeometry) ZfZinc400 else ZfZinc700,
                            ),
                            border = FilterChipDefaults.filterChipBorder(
                                borderColor = if (isGeometry) ZfZinc700 else ZfZinc800,
                                selectedBorderColor = ZfTeal,
                                enabled = true,
                                selected = selectedOp == op.name,
                            ),
                        )
                    }
                }
            }

            Spacer(Modifier.height(8.dp))
            Text(
                text = "Touch the 3D viewport to orbit · Pinch to zoom · All operations produce real geometry",
                style = MaterialTheme.typography.labelSmall,
                color = ZfZinc700,
            )

            Spacer(Modifier.height(24.dp))
        }
    }
}
