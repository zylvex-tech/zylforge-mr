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

            lower.contains("fillet") || lower.contains("round") || lower.contains("edge") ->
                "A fillet rounds off sharp edges of a solid. This is both aesthetic and functional:\n\n" +
                "• Stress concentration is reduced at rounded corners\n" +
                "• Parts are easier to manufacture\n" +
                "• The result looks more polished\n\n" +
                "Parameters:\n" +
                "• Radius: how much to round\n" +
                "• Edge selection: which edges to fillet\n\n" +
                "In ZylForge, the Fillet operation is available in the Modelling screen. " +
                "The Three.js viewport shows a preview; the actual kernel operation uses OCCT's BRepFilletAPI."

            lower.contains("material") || lower.contains("steel") || lower.contains("aluminum") ->
                "Material selection is critical in engineering design. ZylForge's Materials library includes common engineering materials:\n\n" +
                "• Steel (various grades): high strength, heavy\n" +
                "• Aluminium alloys: lightweight, corrosion-resistant\n" +
                "• Titanium: excellent strength-to-weight ratio\n" +
                "• Polymers: for prototyping and non-structural parts\n\n" +
                "Each material has properties like density, yield strength, and thermal conductivity. " +
                "Check the Materials tab to explore the full library.\n\n" +
                "What specific material properties are you interested in?"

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
                "Where would you like to start? I can:\n" +
                "• Explain a concept (try: \"What is extrusion?\")\n" +
                "• Help with an exercise\n" +
                "• Show you around the app\n" +
                "• Answer any engineering question"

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
                "Loft is great for organic shapes; sweep is ideal for pipes and rails."

            else ->
                "That's an interesting question! Let me think about it...\n\n" +
                "While I don't have a specific pre-built answer for that, here's how I can help:\n\n" +
                "1. Check the **Learn** section — it has structured lessons on CAD fundamentals\n" +
                "2. Try the **Modelling** screen to explore operations hands-on\n" +
                "3. The **Materials** library covers engineering material properties\n" +
                "4. The **Help Guide** (accessible from Settings) has detailed documentation\n\n" +
                "Can you rephrase your question or ask about a specific topic? " +
                "I'm most helpful with CAD operations, geometry, materials, and engineering concepts."
        }
    }
}
