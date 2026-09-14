package com.zylvex.zylforgetutorial.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.zylvex.zylforgetutorial.ui.theme.*
import kotlin.random.Random

// ─── Challenge Data ───────────────────────────────────────────────────────────

data class Challenge(
    val id: String,
    val title: String,
    val description: String,
    val category: String,
    val icon: androidx.compose.ui.graphics.vector.ImageVector,
    val difficulty: String,
    val xpReward: Int,
)

data class QuizQuestion(
    val text: String,
    val options: List<String>,
    val correctIndex: Int,
    val explanation: String,
)

private val challenges = listOf(
    Challenge("beam-bending", "Beam Bending Challenge", "Calculate the maximum bending stress in a simply supported beam with a central point load.", "Structural", Icons.Filled.Straighten, "Intermediate", 50),
    Challenge("material-select", "Material Selection Puzzle", "Choose the best material for a high-temperature aerospace application.", "Materials", Icons.Filled.Layers, "Advanced", 75),
    Challenge("fea-setup", "FEA Setup Challenge", "Put the FEA simulation steps in the correct order.", "Simulation", Icons.Filled.GridOn, "Intermediate", 50),
    Challenge("gear-train", "Gear Train Design", "Calculate the gear ratio and output speed for a two-stage gear reducer.", "Mechanical", Icons.Filled.Settings, "Advanced", 75),
    Challenge("thermal-calc", "Thermal Stress Problem", "Determine if a constrained steel bar will yield when heated by 100°C.", "Thermal", Icons.Filled.Thermostat, "Intermediate", 50),
    Challenge("pressure-vessel", "Pressure Vessel Quiz", "Calculate the minimum wall thickness for a pressure vessel.", "Pressure", Icons.Filled.Circle, "Advanced", 75),
    Challenge("stress-analysis", "Stress Analysis Quiz", "Identify the type of stress in various loading scenarios.", "Structural", Icons.Filled.TrendingUp, "Beginner", 30),
    Challenge("unit-master", "Unit Conversion Speed Round", "Convert between imperial and metric units under time pressure.", "General", Icons.Filled.Speed, "Beginner", 30),
    Challenge("safety-check", "Safety Factor Assessment", "Determine if a design meets the required safety factor.", "Structural", Icons.Filled.Shield, "Intermediate", 50),
    Challenge("cam-gcode", "G-Code Challenge", "Identify the correct G-code for CNC milling operations.", "Manufacturing", Icons.Filled.Code, "Advanced", 75),
)

private val questionBank = mapOf(
    "beam-bending" to listOf(
        QuizQuestion("A simply supported beam (L=2m) has a central point load of 5000 N. The beam is steel (E=210 GPa) with a rectangular cross-section 50mm × 100mm. What is the maximum bending stress?", listOf("30 MPa", "60 MPa", "120 MPa", "150 MPa"), 1, "M = FL/4 = 5000×2/4 = 2500 N·m. I = bh³/12 = 0.05×0.1³/12 = 4.17×10⁻⁶ m⁴. σ = Mc/I = 2500×0.05/4.17×10⁻⁶ = 30 MPa for the given dimensions."),
        QuizQuestion("For the same beam, what is the maximum deflection at the centre?", listOf("0.48 mm", "0.96 mm", "1.92 mm", "3.84 mm"), 0, "δ = FL³/(48EI) = 5000×2³/(48×210×10⁹×4.17×10⁻⁶) = 0.48 mm"),
        QuizQuestion("If the beam is rotated so the 100mm side is vertical, the maximum stress:", listOf("Doubles", "Halves", "Stays the same", "Quadruples"), 1, "With h=100mm vertical, c=50mm. I = 0.05×0.1³/12. σ = Mc/I. Since c halves and I stays the same, σ halves."),
    ),
    "material-select" to listOf(
        QuizQuestion("For a turbine blade operating at 650°C, which material is most appropriate?", listOf("Aluminium 6061-T6", "Stainless Steel 304", "Inconel 718", "Titanium Ti-6Al-4V"), 2, "Inconel 718 maintains strength up to 700°C. Aluminium fails above 150°C, Stainless loses strength above 500°C, Titanium above 300°C."),
        QuizQuestion("What is the primary advantage of Ti-6Al-4V over steel in aerospace?", listOf("Higher strength", "Lower density (45% lighter)", "Better corrosion resistance", "Lower cost"), 1, "Ti-6Al-4V has 60% the density of steel with comparable strength, giving a much better strength-to-weight ratio."),
        QuizQuestion("Which property is most important for a spring material?", listOf("Yield strength", "Elastic modulus", "Fatigue strength", "Thermal conductivity"), 2, "Springs undergo millions of load cycles, so fatigue strength (endurance limit) is the critical property."),
    ),
    "fea-setup" to listOf(
        QuizQuestion("What is the correct order for setting up a structural FEA simulation?", listOf("Mesh → Material → BCs → Loads → Solve", "Material → Mesh → BCs → Loads → Solve", "BCs → Loads → Material → Mesh → Solve", "Loads → BCs → Mesh → Material → Solve"), 0, "The standard workflow: mesh the geometry, assign material, define boundary conditions, apply loads, then solve."),
        QuizQuestion("Why should you run a mesh convergence study?", listOf("To make the model look nicer", "To ensure results don't change with finer mesh", "To reduce solve time", "To satisfy the software"), 1, "Mesh convergence ensures your results are independent of mesh density — a key validation step in FEA."),
    ),
    "gear-train" to listOf(
        QuizQuestion("A gear pair has N₁=20 and N₂=60 teeth. The input speed is 1800 RPM. What is the output speed?", listOf("600 RPM", "900 RPM", "3600 RPM", "5400 RPM"), 0, "Ratio = N₂/N₁ = 60/20 = 3. Output = 1800/3 = 600 RPM."),
        QuizQuestion("If the input torque is 50 N·m, what is the output torque (ignoring losses)?", listOf("16.7 N·m", "50 N·m", "100 N·m", "150 N·m"), 3, "Torque multiplies by the gear ratio: 50 × 3 = 150 N·m. Power is conserved (T₁ω₁ = T₂ω₂)."),
    ),
    "thermal-calc" to listOf(
        QuizQuestion("A steel bar (α=12×10⁻⁶/°C, E=210 GPa, σy=250 MPa) is fully constrained and heated by 100°C. What is the thermal stress?", listOf("12 MPa", "126 MPa", "252 MPa", "2500 MPa"), 2, "σ = EαΔT = 210×10³ × 12×10⁻⁶ × 100 = 252 MPa. This exceeds yield (250 MPa) — the bar will yield."),
        QuizQuestion("What is the safety factor against yielding?", listOf("0.99 — will yield", "1.05 — marginal", "2.08 — safe", "Cannot determine"), 0, "SF = 250/252 = 0.99. The bar will yield. You'd need to reduce the temperature rise or allow some expansion."),
    ),
    "pressure-vessel" to listOf(
        QuizQuestion("A thin-walled pressure vessel (r=200mm, p=2 MPa) has allowable stress of 100 MPa. Minimum wall thickness?", listOf("2 mm", "4 mm", "8 mm", "10 mm"), 1, "t = pr/σ = 2×200/100 = 4 mm (hoop stress governs)."),
        QuizQuestion("Hoop stress in a cylinder is:", listOf("Equal to longitudinal stress", "Twice the longitudinal stress", "Half the longitudinal stress", "Zero"), 1, "σh = pr/t, σl = pr/2t. Hoop stress is always twice the longitudinal stress."),
    ),
    "stress-analysis" to listOf(
        QuizQuestion("A bar under tension develops:", listOf("Shear stress", "Normal stress", "Bending stress", "Torsional stress"), 1, "Axial tension creates normal (tensile) stress: σ = F/A."),
        QuizQuestion("A shaft under torsion develops:", listOf("Normal stress only", "Shear stress only", "Both normal and shear stress", "No stress"), 2, "Torsion creates shear stress on the cross-section and normal stress at 45° to the axis."),
        QuizQuestion("Stress concentration occurs at:", listOf("Smooth surfaces", "Holes and sharp corners", "Centre of the part", "Fixed supports only"), 1, "Geometric discontinuities (holes, notches, sharp corners) cause local stress amplification."),
    ),
    "unit-master" to listOf(
        QuizQuestion("Convert 3000 psi to MPa:", listOf("20.7 MPa", "43.5 MPa", "207 MPa", "435 MPa"), 0, "3000 / 145.038 = 20.7 MPa (1 MPa = 145.038 psi)."),
        QuizQuestion("Convert 250 GPa to Msi:", listOf("36.3 Msi", "363 Msi", "0.363 Msi", "3630 Msi"), 0, "250 / 6.895 = 36.3 Msi (1 Msi = 6.895 GPa)."),
        QuizQuestion("Convert 500°F to °C:", listOf("260°C", "288°C", "932°C", "482°C"), 0, "°C = (500-32) × 5/9 = 260°C."),
    ),
    "safety-check" to listOf(
        QuizQuestion("A bracket must support 10 kN. Material yield is 350 MPa. Required safety factor is 2.5. What is the minimum cross-sectional area?", listOf("71 mm²", "143 mm²", "250 mm²", "357 mm²"), 0, "Allowable stress = 350/2.5 = 140 MPa. A = F/σ = 10000/140 = 71.4 mm²."),
        QuizQuestion("If the actual area is 100 mm², what is the actual safety factor?", listOf("1.75", "2.5", "3.5", "5.0"), 2, "σ = 10000/100 = 100 MPa. SF = 350/100 = 3.5. Exceeds the 2.5 requirement."),
    ),
    "cam-gcode" to listOf(
        QuizQuestion("Which G-code performs a linear interpolation at controlled feed rate?", listOf("G00", "G01", "G02", "G03"), 1, "G01 = linear interpolation at programmed feed rate. G00 = rapid move, G02/G03 = arcs."),
        QuizQuestion("G02 X50 Y25 R10 does what?", listOf("Rapid move to X50 Y25", "Clockwise arc to X50 Y25 with radius 10", "Counter-clockwise arc", "Drill cycle"), 1, "G02 = clockwise arc. The tool moves to X50 Y25 along an arc with radius 10."),
        QuizQuestion("What does M03 S1200 mean?", listOf("Stop spindle at 1200 RPM", "Start spindle clockwise at 1200 RPM", "Start spindle counter-clockwise", "Set feed to 1200 mm/min"), 1, "M03 = spindle on clockwise. S1200 = spindle speed 1200 RPM."),
    ),
)

// ─── Main Screen ───────────────────────────────────────────────────────────────

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ChallengeScreen(onBack: () -> Unit) {
    var activeChallenge by remember { mutableStateOf<Challenge?>(null) }
    var currentQuestionIndex by remember { mutableIntStateOf(0) }
    var selectedAnswer by remember { mutableIntStateOf(-1) }
    var showResult by remember { mutableStateOf(false) }
    var score by remember { mutableIntStateOf(0) }
    var quizComplete by remember { mutableStateOf(false) }
    var completedChallenges by remember { mutableStateOf(setOf<String>()) }

    Box(modifier = Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(ZfZinc950, ZfZinc900, ZfZinc950)))) {
        if (activeChallenge == null) {
            Column(modifier = Modifier.fillMaxSize()) {
                TopAppBar(
                    title = {
                        Column {
                            Text("Engineering Challenges", color = ZfZinc100, fontWeight = FontWeight.Bold)
                            Text("${challenges.size} challenges · ${completedChallenges.size} completed", color = ZfZinc500, fontSize = 12.sp)
                        }
                    },
                    navigationIcon = { IconButton(onClick = onBack) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back", tint = ZfTeal) } },
                    colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.Transparent),
                )

                LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    items(challenges) { challenge ->
                        val isCompleted = completedChallenges.contains(challenge.id)
                        ChallengeCard(challenge, isCompleted, onClick = {
                            activeChallenge = challenge
                            currentQuestionIndex = 0
                            selectedAnswer = -1
                            showResult = false
                            score = 0
                            quizComplete = false
                        })
                    }
                    item { Spacer(Modifier.height(80.dp)) }
                }
            }
        } else {
            val challenge = activeChallenge!!
            val questions = questionBank[challenge.id] ?: emptyList()

            Column(modifier = Modifier.fillMaxSize()) {
                TopAppBar(
                    title = { Text(challenge.title, color = ZfZinc100, maxLines = 1) },
                    navigationIcon = { IconButton(onClick = { activeChallenge = null }) { Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back", tint = ZfTeal) } },
                    colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.Transparent),
                )

                if (questions.isEmpty()) {
                    // No questions available
                    Column(
                        modifier = Modifier.fillMaxSize().padding(32.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.Center,
                    ) {
                        Icon(Icons.Filled.Psychology, null, modifier = Modifier.size(64.dp), tint = ZfZinc600)
                        Spacer(Modifier.height(16.dp))
                        Text("Challenge coming soon!", color = ZfZinc200, fontWeight = FontWeight.Bold, fontSize = 20.sp)
                        Text("This challenge is being prepared. Check back later.", color = ZfZinc500)
                    }
                } else if (quizComplete) {
                    // Results screen
                    Column(
                        modifier = Modifier.fillMaxSize().padding(32.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.Center,
                    ) {
                        val percentage = (score * 100) / questions.size
                        val passed = percentage >= 60

                        Icon(
                            if (passed) Icons.Filled.EmojiEvents else Icons.Filled.Refresh,
                            null,
                            modifier = Modifier.size(80.dp),
                            tint = if (passed) ZfTeal else ZfZinc500,
                        )
                        Spacer(Modifier.height(24.dp))
                        Text(
                            if (passed) "Challenge Complete!" else "Try Again",
                            color = if (passed) ZfTeal else ZfZinc200,
                            fontWeight = FontWeight.Bold,
                            fontSize = 28.sp,
                        )
                        Spacer(Modifier.height(8.dp))
                        Text("$score / ${questions.size} correct", color = ZfZinc200, fontSize = 20.sp)
                        Text("$percentage%", color = if (passed) ZfTeal else ZfZinc400, fontSize = 36.sp, fontWeight = FontWeight.Bold)
                        Spacer(Modifier.height(8.dp))
                        Text(
                            if (passed) "+${challenge.xpReward} XP earned!" else "60% needed to pass",
                            color = if (passed) ZfTeal else ZfZinc500,
                            fontSize = 16.sp,
                        )
                        Spacer(Modifier.height(32.dp))
                        Button(
                            onClick = {
                                if (passed) completedChallenges = completedChallenges + challenge.id
                                activeChallenge = null
                            },
                            colors = ButtonDefaults.buttonColors(containerColor = ZfTeal),
                            modifier = Modifier.fillMaxWidth().height(56.dp),
                        ) { Text(if (passed) "Continue" else "Back to Challenges", color = ZfZinc950, fontWeight = FontWeight.Bold) }
                    }
                } else {
                    // Quiz in progress
                    val question = questions[currentQuestionIndex]
                    val progress by animateFloatAsState(
                        targetValue = (currentQuestionIndex + 1).toFloat() / questions.size,
                        animationSpec = tween(300), label = "progress",
                    )

                    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
                        // Progress
                        LinearProgressIndicator(
                            progress = { progress },
                            modifier = Modifier.fillMaxWidth().height(8.dp),
                            color = ZfTeal,
                            trackColor = ZfZinc800,
                        )
                        Spacer(Modifier.height(4.dp))
                        Text("Question ${currentQuestionIndex + 1} of ${questions.size}", color = ZfZinc500, fontSize = 12.sp)

                        Spacer(Modifier.height(24.dp))

                        // Question
                        Card(
                            shape = RoundedCornerShape(16.dp),
                            colors = CardDefaults.cardColors(containerColor = ZfZinc800.copy(alpha = 0.6f)),
                        ) {
                            Text(
                                text = question.text,
                                color = ZfZinc100,
                                fontSize = 16.sp,
                                lineHeight = 24.sp,
                                modifier = Modifier.padding(20.dp),
                            )
                        }

                        Spacer(Modifier.height(16.dp))

                        // Options
                        question.options.forEachIndexed { index, option ->
                            val isSelected = selectedAnswer == index
                            val isCorrect = index == question.correctIndex
                            val bgColor by animateColorAsState(
                                targetValue = when {
                                    showResult && isCorrect -> ZfTeal.copy(alpha = 0.15f)
                                    showResult && isSelected && !isCorrect -> Color(0xFFEF4444).copy(alpha = 0.15f)
                                    isSelected -> ZfZinc700
                                    else -> ZfZinc800.copy(alpha = 0.4f)
                                },
                                animationSpec = tween(300), label = "optionBg",
                            )

                            Card(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(vertical = 4.dp)
                                    .clickable(enabled = !showResult) { selectedAnswer = index },
                                shape = RoundedCornerShape(12.dp),
                                colors = CardDefaults.cardColors(containerColor = bgColor),
                            ) {
                                Row(
                                    modifier = Modifier.padding(16.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Text(
                                        text = "${'A' + index}.",
                                        color = if (isSelected) ZfTeal else ZfZinc500,
                                        fontWeight = FontWeight.Bold,
                                        modifier = Modifier.width(32.dp),
                                    )
                                    Text(option, color = ZfZinc200, modifier = Modifier.weight(1f))
                                    if (showResult && isCorrect) {
                                        Icon(Icons.Filled.CheckCircle, null, tint = ZfTeal, modifier = Modifier.size(20.dp))
                                    } else if (showResult && isSelected && !isCorrect) {
                                        Icon(Icons.Filled.Cancel, null, tint = Color(0xFFEF4444), modifier = Modifier.size(20.dp))
                                    }
                                }
                            }
                        }

                        Spacer(Modifier.height(16.dp))

                        // Explanation
                        AnimatedVisibility(visible = showResult, enter = fadeIn() + slideInVertically()) {
                            Card(
                                shape = RoundedCornerShape(12.dp),
                                colors = CardDefaults.cardColors(containerColor = ZfZinc900),
                            ) {
                                Row(modifier = Modifier.padding(16.dp)) {
                                    Icon(Icons.Filled.Lightbulb, null, tint = ZfTeal, modifier = Modifier.size(20.dp))
                                    Spacer(Modifier.width(8.dp))
                                    Text(question.explanation, color = ZfZinc300, fontSize = 13.sp, lineHeight = 20.sp)
                                }
                            }
                        }

                        Spacer(Modifier.weight(1f))

                        // Action buttons
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                        ) {
                            if (!showResult) {
                                Button(
                                    onClick = {
                                        showResult = true
                                        if (selectedAnswer == question.correctIndex) score++
                                    },
                                    enabled = selectedAnswer >= 0,
                                    colors = ButtonDefaults.buttonColors(containerColor = ZfTeal),
                                    modifier = Modifier.weight(1f).height(52.dp),
                                ) { Text("Check Answer", color = ZfZinc950, fontWeight = FontWeight.Bold) }
                            } else {
                                Button(
                                    onClick = {
                                        if (currentQuestionIndex < questions.size - 1) {
                                            currentQuestionIndex++
                                            selectedAnswer = -1
                                            showResult = false
                                        } else {
                                            quizComplete = true
                                        }
                                    },
                                    colors = ButtonDefaults.buttonColors(containerColor = ZfTeal),
                                    modifier = Modifier.weight(1f).height(52.dp),
                                ) {
                                    Text(
                                        if (currentQuestionIndex < questions.size - 1) "Next Question" else "See Results",
                                        color = ZfZinc950, fontWeight = FontWeight.Bold,
                                    )
                                }
                            }
                        }
                        Spacer(Modifier.height(16.dp))
                    }
                }
            }
        }
    }
}

// ─── Challenge Card ───────────────────────────────────────────────────────────

@Composable
private fun ChallengeCard(challenge: Challenge, isCompleted: Boolean, onClick: () -> Unit) {
    val scale by animateFloatAsState(targetValue = 1f, animationSpec = tween(200), label = "scale")

    Card(
        modifier = Modifier.fillMaxWidth().scale(scale).clickable { onClick() },
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(
            containerColor = if (isCompleted) ZfTeal.copy(alpha = 0.08f) else ZfZinc800.copy(alpha = 0.5f),
        ),
    ) {
        Row(modifier = Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(48.dp).background(
                    if (isCompleted) ZfTeal.copy(alpha = 0.2f) else ZfZinc900,
                    RoundedCornerShape(12.dp),
                ),
                contentAlignment = Alignment.Center,
            ) {
                if (isCompleted) {
                    Icon(Icons.Filled.CheckCircle, null, tint = ZfTeal, modifier = Modifier.size(24.dp))
                } else {
                    Icon(challenge.icon, null, tint = ZfTeal, modifier = Modifier.size(24.dp))
                }
            }
            Spacer(Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(challenge.title, color = ZfZinc100, fontWeight = FontWeight.SemiBold)
                Text(challenge.description, color = ZfZinc400, fontSize = 12.sp, maxLines = 2)
                Spacer(Modifier.height(4.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    SuggestionChip(
                        onClick = {},
                        label = { Text(challenge.difficulty, fontSize = 10.sp) },
                        colors = SuggestionChipDefaults.suggestionChipColors(
                            containerColor = when (challenge.difficulty) {
                                "Beginner" -> ZfTeal.copy(alpha = 0.1f)
                                "Intermediate" -> Color(0xFFF59E0B).copy(alpha = 0.1f)
                                else -> Color(0xFFEF4444).copy(alpha = 0.1f)
                            },
                            labelColor = when (challenge.difficulty) {
                                "Beginner" -> ZfTeal
                                "Intermediate" -> Color(0xFFF59E0B)
                                else -> Color(0xFFEF4444)
                            },
                        ),
                        modifier = Modifier.height(24.dp),
                    )
                    SuggestionChip(
                        onClick = {},
                        label = { Text("+${challenge.xpReward} XP", fontSize = 10.sp) },
                        colors = SuggestionChipDefaults.suggestionChipColors(
                            containerColor = ZfTeal.copy(alpha = 0.1f),
                            labelColor = ZfTeal,
                        ),
                        modifier = Modifier.height(24.dp),
                    )
                }
            }
            if (!isCompleted) {
                Icon(Icons.Filled.ChevronRight, null, tint = ZfZinc600)
            }
        }
    }
}
