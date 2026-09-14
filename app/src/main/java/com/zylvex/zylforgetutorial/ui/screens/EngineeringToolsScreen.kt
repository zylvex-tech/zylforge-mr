package com.zylvex.zylforgetutorial.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.zylvex.zylforgetutorial.ui.theme.*
import kotlin.math.PI
import kotlin.math.pow
import kotlin.math.sqrt

// ─── Calculator Data Model ─────────────────────────────────────────────────────

data class Calculator(
    val id: String,
    val name: String,
    val description: String,
    val icon: ImageVector,
    val category: String,
    val formula: String,
)

private val calculators = listOf(
    Calculator("beam-deflection", "Beam Deflection", "Calculate deflection for cantilever and simply supported beams", Icons.Filled.Straighten, "Structural", "δ = FL³/3EI"),
    Calculator("stress", "Stress Calculator", "Normal stress σ = F/A and shear stress τ = VQ/It", Icons.Filled.TrendingUp, "Structural", "σ = F/A"),
    Calculator("safety-factor", "Factor of Safety", "Safety factor from yield strength and applied stress", Icons.Filled.Shield, "Structural", "SF = σy/σa"),
    Calculator("thermal-expansion", "Thermal Expansion", "Linear thermal expansion ΔL = αLΔT", Icons.Filled.Thermostat, "Thermal", "ΔL = αLΔT"),
    Calculator("unit-converter", "Unit Converter", "Convert between mm/in, MPa/ksi, GPa/Msi, °C/°F", Icons.Filled.SwapHoriz, "General", "Various"),
    Calculator("bolt-torque", "Bolt Torque", "Torque from bolt diameter, proof load, and friction factor", Icons.Filled.Tune, "Fasteners", "T = K×D×F"),
    Calculator("gear-ratio", "Gear Ratio", "Output speed and torque from gear tooth counts", Icons.Filled.Settings, "Mechanical", "ω₂/ω₁ = N₁/N₂"),
    Calculator("pressure-vessel", "Pressure Vessel", "Hoop and longitudinal stress in thin-walled vessels", Icons.Filled.Circle, "Pressure", "σh = pr/t"),
    Calculator("section-properties", "Section Properties", "Moment of inertia and section modulus for common shapes", Icons.Filled.GridOn, "Structural", "I = bh³/12"),
    Calculator("pipe-flow", "Pipe Flow", "Reynolds number and pressure drop in pipes", Icons.Filled.Water, "Fluids", "Re = ρvD/μ"),
)

// ─── Main Screen ───────────────────────────────────────────────────────────────

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun EngineeringToolsScreen(onBack: () -> Unit) {
    var selectedCalculator by remember { mutableStateOf<Calculator?>(null) }
    var searchQuery by rememberSaveable { mutableStateOf("") }

    val filtered = calculators.filter {
        searchQuery.isBlank() || it.name.contains(searchQuery, true) || it.category.contains(searchQuery, true)
    }
    val categories = calculators.map { it.category }.distinct()

    Box(modifier = Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(ZfZinc950, ZfZinc900, ZfZinc950)))) {
        AnimatedVisibility(visible = selectedCalculator != null, enter = fadeIn(), exit = fadeOut()) {
            selectedCalculator?.let { calc ->
                CalculatorDetailScreen(calc, onBack = { selectedCalculator = null })
            }
        }

        if (selectedCalculator == null) {
            Column(modifier = Modifier.fillMaxSize()) {
                TopAppBar(
                    title = {
                        Column {
                            Text("Engineering Tools", color = ZfZinc100, fontWeight = FontWeight.Bold)
                            Text("${calculators.size} calculators", color = ZfZinc500, fontSize = 12.sp)
                        }
                    },
                    navigationIcon = {
                        IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back", tint = ZfTeal) }
                    },
                    colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.Transparent),
                )

                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    placeholder = { Text("Search calculators...", color = ZfZinc500) },
                    leadingIcon = { Icon(Icons.Filled.Search, null, tint = ZfZinc500) },
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp),
                    shape = RoundedCornerShape(16.dp),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = ZfTeal, unfocusedBorderColor = ZfZinc700,
                        focusedContainerColor = ZfZinc800.copy(alpha = 0.5f), unfocusedContainerColor = ZfZinc800.copy(alpha = 0.3f),
                        cursorColor = ZfTeal, focusedTextColor = ZfZinc100, unfocusedTextColor = ZfZinc200,
                    ),
                    singleLine = true,
                )

                LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    categories.forEach { cat ->
                        val catCalcs = filtered.filter { it.category == cat }
                        if (catCalcs.isNotEmpty()) {
                            item {
                                Text(cat, color = ZfTeal, fontSize = 13.sp, fontWeight = FontWeight.SemiBold,
                                    modifier = Modifier.padding(top = 8.dp, bottom = 4.dp))
                            }
                            items(catCalcs) { calc ->
                                CalculatorCard(calc, onClick = { selectedCalculator = calc })
                            }
                        }
                    }
                    item { Spacer(Modifier.height(80.dp)) }
                }
            }
        }
    }
}

@Composable
private fun CalculatorCard(calc: Calculator, onClick: () -> Unit) {
    Card(
        modifier = Modifier.fillMaxWidth().clickable { onClick() },
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = ZfZinc800.copy(alpha = 0.5f)),
    ) {
        Row(modifier = Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(48.dp).background(ZfTeal.copy(alpha = 0.1f), RoundedCornerShape(12.dp)),
                contentAlignment = Alignment.Center,
            ) {
                Icon(calc.icon, null, tint = ZfTeal, modifier = Modifier.size(24.dp))
            }
            Spacer(Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(calc.name, color = ZfZinc100, fontWeight = FontWeight.SemiBold)
                Text(calc.description, color = ZfZinc400, fontSize = 12.sp, maxLines = 2)
                Spacer(Modifier.height(4.dp))
                Text(calc.formula, color = ZfTeal, fontSize = 11.sp, fontFamily = androidx.compose.ui.text.font.FontFamily.Monospace)
            }
            Icon(Icons.Filled.ChevronRight, null, tint = ZfZinc600)
        }
    }
}

// ─── Calculator Detail Screen ──────────────────────────────────────────────────

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun CalculatorDetailScreen(calc: Calculator, onBack: () -> Unit) {
    Column(modifier = Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(ZfZinc950, ZfZinc900))).statusBarsPadding()) {
        TopAppBar(
            title = { Text(calc.name, color = ZfZinc100) },
            navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back", tint = ZfTeal) } },
            colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.Transparent),
        )

        LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            item { FormulaCard(calc) }
            item {
                when (calc.id) {
                    "beam-deflection" -> BeamDeflectionCalc()
                    "stress" -> StressCalc()
                    "safety-factor" -> SafetyFactorCalc()
                    "thermal-expansion" -> ThermalExpansionCalc()
                    "unit-converter" -> UnitConverterCalc()
                    "bolt-torque" -> BoltTorqueCalc()
                    "gear-ratio" -> GearRatioCalc()
                    "pressure-vessel" -> PressureVesselCalc()
                    "section-properties" -> SectionPropertiesCalc()
                    "pipe-flow" -> PipeFlowCalc()
                }
            }
            item { Spacer(Modifier.height(32.dp)) }
        }
    }
}

@Composable
private fun FormulaCard(calc: Calculator) {
    Card(shape = RoundedCornerShape(12.dp), colors = CardDefaults.cardColors(containerColor = ZfTeal.copy(alpha = 0.08f))) {
        Column(modifier = Modifier.padding(16.dp)) {
            Text("Formula", color = ZfTeal, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
            Spacer(Modifier.height(4.dp))
            Text(calc.formula, color = ZfZinc100, fontSize = 18.sp, fontFamily = androidx.compose.ui.text.font.FontFamily.Monospace)
            Spacer(Modifier.height(4.dp))
            Text(calc.description, color = ZfZinc400, fontSize = 12.sp)
        }
    }
}

// ─── Reusable Input/Output Components ──────────────────────────────────────────

@Composable
private fun CalcInput(label: String, value: String, onValueChange: (String) -> Unit, unit: String = "") {
    OutlinedTextField(
        value = value,
        onValueChange = onValueChange,
        label = { Text(label, color = ZfZinc400) },
        suffix = { if (unit.isNotBlank()) Text(unit, color = ZfZinc500, fontSize = 12.sp) },
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(12.dp),
        colors = OutlinedTextFieldDefaults.colors(
            focusedBorderColor = ZfTeal, unfocusedBorderColor = ZfZinc700,
            focusedContainerColor = ZfZinc800.copy(alpha = 0.3f), unfocusedContainerColor = ZfZinc800.copy(alpha = 0.2f),
            cursorColor = ZfTeal, focusedTextColor = ZfZinc100, unfocusedTextColor = ZfZinc200,
        ),
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
        singleLine = true,
    )
}

@Composable
private fun CalcResult(label: String, value: String, unit: String) {
    Card(shape = RoundedCornerShape(12.dp), colors = CardDefaults.cardColors(containerColor = ZfZinc800.copy(alpha = 0.4f))) {
        Row(modifier = Modifier.fillMaxWidth().padding(16.dp), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
            Text(label, color = ZfZinc400)
            Column(horizontalAlignment = Alignment.End) {
                Text(value, color = ZfTeal, fontWeight = FontWeight.Bold, fontSize = 20.sp)
                Text(unit, color = ZfZinc500, fontSize = 11.sp)
            }
        }
    }
}

// ─── Individual Calculators ────────────────────────────────────────────────────

@Composable
private fun BeamDeflectionCalc() {
    var force by remember { mutableStateOf("") }
    var length by remember { mutableStateOf("") }
    var eMod by remember { mutableStateOf("210") }
    var inertia by remember { mutableStateOf("") }
    var result by remember { mutableStateOf<String?>(null) }

    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text("Cantilever Beam (point load at free end)", color = ZfZinc200, fontWeight = FontWeight.SemiBold)
        CalcInput("Force (F)", force, { force = it }, "N")
        CalcInput("Length (L)", length, { length = it }, "mm")
        CalcInput("Young's Modulus (E)", eMod, { eMod = it }, "GPa")
        CalcInput("Moment of Inertia (I)", inertia, { inertia = it }, "mm⁴")
        Button(
            onClick = {
                val f = force.toDoubleOrNull() ?: return@Button
                val l = length.toDoubleOrNull() ?: return@Button
                val e = (eMod.toDoubleOrNull() ?: return@Button) * 1000  // GPa → MPa
                val i = inertia.toDoubleOrNull() ?: return@Button
                val delta = (f * l.pow(3)) / (3 * e * i)
                result = "%.4f".format(delta)
            },
            colors = ButtonDefaults.buttonColors(containerColor = ZfTeal),
            modifier = Modifier.fillMaxWidth(),
        ) { Text("Calculate", color = ZfZinc950) }
        result?.let { CalcResult("Deflection (δ)", it, "mm") }
    }
}

@Composable
private fun StressCalc() {
    var force by remember { mutableStateOf("") }
    var area by remember { mutableStateOf("") }
    var result by remember { mutableStateOf<String?>(null) }

    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text("Normal Stress", color = ZfZinc200, fontWeight = FontWeight.SemiBold)
        CalcInput("Force (F)", force, { force = it }, "N")
        CalcInput("Cross-sectional Area (A)", area, { area = it }, "mm²")
        Button(
            onClick = {
                val f = force.toDoubleOrNull() ?: return@Button
                val a = area.toDoubleOrNull() ?: return@Button
                result = "%.2f".format(f / a)
            },
            colors = ButtonDefaults.buttonColors(containerColor = ZfTeal),
            modifier = Modifier.fillMaxWidth(),
        ) { Text("Calculate", color = ZfZinc950) }
        result?.let { CalcResult("Stress (σ)", it, "MPa") }
    }
}

@Composable
private fun SafetyFactorCalc() {
    var yieldStr by remember { mutableStateOf("") }
    var appliedStr by remember { mutableStateOf("") }
    var result by remember { mutableStateOf<String?>(null) }

    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CalcInput("Yield Strength (σy)", yieldStr, { yieldStr = it }, "MPa")
        CalcInput("Applied Stress (σa)", appliedStr, { appliedStr = it }, "MPa")
        Button(
            onClick = {
                val sy = yieldStr.toDoubleOrNull() ?: return@Button
                val sa = appliedStr.toDoubleOrNull() ?: return@Button
                if (sa > 0) result = "%.2f".format(sy / sa)
            },
            colors = ButtonDefaults.buttonColors(containerColor = ZfTeal),
            modifier = Modifier.fillMaxWidth(),
        ) { Text("Calculate", color = ZfZinc950) }
        result?.let {
            val sf = it.toDoubleOrNull() ?: 0.0
            val status = when {
                sf >= 2.0 -> "✅ Safe (SF ≥ 2.0)"
                sf >= 1.5 -> "⚠️ Marginal (1.5–2.0)"
                sf >= 1.0 -> "⚠️ Risky (1.0–1.5)"
                else -> "❌ FAIL (SF < 1.0)"
            }
            CalcResult("Factor of Safety", it, status)
        }
    }
}

@Composable
private fun ThermalExpansionCalc() {
    var alpha by remember { mutableStateOf("12") }
    var length by remember { mutableStateOf("") }
    var deltaT by remember { mutableStateOf("") }
    var result by remember { mutableStateOf<String?>(null) }

    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CalcInput("Coefficient (α)", alpha, { alpha = it }, "×10⁻⁶ /°C")
        CalcInput("Original Length (L)", length, { length = it }, "mm")
        CalcInput("Temperature Change (ΔT)", deltaT, { deltaT = it }, "°C")
        Button(
            onClick = {
                val a = (alpha.toDoubleOrNull() ?: return@Button) * 1e-6
                val l = length.toDoubleOrNull() ?: return@Button
                val dt = deltaT.toDoubleOrNull() ?: return@Button
                result = "%.4f".format(a * l * dt)
            },
            colors = ButtonDefaults.buttonColors(containerColor = ZfTeal),
            modifier = Modifier.fillMaxWidth(),
        ) { Text("Calculate", color = ZfZinc950) }
        result?.let { CalcResult("Elongation (ΔL)", it, "mm") }
    }
}

@Composable
private fun UnitConverterCalc() {
    var inputValue by remember { mutableStateOf("") }
    var fromUnit by remember { mutableStateOf("mm") }
    var result by remember { mutableStateOf<String?>(null) }

    val conversions = mapOf(
        "mm → in" to { v: Double -> v / 25.4 },
        "in → mm" to { v: Double -> v * 25.4 },
        "MPa → ksi" to { v: Double -> v / 6.895 },
        "ksi → MPa" to { v: Double -> v * 6.895 },
        "GPa → Msi" to { v: Double -> v / 6.895 },
        "°C → °F" to { v: Double -> v * 9.0 / 5.0 + 32 },
        "°F → °C" to { v: Double -> (v - 32) * 5.0 / 9.0 },
        "kg/m³ → lb/ft³" to { v: Double -> v * 0.06243 },
        "N → lbf" to { v: Double -> v * 0.2248 },
        "N·m → lbf·ft" to { v: Double -> v * 0.7376 },
    )

    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CalcInput("Value", inputValue, { inputValue = it })
        Text("Select conversion:", color = ZfZinc400, fontSize = 12.sp)
        conversions.keys.chunked(2).forEach { row ->
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.fillMaxWidth()) {
                row.forEach { label ->
                    FilterChip(
                        selected = fromUnit == label,
                        onClick = { fromUnit = label },
                        label = { Text(label, fontSize = 11.sp) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = ZfTeal.copy(alpha = 0.2f), selectedLabelColor = ZfTeal,
                            containerColor = ZfZinc800.copy(alpha = 0.4f), labelColor = ZfZinc400,
                        ),
                        border = FilterChipDefaults.filterChipBorder(borderColor = ZfZinc700, selectedBorderColor = ZfTeal, enabled = true, selected = fromUnit == label),
                        modifier = Modifier.weight(1f),
                    )
                }
            }
        }
        Button(
            onClick = {
                val v = inputValue.toDoubleOrNull() ?: return@Button
                val conv = conversions[fromUnit] ?: return@Button
                result = "%.4f".format(conv(v))
            },
            colors = ButtonDefaults.buttonColors(containerColor = ZfTeal),
            modifier = Modifier.fillMaxWidth(),
        ) { Text("Convert", color = ZfZinc950) }
        result?.let { CalcResult("Result", it, fromUnit.split("→").last().trim()) }
    }
}

@Composable
private fun BoltTorqueCalc() {
    var diameter by remember { mutableStateOf("") }
    var proofLoad by remember { mutableStateOf("") }
    var kFactor by remember { mutableStateOf("0.2") }
    var result by remember { mutableStateOf<String?>(null) }

    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CalcInput("Bolt Diameter (D)", diameter, { diameter = it }, "mm")
        ClampInput("Proof Load (F)", proofLoad, { proofLoad = it }, "N")
        CalcInput("Friction Factor (K)", kFactor, { kFactor = it }, "(0.15–0.25)")
        Button(
            onClick = {
                val d = diameter.toDoubleOrNull() ?: return@Button
                val f = proofLoad.toDoubleOrNull() ?: return@Button
                val k = kFactor.toDoubleOrNull() ?: return@Button
                result = "%.1f".format(k * d * f / 1000)
            },
            colors = ButtonDefaults.buttonColors(containerColor = ZfTeal),
            modifier = Modifier.fillMaxWidth(),
        ) { Text("Calculate", color = ZfZinc950) }
        result?.let { CalcResult("Torque (T)", it, "N·m") }
    }
}

@Composable
private fun ClampInput(label: String, value: String, onValueChange: (String) -> Unit, unit: String) {
    CalcInput(label, value, onValueChange, unit)
}

@Composable
private fun GearRatioCalc() {
    var driverTeeth by remember { mutableStateOf("") }
    var drivenTeeth by remember { mutableStateOf("") }
    var inputRpm by remember { mutableStateOf("") }
    var result by remember { mutableStateOf<Pair<String, String>?>(null) }

    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        CalcInput("Driver Teeth (N₁)", driverTeeth, { driverTeeth = it })
        CalcInput("Driven Teeth (N₂)", drivenTeeth, { drivenTeeth = it })
        CalcInput("Input RPM (ω₁)", inputRpm, { inputRpm = it }, "RPM")
        Button(
            onClick = {
                val n1 = driverTeeth.toDoubleOrNull() ?: return@Button
                val n2 = drivenTeeth.toDoubleOrNull() ?: return@Button
                val rpm = inputRpm.toDoubleOrNull() ?: return@Button
                val ratio = n2 / n1
                val outputRpm = rpm / ratio
                result = Pair("%.2f".format(ratio), "%.1f".format(outputRpm))
            },
            colors = ButtonDefaults.buttonColors(containerColor = ZfTeal),
            modifier = Modifier.fillMaxWidth(),
        ) { Text("Calculate", color = ZfZinc950) }
        result?.let { (ratio, rpm) ->
            CalcResult("Gear Ratio", ratio, "N₂/N₁")
            Spacer(Modifier.height(8.dp))
            CalcResult("Output RPM", rpm, "RPM")
        }
    }
}

@Composable
private fun PressureVesselCalc() {
    var pressure by remember { mutableStateOf("") }
    var radius by remember { mutableStateOf("") }
    var thickness by remember { mutableStateOf("") }
    var result by remember { mutableStateOf<Pair<String, String>?>(null) }

    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text("Thin-walled cylinder", color = ZfZinc200, fontWeight = FontWeight.SemiBold)
        CalcInput("Internal Pressure (p)", pressure, { pressure = it }, "MPa")
        CalcInput("Inner Radius (r)", radius, { radius = it }, "mm")
        CalcInput("Wall Thickness (t)", thickness, { thickness = it }, "mm")
        Button(
            onClick = {
                val p = pressure.toDoubleOrNull() ?: return@Button
                val r = radius.toDoubleOrNull() ?: return@Button
                val t = thickness.toDoubleOrNull() ?: return@Button
                val hoop = p * r / t
                val long = p * r / (2 * t)
                result = Pair("%.2f".format(hoop), "%.2f".format(long))
            },
            colors = ButtonDefaults.buttonColors(containerColor = ZfTeal),
            modifier = Modifier.fillMaxWidth(),
        ) { Text("Calculate", color = ZfZinc950) }
        result?.let { (hoop, lon) ->
            CalcResult("Hoop Stress (σh)", hoop, "MPa")
            Spacer(Modifier.height(8.dp))
            CalcResult("Longitudinal Stress (σl)", lon, "MPa")
        }
    }
}

@Composable
private fun SectionPropertiesCalc() {
    var width by remember { mutableStateOf("") }
    var height by remember { mutableStateOf("") }
    var result by remember { mutableStateOf<Pair<String, String>?>(null) }

    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text("Rectangular cross-section", color = ZfZinc200, fontWeight = FontWeight.SemiBold)
        CalcInput("Width (b)", width, { width = it }, "mm")
        CalcInput("Height (h)", height, { height = it }, "mm")
        Button(
            onClick = {
                val b = width.toDoubleOrNull() ?: return@Button
                val h = height.toDoubleOrNull() ?: return@Button
                val i = b * h.pow(3) / 12
                val s = b * h.pow(2) / 6
                result = Pair("%.2f".format(i), "%.2f".format(s))
            },
            colors = ButtonDefaults.buttonColors(containerColor = ZfTeal),
            modifier = Modifier.fillMaxWidth(),
        ) { Text("Calculate", color = ZfZinc950) }
        result?.let { (i, s) ->
            CalcResult("Moment of Inertia (I)", i, "mm⁴")
            Spacer(Modifier.height(8.dp))
            CalcResult("Section Modulus (S)", s, "mm³")
        }
    }
}

@Composable
private fun PipeFlowCalc() {
    var density by remember { mutableStateOf("1000") }
    var velocity by remember { mutableStateOf("") }
    var diameter by remember { mutableStateOf("") }
    var viscosity by remember { mutableStateOf("0.001") }
    var result by remember { mutableStateOf<String?>(null) }

    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Text("Reynolds Number", color = ZfZinc200, fontWeight = FontWeight.SemiBold)
        CalcInput("Fluid Density (ρ)", density, { density = it }, "kg/m³")
        CalcInput("Flow Velocity (v)", velocity, { velocity = it }, "m/s")
        CalcInput("Pipe Diameter (D)", diameter, { diameter = it }, "mm")
        CalcInput("Dynamic Viscosity (μ)", viscosity, { viscosity = it }, "Pa·s")
        Button(
            onClick = {
                val rho = density.toDoubleOrNull() ?: return@Button
                val v = velocity.toDoubleOrNull() ?: return@Button
                val d = (diameter.toDoubleOrNull() ?: return@Button) / 1000  // mm → m
                val mu = viscosity.toDoubleOrNull() ?: return@Button
                val re = rho * v * d / mu
                val flowType = when {
                    re < 2300 -> "Laminar"
                    re < 4000 -> "Transitional"
                    else -> "Turbulent"
                }
                result = "%.0f ($flowType)".format(re)
            },
            colors = ButtonDefaults.buttonColors(containerColor = ZfTeal),
            modifier = Modifier.fillMaxWidth(),
        ) { Text("Calculate", color = ZfZinc950) }
        result?.let { CalcResult("Reynolds Number (Re)", it, "") }
    }
}
