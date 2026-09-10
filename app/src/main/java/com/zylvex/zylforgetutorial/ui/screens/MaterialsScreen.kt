package com.zylvex.zylforgetutorial.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Circle
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.zylvex.zylforgetutorial.ui.theme.ZfGlassDark
import com.zylvex.zylforgetutorial.ui.theme.ZfTeal
import com.zylvex.zylforgetutorial.ui.theme.ZfTealDark
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc200
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc400
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc700
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc800
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc900
import com.zylvex.zylforgetutorial.ui.theme.ZfZinc950

private data class Material(
    val name: String,
    val category: String,
    val density: Double,        // kg/m³
    val yieldStrength: Double,  // MPa
    val youngsModulus: Double,  // GPa
    val color: Color,
)

private val materials = listOf(
    Material("Structural Steel", "Steel", 7850.0, 250.0, 200.0, Color(0xFF71717A)),
    Material("Stainless 304", "Steel", 8000.0, 215.0, 193.0, Color(0xFF94A3B8)),
    Material("Stainless 316L", "Steel", 8000.0, 205.0, 193.0, Color(0xFFCBD5E1)),
    Material("Aluminium 6061-T6", "Aluminium", 2700.0, 276.0, 68.9, Color(0xFFD4D4D8)),
    Material("Aluminium 7075-T6", "Aluminium", 2810.0, 503.0, 71.7, Color(0xFFE4E4E7)),
    Material("Titanium Ti-6Al-4V", "Titanium", 4430.0, 880.0, 113.8, Color(0xFF6366F1)),
    Material("Titanium CP Grade 2", "Titanium", 4510.0, 275.0, 105.0, Color(0xFF818CF8)),
    Material("Copper C110", "Copper", 8960.0, 69.0, 117.0, Color(0xFFF97316)),
    Material("Brass C360", "Copper", 8500.0, 124.0, 97.0, Color(0xFFFBBF24)),
    Material("Inconel 718", "Superalloy", 8190.0, 1034.0, 200.0, Color(0xFFEF4444)),
    Material("Hastelloy C-276", "Superalloy", 8890.0, 355.0, 206.0, Color(0xFFF43F5E)),
    Material("Carbon Fibre (UD)", "Composite", 1600.0, 600.0, 135.0, Color(0xFF14B8A6)),
    Material("Glass Fibre (GFRP)", "Composite", 1900.0, 240.0, 15.0, Color(0xFF22D3EE)),
    Material("PEEK", "Polymer", 1300.0, 100.0, 3.6, Color(0xFFA78BFA)),
    Material("PTFE (Teflon)", "Polymer", 2150.0, 14.0, 0.5, Color(0xFFC084FC)),
)

@Composable
fun MaterialsScreen() {
    var search by remember { mutableStateOf("") }

    val filtered = materials.filter {
        search.isBlank() ||
            it.name.contains(search, ignoreCase = true) ||
            it.category.contains(search, ignoreCase = true)
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(ZfZinc950, ZfGlassDark, ZfZinc950))),
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(24.dp),
        ) {
            Text(
                text = "Materials Library",
                style = MaterialTheme.typography.headlineSmall.copy(fontWeight = FontWeight.Bold),
                color = ZfZinc200,
            )
            Spacer(Modifier.height(4.dp))
            Text(
                text = "${materials.size} materials — search by name or category",
                style = MaterialTheme.typography.bodySmall,
                color = ZfZinc400,
            )

            Spacer(Modifier.height(16.dp))

            OutlinedTextField(
                value = search,
                onValueChange = { search = it },
                placeholder = { Text("Search materials…", color = ZfZinc700) },
                leadingIcon = { Icon(Icons.Filled.Search, null, tint = ZfZinc400) },
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(12.dp),
                singleLine = true,
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = ZfTeal,
                    unfocusedBorderColor = ZfZinc700,
                    cursorColor = ZfTeal,
                    focusedTextColor = ZfZinc200,
                    unfocusedTextColor = ZfZinc200,
                ),
            )

            Spacer(Modifier.height(16.dp))

            LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                items(filtered) { mat ->
                    MaterialCard(mat)
                }
            }
        }
    }
}

@Composable
private fun MaterialCard(mat: Material) {
    Card(
        shape = RoundedCornerShape(12.dp),
        colors = CardDefaults.cardColors(containerColor = ZfZinc800.copy(alpha = 0.6f)),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(
            modifier = Modifier.padding(16.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            // Colour swatch
            Box(
                modifier = Modifier
                    .size(40.dp)
                    .clip(RoundedCornerShape(8.dp))
                    .background(mat.color),
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    Icons.Filled.Circle,
                    contentDescription = null,
                    tint = mat.color,
                    modifier = Modifier.size(20.dp),
                )
            }

            Spacer(Modifier.width(14.dp))

            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = mat.name,
                    style = MaterialTheme.typography.titleSmall.copy(fontWeight = FontWeight.SemiBold),
                    color = ZfZinc200,
                )
                Text(
                    text = mat.category,
                    style = MaterialTheme.typography.labelSmall,
                    color = ZfZinc400,
                )
            }

            Column(horizontalAlignment = Alignment.End) {
                PropertyRow("ρ", "%.0f kg/m³".format(mat.density))
                PropertyRow("σy", "%.0f MPa".format(mat.yieldStrength))
                PropertyRow("E", "%.1f GPa".format(mat.youngsModulus))
            }
        }
    }
}

@Composable
private fun PropertyRow(label: String, value: String) {
    Row {
        Text(
            text = "$label ",
            style = MaterialTheme.typography.labelSmall,
            color = ZfZinc700,
        )
        Text(
            text = value,
            style = MaterialTheme.typography.labelSmall.copy(fontWeight = FontWeight.Medium),
            color = ZfTeal,
        )
    }
}
