package com.zylvex.zylforgetutorial.ai

import com.zylvex.zylforgetutorial.util.SafeLog
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow

/**
 * Demo AI tutor service.
 *
 * Uses the existing generateTutorResponse() logic.
 * NEVER contacts a real AI backend. All responses are pre-built.
 *
 * Marked as demo: the app MUST display [com.zylvex.zylforgetutorial.ui.components.DemoModeBanner]
 * whenever this service is active.
 */
class DemoAiTutorService : AiTutorService {

    companion object {
        private const val TAG = "DemoAiTutorService"
        private const val SIMULATED_DELAY_MS = 800L
    }

    override suspend fun sendMessage(
        message: String,
        attachments: List<Attachment>,
    ): AiResponse {
        SafeLog.d(TAG, "sendMessage (demo): ${message.take(50)}...")
        delay(SIMULATED_DELAY_MS)

        return AiResponse(
            content = generateTutorResponse(message),
            isSuccessful = true,
        )
    }

    override suspend fun streamMessage(
        message: String,
        attachments: List<Attachment>,
    ): Flow<AiChunk> = flow {
        SafeLog.d(TAG, "streamMessage (demo): ${message.take(50)}...")
        val response = generateTutorResponse(message)
        val words = response.split(" ")
        var accumulated = ""
        for (word in words) {
            accumulated += if (accumulated.isEmpty()) word else " $word"
            emit(AiChunk(text = word + " ", isFinal = false))
            delay(30)
        }
        emit(AiChunk(text = "", isFinal = true))
    }

    override fun isAvailable(): Boolean = true

    override fun getRemainingQuota(): Int = Int.MAX_VALUE

    /**
     * Local response generation for the demo AI tutor.
     * These are educational scaffolding responses, not authoritative CAD engine answers.
     */
    private fun generateTutorResponse(userMessage: String): String {
        val lower = userMessage.lowercase()

        return when {
            lower.contains("extrude") || lower.contains("extrusion") ->
                "Extrusion is one of the most fundamental CAD operations. It takes a 2D sketch profile and extends it along a perpendicular path to create a 3D solid.\n\n" +
                "Key parameters:\n" +
                "• Distance: how far the profile extends\n" +
                "• Direction: perpendicular to the sketch plane by default\n" +
                "• Draft angle: optional taper for moulding\n\n" +
                "In the ZylForge modelling screen, you can try the Extrude operation with different parameters. " +
                "The 3D viewport shows a Three.js geometry preview — the actual kernel-validated geometry is produced by the CAD engine.\n\n" +
                "Would you like me to explain any of these parameters in more detail?"

            lower.contains("coordinate") || lower.contains("axis") || lower.contains("axes") ->
                "3D coordinate systems are the foundation of CAD. Every point in space is defined by three values: (X, Y, Z).\n\n" +
                "• X-axis: typically left-right\n" +
                "• Y-axis: typically up-down\n" +
                "• Z-axis: typically depth (towards/away from you)\n" +
                "• Origin: (0, 0, 0) — where all axes intersect\n\n" +
                "In ZylForge, the 3D viewport uses a right-handed coordinate system. " +
                "The Learn section has a full lesson on coordinate systems with interactive examples.\n\n" +
                "Shall I walk you through locating a specific point?"

            lower.contains("boolean") || lower.contains("union") || lower.contains("subtract") || lower.contains("intersect") ->
                "Boolean operations combine two or more solids into one:\n\n" +
                "• Union: merges two solids into one\n" +
                "• Subtraction: cuts one solid from another\n" +
                "• Intersection: keeps only the overlapping volume\n\n" +
                "These are powerful for creating complex shapes from simpler ones. " +
                "Think of it like sculpting — you add material (union), carve away (subtract), or find the common space (intersect).\n\n" +
                "Try creating two overlapping boxes in the Modelling screen and applying a boolean operation!"

            lower.contains("help") || lower.contains("how") || lower.contains("what can") ->
                "I can help you with many CAD and engineering topics! Here are some things I'm good at:\n\n" +
                "🔧 Modelling: extrude, fillet, boolean, loft, sweep, and more\n" +
                "📐 Geometry: coordinates, planes, curves, surfaces\n" +
                "🧪 Materials: selection, properties, applications\n" +
                "📏 Units: SI system, conversions, best practices\n" +
                "🎓 Exercises: guided problems with explanations\n\n" +
                "You can also:\n" +
                "• 📎 Attach files (STEP, STL, images) for analysis\n" +
                "• 🎤 Use voice input for hands-free questions\n" +
                "• Ask about any lesson in the Learn section\n\n" +
                "Just ask anything — I'm here to help!"

            lower.contains("hello") || lower.contains("hi") || lower.contains("hey") ->
                "Hey there! 👋 Welcome to ZylForge. I'm your AI tutor, ready to help you learn CAD and engineering.\n\n" +
                "We have a full engineering curriculum:\n" +
                "🔧 **Beginner**: coordinates, units, primitives, extrusion\n" +
                "⚙️ **Intermediate**: booleans, fillets, holes, loft, sweep, assembly\n" +
                "🎓 **Advanced**: materials, FEA, NURBS, surfaces, CAM, G-code\n\n" +
                "Where would you like to start? Try:\n" +
                "• \"What is extrusion?\"\n" +
                "• \"How do boolean operations work?\"\n" +
                "• \"What is FEA?\"\n" +
                "• Or open the **Learn** section for structured lessons!"

            lower.contains("unit") || lower.contains("si") || lower.contains("metric") ->
                "The International System of Units (SI) is the standard in engineering:\n\n" +
                "• Length: metre (m), often millimetre (mm) in CAD\n" +
                "• Mass: kilogram (kg)\n" +
                "• Time: second (s)\n" +
                "• Temperature: kelvin (K) or degrees Celsius (°C)\n\n" +
                "Common conversions:\n" +
                "• 1 m = 1000 mm = 100 cm\n" +
                "• 1 inch = 25.4 mm\n" +
                "• 1 foot = 304.8 mm\n\n" +
                "⚠️ Unit consistency is critical in CAD. Always verify your units before modelling!"

            lower.contains("loft") || lower.contains("sweep") ->
                "Loft and sweep are advanced modelling operations:\n\n" +
                "🔹 Loft: Creates a solid by blending between two or more cross-section profiles. " +
                "Think of it as morphing from one shape to another along a path.\n\n" +
                "🔹 Sweep: Moves a cross-section profile along a path curve. " +
                "Like squeezing toothpaste — the shape follows the path.\n\n" +
                "Both are available in ZylForge's Modelling screen. " +
                "Loft is great for organic shapes; sweep is ideal for pipes and rails.\n\n" +
                "📖 Related lessons: Loft Operations, Sweep Operations (Intermediate tier)"

            lower.contains("fillet") && lower.contains("chamfer") || lower.contains("round") || lower.contains("bevel") ->
                "Fillets and chamfers are detail features added to edges:\n\n" +
                "🔹 Fillet: Rounds a sharp edge with a radius. Reduces stress concentration by 50%+ and is required for castings and mouldings.\n\n" +
                "🔹 Chamfer: Cuts a straight angle at an edge (typically 45°). Used for assembly clearance, deburring, and countersinks.\n\n" +
                "When to use which:\n" +
                "• Fillet: stress reduction, casting, aesthetics\n" +
                "• Chamfer: assembly clearance, safety (deburring), lead-ins\n\n" +
                "📖 Related lesson: Fillets and Chamfers (Intermediate tier)"

            lower.contains("hole") || lower.contains("bolt") || lower.contains("fastener") || lower.contains("pattern") ->
                "Holes and patterns are essential for mechanical assembly:\n\n" +
                "🔹 Standard hole sizes match fasteners: M6→6.6mm clearance, M8→9.0mm, M10→11.0mm\n\n" +
                "🔹 Hole types: through, blind, counterbore (socket head), countersink (flat head), tapped (threaded)\n\n" +
                "🔹 Patterns repeat features:\n" +
                "• Linear pattern: row or grid of holes\n" +
                "• Circular pattern: bolt circle (PCD) for flanges\n\n" +
                "📖 Related lesson: Holes and Patterns (Intermediate tier)"

            lower.contains("assembly") || lower.contains("mate") || lower.contains("constraint") || lower.contains("joint") ->
                "Assembly modelling combines multiple parts with constraints:\n\n" +
                "🔹 Every part has 6 DOF (3 translation + 3 rotation)\n" +
                "🔹 Constraints remove DOF:\n" +
                "• Mate (coincident faces): 1T + 2R removed\n" +
                "• Concentric (shared axis): 2T + 2R removed\n" +
                "• Lock: all 6 DOF removed (ground component)\n\n" +
                "🔹 Joint types: revolute (1 rotation), prismatic (1 translation), cylindrical (1R+1T), spherical (3R)\n\n" +
                "📖 Related lessons: Assembly Fundamentals, Constraints and Joints (Intermediate tier)"

            lower.contains("material") || lower.contains("steel") || lower.contains("aluminum") || lower.contains("titanium") || lower.contains("strength") ->
                "Material selection is critical in engineering:\n\n" +
                "🔹 Key properties:\n" +
                "• Yield strength (σy): stress at permanent deformation\n" +
                "• Young's modulus (E): stiffness\n" +
                "• Density (ρ): mass per volume\n\n" +
                "🔹 Common choices:\n" +
                "• Steel: high strength, heavy, low cost → structures, frames\n" +
                "• Aluminium: medium strength, light, medium cost → aerospace, enclosures\n" +
                "• Titanium: very high strength, medium weight, very high cost → aerospace, medical\n\n" +
                "📖 Related lesson: Material Selection (Advanced tier)"

            lower.contains("fea") || lower.contains("finite element") || lower.contains("simulation") || lower.contains("stress analysis") || lower.contains("stress") ->
                "Finite Element Analysis (FEA) predicts how parts behave under load:\n\n" +
                "🔹 The process: mesh geometry → apply material → define BCs → apply loads → solve → interpret\n\n" +
                "🔹 Key concepts:\n" +
                "• Von Mises stress: combined stress measure vs. yield strength\n" +
                "• Safety Factor = Yield Strength / Von Mises Stress (target: 1.5-2.0)\n" +
                "• Mesh refinement: finer mesh = more accurate but slower\n\n" +
                "🔹 Limitations: FEA is only as good as the model. Always validate with hand calculations.\n\n" +
                "📖 Related lesson: Finite Element Analysis (Advanced tier)"

            lower.contains("nurbs") || lower.contains("surface") || lower.contains("curvature") || lower.contains("g2") || lower.contains("g1") ->
                "NURBS surfaces are the foundation of professional surface modelling:\n\n" +
                "🔹 NURBS = Non-Uniform Rational B-Splines\n" +
                "• Control points: define the shape (curve passes near them)\n" +
                "• Weights: pull the curve toward/away from control points\n" +
                "• Knot vector: defines influence of each control point\n\n" +
                "🔹 Curvature continuity:\n" +
                "• G0: shared endpoint (sharp corner OK)\n" +
                "• G1: shared tangent (smooth direction)\n" +
                "• G2: shared curvature (smooth reflection) — automotive standard\n" +
                "• G3: shared acceleration change — premium surfaces\n\n" +
                "📖 Related lessons: NURBS Curves, Surface Operations (Advanced tier)"

            lower.contains("cam") || lower.contains("cnc") || lower.contains("manufacturing") || lower.contains("machining") || lower.contains("g-code") || lower.contains("gcode") ->
                "CAM bridges digital design to physical manufacturing:\n\n" +
                "🔹 CNC operations: milling (rotating tool), turning (rotating workpiece), drilling\n\n" +
                "🔹 Toolpath types:\n" +
                "• Roughing: bulk removal (50-80% stepover)\n" +
                "• Finishing: final surface (5-15% stepover)\n" +
                "• Drilling: hole creation with peck/chip-break cycles\n\n" +
                "🔹 Essential G-code:\n" +
                "• G00: rapid move (positioning)\n" +
                "• G01: linear cut at feed rate\n" +
                "• G02/G03: circular arcs\n\n" +
                "📖 Related lessons: CAM Fundamentals, Toolpath Generation (Advanced tier)"

            lower.contains("design") && lower.contains("intent") ->
                "Design intent is the engineering meaning behind your dimensions:\n\n" +
                "🔹 A dimension isn't just a number — it encodes a requirement:\n" +
                "• 100mm might be 'clearance for component X'\n" +
                "• 5mm wall might be 'minimum for casting'\n\n" +
                "🔹 Parametric modelling means dimensions drive geometry. Change the dimension, the model updates.\n\n" +
                "🔹 Good design intent means:\n" +
                "• Critical dimensions are explicit\n" +
                "• Features are related to each other (not independent)\n" +
                "• The model is easy to modify\n\n" +
                "📖 Related lesson: Design Intent (Beginner tier)"

            lower.contains("tolerance") || lower.contains("tolerancing") || lower.contains("gd&t") ->
                "Tolerances define the acceptable variation in a dimension:\n\n" +
                "🔹 Standard tolerance: ±0.1mm (easy to machine)\n" +
                "🔹 Tight tolerance: ±0.025mm (requires careful machining)\n" +
                "🔹 Very tight: ±0.005mm (grinding/lapping, very expensive)\n\n" +
                "🔹 Tolerance stack-up: when features depend on each other, tolerances accumulate.\n\n" +
                "🔹 GD&T (Geometric Dimensioning & Tolerancing) controls:\n" +
                "• Position, concentricity, parallelism\n" +
                "• Flatness, roundness, cylindricity\n" +
                "• Profile of a surface\n\n" +
                "📖 Related lessons: CAM Fundamentals, Toolpath Generation (Advanced tier)"

            lower.contains("quiz") || lower.contains("test") || lower.contains("assessment") ->
                "Each lesson in ZylForge includes a knowledge check quiz:\n\n" +
                "🔹 Quizzes test your understanding of the lesson content\n" +
                "🔹 Questions are multiple-choice with explanations\n" +
                "🔹 You need to pass the quiz to complete the lesson\n\n" +
                "To take a quiz:\n" +
                "1. Open a lesson from the Learn section\n" +
                "2. Scroll to the bottom of the lesson\n" +
                "3. Complete the Knowledge Check section\n\n" +
                "Your progress is tracked in My Progress."

            lower.contains("certificate") || lower.contains("certification") || lower.contains("complete") ->
                "ZylForge tracks your learning progress:\n\n" +
                "🔹 Complete lessons to mark modules as done\n" +
                "🔹 Complete all modules in a course to finish the course\n" +
                "🔹 Complete all courses to finish the learning path\n\n" +
                "Your progress is visible in My Progress (accessible from the Learn screen).\n\n" +
                "For institutional certifications, ZylForge supports HMAC-signed completion attestations (Enterprise tier)."

            else ->
                "That's a great question! Let me think about what I know...\n\n" +
                "I'm your ZylForge AI Tutor, and I can help with:\n\n" +
                "🔧 **Beginner**: coordinate systems, units, primitives, extrusion\n" +
                "⚙️ **Intermediate**: booleans, fillets, holes, loft, sweep, assembly\n" +
                "🎓 **Advanced**: materials, FEA, NURBS, surfaces, CAM, G-code\n\n" +
                "Try asking about a specific topic:\n" +
                "• \"What is extrusion?\"\n" +
                "• \"How do boolean operations work?\"\n" +
                "• \"Explain fillets and chamfers\"\n" +
                "• \"What is FEA?\"\n" +
                "• \"How does CAM work?\"\n" +
                "• \"What are NURBS surfaces?\"\n\n" +
                "Or check the **Learn** section for structured lessons with interactive quizzes!"
        }
    }
}
