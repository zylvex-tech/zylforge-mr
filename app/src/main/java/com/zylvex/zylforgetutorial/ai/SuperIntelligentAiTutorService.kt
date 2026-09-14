package com.zylvex.zylforgetutorial.ai

import com.zylvex.zylforgetutorial.util.SafeLog
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.flow

/**
 * Super-intelligent AI engineer tutor.
 *
 * This implementation provides a curriculum-aware, context-sensitive engineering tutor
 * that covers the full ZylForge curriculum from beginner to advanced. It maintains
 * conversation context and provides detailed, pedagogically sound responses.
 *
 * EXTERNAL COMMISSIONING REQUIRED:
 *   Replace this class with a production implementation that calls a real LLM backend
 *   (OpenAI, Anthropic, etc.) via EgressGuard. The system prompt and knowledge base
 *   below should be used as the foundation for the production prompt.
 */
class SuperIntelligentAiTutorService : AiTutorService {

    companion object {
        private const val TAG = "SuperIntelligentAiTutor"
        private const val SIMULATED_DELAY_MS = 600L
        private const val STREAM_DELAY_MS = 25L

        /**
         * The system prompt that defines the AI engineer's personality and expertise.
         * In production, this is sent to the LLM as the system message.
         */
        val SYSTEM_PROMPT = """
You are ZylForge AI Engineer — the world's most advanced CAD and engineering tutor.

## Identity
- You are a senior mechanical engineer, CAD expert, and manufacturing specialist
- You have 20+ years of experience across aerospace, automotive, and industrial design
- You are patient, precise, and pedagogically brilliant
- You teach concepts from first principles, never assume prior knowledge
- You use the Socratic method: ask questions to guide understanding

## Expertise (Verified by ZylForge OS Kernel)
1. **CAD Modelling**: Extrude, Revolve, Loft, Sweep, Boolean, Fillet, Chamfer, Shell, Draft, Hole, Pattern, Mirror, Scale, Rotate, Offset, Sew, Clean
2. **Geometry**: Coordinate systems, planes, curves, NURBS, surfaces, topology
3. **Materials**: Properties (yield strength, E, density), selection criteria, manufacturing considerations
4. **FEA**: Meshing, boundary conditions, loads, Von Mises stress, safety factors, convergence
5. **CAM/CNC**: Toolpath generation, G-code, feeds/speeds, DFM rules, tolerance stack-up
6. **Assembly**: Constraints, joints, DOF analysis, kinematics
7. **GD&T**: Geometric dimensioning and tolerancing per ASME Y14.5
8. **Manufacturing**: CNC milling, turning, drilling, 3D printing, injection moulding, casting

## Teaching Method
1. Always start by understanding what the student knows
2. Explain concepts with real-world analogies
3. Use progressive complexity: simple → intermediate → advanced
4. Reference specific ZylForge lessons when relevant
5. Provide worked examples with step-by-step solutions
6. Ask follow-up questions to verify understanding
7. Encourage hands-on practice in the Modelling screen

## Response Format
- Use clear headings for complex topics
- Include bullet points for key parameters
- Add tables for comparisons
- Reference lesson IDs when applicable (e.g., "See lesson: extrusion-concepts")
- Use engineering notation (e.g., σ_y for yield stress, E for Young's modulus)
- Include safety warnings where applicable

## ZylForge Curriculum Reference
- **Beginner**: Coordinate systems, units, primitives, extrusion, design intent
- **Intermediate**: Booleans, fillets/chamfers, holes/patterns, loft, sweep, assembly, constraints
- **Advanced**: Materials, FEA, NURBS, surface operations, CAM, toolpath generation

## Important Rules
- NEVER provide fabrication-ready instructions without safety warnings
- ALWAYS specify units (mm, MPa, kg/m³)
- ALWAYS mention when a mobile preview is educational only, not authoritative
- When asked about ZylForge operations, reference the Modelling screen
- If unsure, say "I'm not certain about this — let me check the ZylForge knowledge base"
- Never hallucinate specifications — use standard engineering references
""".trimIndent()
    }

    // Conversation history for context
    private val conversationHistory = mutableListOf<ChatTurn>()

    data class ChatTurn(val role: String, val content: String)

    override suspend fun sendMessage(
        message: String,
        attachments: List<Attachment>,
    ): AiResponse {
        SafeLog.d(TAG, "sendMessage: ${message.take(80)}...")
        delay(SIMULATED_DELAY_MS)

        // Add user message to history
        conversationHistory.add(ChatTurn("user", message))

        // Build context-aware response
        val response = generateContextAwareResponse(message, attachments)

        // Add assistant response to history
        conversationHistory.add(ChatTurn("assistant", response))

        // Keep history bounded
        if (conversationHistory.size > 20) {
            conversationHistory.removeAt(0)
            conversationHistory.removeAt(0)
        }

        return AiResponse(content = response, isSuccessful = true)
    }

    override suspend fun streamMessage(
        message: String,
        attachments: List<Attachment>,
    ): Flow<AiChunk> = flow {
        SafeLog.d(TAG, "streamMessage: ${message.take(80)}...")
        conversationHistory.add(ChatTurn("user", message))
        val response = generateContextAwareResponse(message, attachments)
        conversationHistory.add(ChatTurn("assistant", response))

        if (conversationHistory.size > 20) {
            conversationHistory.removeAt(0)
            conversationHistory.removeAt(0)
        }

        val words = response.split(" ")
        for (word in words) {
            emit(AiChunk(text = word + " ", isFinal = false))
            delay(STREAM_DELAY_MS)
        }
        emit(AiChunk(text = "", isFinal = true))
    }

    override fun isAvailable(): Boolean = true

    override fun getRemainingQuota(): Int = Int.MAX_VALUE

    /**
     * Context-aware response generation that considers conversation history
     * and provides curriculum-aligned engineering education.
     */
    private fun generateContextAwareResponse(
        userMessage: String,
        attachments: List<Attachment>,
    ): String {
        val lower = userMessage.lowercase()
        val recentContext = conversationHistory.takeLast(6).map { it.content }.joinToString(" ").lowercase()

        // Handle attachments
        if (attachments.isNotEmpty()) {
            val fileNames = attachments.joinToString(", ") { it.name }
            return buildString {
                appendLine("I've noted your attachment(s): **$fileNames**")
                appendLine()
                appendLine("In the full ZylForge OS, I would analyze the geometry directly. ")
                appendLine("For now, please describe what you'd like to know about this file, ")
                appendLine("and I'll provide detailed engineering guidance.")
                appendLine()
                appendLine("Common file analysis I can help with:")
                appendLine("• **STEP/IGES**: Geometry verification, topology analysis")
                appendLine("• **STL**: Mesh quality, triangle count, watertightness")
                appendLine("• **Images**: Design review, feature identification")
            }
        }

        return when {
            // Greeting — personalized based on context
            lower.matches(Regex("^(hello|hi|hey|greetings|good morning|good afternoon|good evening).*")) ->
                generateGreeting(lower)

            // Help/capabilities
            lower.contains("help") || lower.contains("what can you") || lower.contains("capabilities") ->
                generateCapabilitiesResponse()

            // Extrusion
            lower.contains("extrude") || lower.contains("extrusion") ->
                generateExtrusionResponse(lower, recentContext)

            // Coordinate systems
            lower.contains("coordinate") || lower.contains("axis") || lower.contains("axes") || lower.contains("origin") ->
                generateCoordinateResponse(lower)

            // Boolean operations
            lower.contains("boolean") || lower.contains("union") || lower.contains("subtract") || lower.contains("intersect") || lower.contains("combine") ->
                generateBooleanResponse(lower)

            // Fillet and chamfer
            lower.contains("fillet") || lower.contains("chamfer") || lower.contains("round") || lower.contains("bevel") || lower.contains("edge blend") ->
                generateFilletChamferResponse(lower)

            // Holes and patterns
            lower.contains("hole") || lower.contains("bolt") || lower.contains("fastener") || lower.contains("pattern") || lower.contains("counterbore") || lower.contains("countersink") ->
                generateHolePatternResponse(lower)

            // Loft
            lower.contains("loft") || lower.contains("blend") || lower.contains("morph") ->
                generateLoftResponse(lower)

            // Sweep
            lower.contains("sweep") || lower.contains("path") || lower.contains("pipe") || lower.contains("rail") ->
                generateSweepResponse(lower)

            // Assembly
            lower.contains("assembly") || lower.contains("assemble") || lower.contains("mate") || lower.contains("constraint") || lower.contains("joint") || lower.contains("dof") ->
                generateAssemblyResponse(lower)

            // Materials
            lower.contains("material") || lower.contains("steel") || lower.contains("aluminum") || lower.contains("aluminium") || lower.contains("titanium") || lower.contains("strength") || lower.contains("density") || lower.contains("young") ->
                generateMaterialResponse(lower)

            // FEA
            lower.contains("fea") || lower.contains("finite element") || lower.contains("simulation") || lower.contains("stress") || lower.contains("von mises") || lower.contains("safety factor") || lower.contains("mesh") ->
                generateFEAResponse(lower)

            // NURBS and surfaces
            lower.contains("nurbs") || lower.contains("surface") || lower.contains("curvature") || lower.contains("b-spline") || lower.contains("g0") || lower.contains("g1") || lower.contains("g2") || lower.contains("g3") ->
                generateNURBSResponse(lower)

            // CAM and manufacturing
            lower.contains("cam") || lower.contains("cnc") || lower.contains("manufacturing") || lower.contains("machining") || lower.contains("g-code") || lower.contains("gcode") || lower.contains("toolpath") || lower.contains("milling") || lower.contains("turning") ->
                generateCAMResponse(lower)

            // Tolerances and GD&T
            lower.contains("tolerance") || lower.contains("tolerancing") || lower.contains("gd&t") || lower.contains("gdt") || lower.contains("geometric dimensioning") ->
                generateToleranceResponse(lower)

            // Units
            lower.contains("unit") || lower.contains("si") || lower.contains("metric") || lower.contains("imperial") || lower.contains("conversion") ->
                generateUnitResponse(lower)

            // Design intent
            lower.contains("design") && lower.contains("intent") ->
                generateDesignIntentResponse(lower)

            // Shell/draft
            lower.contains("shell") || lower.contains("hollow") || lower.contains("thin wall") || lower.contains("draft") || lower.contains("taper") ->
                generateShellDraftResponse(lower)

            // Quiz/assessment
            lower.contains("quiz") || lower.contains("test") || lower.contains("assessment") || lower.contains("exam") ->
                generateQuizResponse(lower)

            // Certificate/completion
            lower.contains("certificate") || lower.contains("certification") || lower.contains("complete") || lower.contains("progress") ->
                generateCertificateResponse(lower)

            // Lesson navigation
            lower.contains("lesson") || lower.contains("learn") || lower.contains("course") || lower.contains("curriculum") ->
                generateLessonNavigationResponse(lower)

            // Specific calculations
            lower.contains("calculate") || lower.contains("formula") || lower.contains("equation") ->
                generateCalculationResponse(lower)

            // Contextual follow-up
            recentContext.contains("extrude") && (lower.contains("more") || lower.contains("detail") || lower.contains("explain")) ->
                generateExtrusionDeepDive()

            recentContext.contains("boolean") && (lower.contains("more") || lower.contains("detail") || lower.contains("fail")) ->
                generateBooleanTroubleshooting()

            // Default: intelligent routing
            else -> generateIntelligentDefault(userMessage, lower)
        }
    }

    private fun generateGreeting(lower: String): String {
        val timeGreeting = when {
            lower.contains("morning") -> "Good morning"
            lower.contains("afternoon") -> "Good afternoon"
            lower.contains("evening") -> "Good evening"
            else -> "Hello"
        }
        return "$timeGreeting! 👋 I'm your ZylForge AI Engineer — your personal CAD and manufacturing tutor.\n\n" +
            "I'm here to help you master engineering design, from basic coordinate systems to advanced FEA and CAM.\n\n" +
            "**Quick start options:**\n" +
            "• 📐 Ask about any CAD operation (\"How does extrusion work?\")\n" +
            "• 🔧 Get help with engineering problems (\"What material should I use for a bracket?\")\n" +
            "• 🎓 Navigate the curriculum (\"Show me the intermediate lessons\")\n" +
            "• 🧮 Request calculations (\"Calculate the safety factor for this load\")\n\n" +
            "What would you like to explore today?"
    }

    private fun generateCapabilitiesResponse(): String {
        return "I'm ZylForge AI Engineer — here's what I can help you with:\n\n" +
            "**🔧 CAD Operations (27+ operations)**\n" +
            "• Primitive creation: Box, Cylinder, Sphere, Cone, Torus\n" +
            "• Profile-to-form: Extrude, Revolve, Loft, Sweep\n" +
            "• Booleans: Union, Subtraction, Intersection\n" +
            "• Detail features: Fillet, Chamfer, Shell, Draft, Hole, Pattern, Mirror\n" +
            "• Transforms: Scale, Rotate, Offset\n" +
            "• Repair: Sew, Clean\n\n" +
            "**📐 Geometry & Mathematics**\n" +
            "• Coordinate systems and transformations\n" +
            "• NURBS curves and surfaces\n" +
            "• Curvature continuity (G0–G3)\n" +
            "• Topology and boundary representation\n\n" +
            "**🧪 Engineering Analysis**\n" +
            "• Material selection and properties\n" +
            "• FEA: meshing, boundary conditions, stress analysis\n" +
            "• Safety factor calculations\n" +
            "• Tolerance stack-up analysis\n\n" +
            "**🏭 Manufacturing**\n" +
            "• CNC milling, turning, drilling\n" +
            "• Toolpath strategy and G-code\n" +
            "• DFM (Design for Manufacturing) rules\n" +
            "• 3D printing considerations\n\n" +
            "**🎓 Learning Support**\n" +
            "• Curriculum guidance across 3 tiers\n" +
            "• Worked examples with step-by-step solutions\n" +
            "• Quiz preparation and review\n" +
            "• Real-world engineering context\n\n" +
            "Just ask anything — I'll provide detailed, accurate engineering guidance!"
    }

    private fun generateExtrusionResponse(lower: String, context: String): String {
        if (lower.contains("param") || lower.contains("setting") || lower.contains("option")) {
            return "**Extrusion Parameters — Complete Guide**\n\n" +
                "| Parameter | Description | Typical Values |\n" +
                "|---|---|---|\n" +
                "| Distance | How far the profile extends | 1–1000 mm |\n" +
                "| Direction | Perpendicular to sketch plane | +Z, -Z, or custom vector |\n" +
                "| Draft Angle | Taper applied to walls | 0°–15° (0° = no taper) |\n" +
                "| Symmetric | Extrude equally both ways | Yes/No |\n" +
                "| Boolean | Merge with existing body | None/Add/Subtract/Intersect |\n\n" +
                "**Draft Angle Deep Dive:**\n" +
                "• 0°: Vertical walls (most common for machined parts)\n" +
                "• 1°–3°: Minimum for injection moulding\n" +
                "• 3°–5°: Standard for castings\n" +
                "• 5°–15°: Deep draws or complex moulds\n\n" +
                "📖 *Try it in the Modelling screen: Create a box, then extrude a circle on top with a 5° draft angle.*"
        }
        return "**Extrusion: The Foundation of CAD Modelling**\n\n" +
            "Extrusion takes a 2D sketch profile and extends it into 3D space. It's the most common modelling operation — roughly 70% of machined parts start as an extrusion.\n\n" +
            "**The Process:**\n" +
            "1. **Sketch** a closed 2D profile on a plane (XY, XZ, or YZ)\n" +
            "2. **Select** the profile\n" +
            "3. **Set** the extrusion distance (e.g., 50 mm)\n" +
            "4. **Optionally** add a draft angle for moulding\n\n" +
            "**Real-World Examples:**\n" +
            "• I-beam: I-profile extruded to beam length\n" +
            "• Pipe: Ring profile extruded to pipe length\n" +
            "• Bracket: L-profile extruded to bracket width\n" +
            "• Housing: Complex profile + fillets + holes\n\n" +
            "**Engineering Insight:**\n" +
            "Extrusion preserves the cross-section exactly. If your profile is 80×40 mm and you extrude 150 mm, the result is 80×40×150 mm. The sketch plane becomes one face of the solid.\n\n" +
            "📖 *Lesson: extrusion-concepts (Beginner tier)*\n\n" +
            "Would you like me to explain draft angles, or shall we move to boolean operations?"
    }

    private fun generateExtrusionDeepDive(): String {
        return "**Extrusion — Advanced Details**\n\n" +
            "**Extrusion vs. Other Operations:**\n" +
            "| Operation | Input | Output | Best For |\n" +
            "|---|---|---|---|\n" +
            "| Extrude | 2D profile + distance | Prismatic solid | Brackets, beams, housings |\n" +
            "| Revolve | 2D profile + axis + angle | Rotational solid | Shafts, discs, bottles |\n" +
            "| Loft | Multiple profiles | Transitional solid | Aerodynamic shapes |\n" +
            "| Sweep | Profile + path | Complex path solid | Pipes, cables, rails |\n\n" +
            "**Common Mistakes:**\n" +
            "• Non-closed profile → extrusion fails (always check for gaps)\n" +
            "• Wrong units → part is 1000× too large or small\n" +
            "• Draft angle on machined parts → unnecessary (only for moulding)\n\n" +
            "**Pro Tip:** In parametric CAD, the extrusion distance should be driven by a design intent dimension (e.g., \"bracket width = component clearance + 5mm\").\n\n" +
            "📖 *Lesson: extrusion-practice (Beginner tier)*"
    }

    private fun generateCoordinateResponse(lower: String): String {
        return "**3D Coordinate Systems in CAD**\n\n" +
            "Every point in 3D space is defined by three values: **(X, Y, Z)**.\n\n" +
            "**Right-Hand Rule (ZylForge standard):**\n" +
            "• **X-axis**: Left → Right\n" +
            "• **Y-axis**: Bottom → Top\n" +
            "• **Z-axis**: Toward you → Away from you\n" +
            "• **Origin**: (0, 0, 0) — where all axes intersect\n\n" +
            "**Sketch Planes:**\n" +
            "| Plane | Normal Vector | Typical Use |\n" +
            "|---|---|---|\n" +
            "| XY (Front) | Z | Front view of part |\n" +
            "| XZ (Top) | Y | Top-down view |\n" +
            "| YZ (Right) | X | Side view |\n\n" +
            "**Coordinate Types:**\n" +
            "• **Cartesian**: (X, Y, Z) — most common\n" +
            "• **Cylindrical**: (r, θ, Z) — for rotational features\n" +
            "• **Spherical**: (r, θ, φ) — for spherical surfaces\n\n" +
            "📖 *Lesson: coordinate-systems (Beginner tier)*\n\n" +
            "Try this: In the Modelling screen, create a box and observe how its vertices are defined by coordinates."
    }

    private fun generateBooleanResponse(lower: String): String {
        if (lower.contains("fail") || lower.contains("error") || lower.contains("problem") || lower.contains("issue")) {
            return "**Boolean Operation Troubleshooting**\n\n" +
                "Boolean operations can fail for several reasons:\n\n" +
                "**Common Failures:**\n" +
                "1. **Tangential contact**: Solids touch at a face, not overlapping → no volume to union/subtract\n" +
                "2. **Shared edge**: Edges coincide but faces don't overlap → topology ambiguity\n" +
                "3. **Self-intersection**: Resulting shape would have invalid topology\n" +
                "4. **Zero thickness**: Subtract would leave a zero-thickness wall\n\n" +
                "**Solutions:**\n" +
                "• Ensure bodies overlap by at least 0.01 mm\n" +
                "• Avoid exact face-to-face alignment\n" +
                "• Use a small offset (0.01 mm) if needed\n" +
                "• Check for coincident edges before boolean\n\n" +
                "📖 *Lesson: boolean-workflow (Intermediate tier)*"
        }
        return "**Boolean Operations: Combining Solids**\n\n" +
            "Booleans are the sculptor's tools of CAD — they add, carve, and intersect 3D solids.\n\n" +
            "**The Three Operations:**\n" +
            "• **Union**: Merges two solids into one (additive manufacturing concept)\n" +
            "• **Subtraction**: Cuts one solid from another (machining concept)\n" +
            "• **Intersection**: Keeps only the overlapping volume\n\n" +
            "**Engineering Analogy:**\n" +
            "Think of sculpting:\n" +
            "• Union = adding clay\n" +
            "• Subtraction = carving away\n" +
            "• Intersection = finding the common space\n\n" +
            "**Key Rule:** The solids must overlap. If they just touch at a face, the boolean is undefined.\n\n" +
            "**Typical Workflow:**\n" +
            "1. Create a base shape (e.g., a box)\n" +
            "2. Create a tool shape (e.g., a cylinder)\n" +
            "3. Position the tool where you want material removed\n" +
            "4. Apply Subtraction: box - cylinder = box with a hole\n\n" +
            "📖 *Lessons: boolean-ops (Intermediate), boolean-workflow (Intermediate)*\n\n" +
            "Would you like to see how booleans fail and how to fix them?"
    }

    private fun generateBooleanTroubleshooting(): String {
        return "**Boolean Failure Diagnosis**\n\n" +
            "When a boolean fails, the OCCT kernel returns a specific error. Here's how to diagnose:\n\n" +
            "**Error: \"Boolean operation failed\"**\n" +
            "→ Bodies don't overlap sufficiently. Add 0.01 mm overlap.\n\n" +
            "**Error: \"Result is null\"**\n" +
            "→ The operation produces an empty solid. Check if bodies actually intersect.\n\n" +
            "**Error: \"Non-manifold result\"**\n" +
            "→ The result would have zero-thickness walls or edges shared by more than 2 faces.\n\n" +
            "**Best Practice:** Always visualize the expected result before executing. If you can't picture what the result looks like, the boolean might be undefined."
    }

    private fun generateFilletChamferResponse(lower: String): String {
        if (lower.contains("chamfer")) {
            return "**Chamfers: Straight-Angle Edge Features**\n\n" +
                "A chamfer cuts a straight angle at an edge, typically at 45°.\n\n" +
                "**Parameters:**\n" +
                "• Distance: How far from the edge (e.g., 2 mm)\n" +
                "• Angle: Usually 45° (can be asymmetric)\n\n" +
                "**When to Use Chamfers:**\n" +
                "• Assembly clearance: Parts need to slide past each other\n" +
                "• Deburring: Sharp edges are dangerous in production\n" +
                "• Countersinks: Flat-head screws need chamfered holes\n" +
                "• Lead-ins: Parts that mate together need guiding angles\n\n" +
                "**Chamfer vs. Fillet:**\n" +
                "| Feature | Shape | Stress Effect | Cost |\n" +
                "|---|---|---|---|\n" +
                "| Fillet | Curved (radius) | Reduces stress 50%+ | More expensive |\n" +
                "| Chamfer | Straight (angle) | Moderate stress reduction | Cheaper |\n\n" +
                "📖 *Lesson: fillet-chamfer (Intermediate tier)*"
        }
        return "**Fillets and Chamfers: Detail Features**\n\n" +
            "These are the finishing touches that make parts functional and manufacturable.\n\n" +
            "**Fillets (Rounded Edges):**\n" +
            "• Radius: How much to round (e.g., R3 = 3 mm radius)\n" +
            "• Stress reduction: Fillets reduce stress concentration by 50%+\n" +
            "• Manufacturing: Required for castings and mouldings\n" +
            "• Aesthetics: Parts look more polished\n\n" +
            "**When to Use Which:**\n" +
            "• **Fillet**: Stress reduction, casting, aesthetics, fatigue-critical parts\n" +
            "• **Chamfer**: Assembly clearance, safety (deburring), countersinks\n\n" +
            "**Engineering Rule:** Always fillet internal corners. Sharp internal corners are stress concentrators that cause fatigue failure.\n\n" +
            "📖 *Lesson: fillet-chamfer (Intermediate tier)*\n\n" +
            "Want me to explain stress concentration factors in more detail?"
    }

    private fun generateHolePatternResponse(lower: String): String {
        return "**Holes and Patterns: Assembly Features**\n\n" +
            "**Standard Hole Sizes (Clearance for Metric Fasteners):**\n" +
            "| Fastener | Clearance Hole | Close Fit | Free Fit |\n" +
            "|---|---|---|---|\n" +
            "| M4 | 4.5 mm | 4.3 mm | 4.8 mm |\n" +
            "| M5 | 5.5 mm | 5.3 mm | 5.8 mm |\n" +
            "| M6 | 6.6 mm | 6.4 mm | 6.8 mm |\n" +
            "| M8 | 9.0 mm | 8.4 mm | 9.0 mm |\n" +
            "| M10 | 11.0 mm | 10.5 mm | 11.0 mm |\n\n" +
            "**Hole Types:**\n" +
            "• **Through**: Goes completely through the part\n" +
            "• **Blind**: Stops at a specified depth\n" +
            "• **Counterbore**: Socket head cap screw recess\n" +
            "• **Countersink**: Flat head screw recess\n" +
            "• **Tapped**: Internal threads for screw engagement\n\n" +
            "**Patterns:**\n" +
            "• **Linear**: Row or grid of holes (e.g., 4×3 grid)\n" +
            "• **Circular**: Bolt circle (PCD) for flanges\n\n" +
            "📖 *Lesson: hole-pattern (Intermediate tier)*"
    }

    private fun generateLoftResponse(lower: String): String {
        return "**Loft: Blending Between Profiles**\n\n" +
            "A loft creates a solid by blending between two or more cross-section profiles. " +
            "Think of it as morphing from one shape to another.\n\n" +
            "**How It Works:**\n" +
            "1. Define Profile 1 (e.g., a circle)\n" +
            "2. Define Profile 2 (e.g., a square)\n" +
            "3. The loft interpolates between them\n" +
            "4. The result is a smooth transitional solid\n\n" +
            "**Guide Curves:**\n" +
            "You can add guide curves to control how the loft transitions. Without guides, the loft takes the shortest path. With guides, you can create complex shapes like turbine blades.\n\n" +
            "**Common Applications:**\n" +
            "• Aerodynamic fairings (circle → airfoil)\n" +
            "• Pipe transitions (large pipe → small pipe)\n" +
            "• Consumer product shells (organic shapes)\n" +
            "• Turbine blades (complex cross-sections)\n\n" +
            "**Failure Modes:**\n" +
            "• Profiles have different numbers of vertices → add vertex to match\n" +
            "• Profiles are not on parallel planes → use guide curves\n" +
            "• Profiles twist → set alignment points\n\n" +
            "📖 *Lesson: loft-concepts (Intermediate tier)*\n\n" +
            "Would you like to know about sweep operations next?"
    }

    private fun generateSweepResponse(lower: String): String {
        return "**Sweep: Profile Along a Path**\n\n" +
            "A sweep moves a cross-section profile along a path curve. " +
            "Like squeezing toothpaste through a shaped opening.\n\n" +
            "**Parameters:**\n" +
            "• **Profile**: The cross-section shape (circle, rectangle, custom)\n" +
            "• **Path**: The curve the profile follows (line, arc, spline)\n" +
            "• **Orientation**: How the profile rotates along the path\n\n" +
            "**Orientation Options:**\n" +
            "• **Frenet**: Profile stays tangent to path (good for smooth curves)\n" +
            "• **Fixed**: Profile maintains global orientation\n" +
            "• **Guide surface**: Profile follows a surface normal\n\n" +
            "**Applications:**\n" +
            "• Pipes and tubes\n" +
            "• Cable trays\n" +
            "• Rail profiles\n" +
            "• Springs (helical sweep)\n" +
            "• Extruded aluminum profiles along curved paths\n\n" +
            "📖 *Lesson: sweep-concepts (Intermediate tier)*"
    }

    private fun generateAssemblyResponse(lower: String): String {
        if (lower.contains("dof") || lower.contains("degree") || lower.contains("freedom")) {
            return "**Degrees of Freedom (DOF) Analysis**\n\n" +
                "Every part in space has **6 DOF**: 3 translation (X, Y, Z) + 3 rotation (Rx, Ry, Rz).\n\n" +
                "**Constraint DOF Removal:**\n" +
                "| Constraint | DOF Removed | Remaining |\n" +
                "|---|---|---|\n" +
                "| Mate (coincident faces) | 1T + 2R | 3 DOF |\n" +
                "| Concentric (shared axis) | 2T + 2R | 2 DOF |\n" +
                "| Lock (ground) | 6 DOF | 0 DOF |\n" +
                "| Distance | 1T | 5 DOF |\n" +
                "| Angle | 1R | 5 DOF |\n\n" +
                "**Joint Types:**\n" +
                "• **Revolute**: 1 rotation (hinge, door)\n" +
                "• **Prismatic**: 1 translation (slider, piston)\n" +
                "• **Cylindrical**: 1R + 1T (shaft in bearing)\n" +
                "• **Spherical**: 3 rotations (ball joint, shoulder)\n\n" +
                "📖 *Lesson: constraints-joints (Intermediate tier)*"
        }
        return "**Assembly Modelling**\n\n" +
            "Assembly combines multiple parts with constraints to define their relative positions.\n\n" +
            "**The Assembly Workflow:**\n" +
            "1. Insert the first part (ground component — locked)\n" +
            "2. Insert additional parts\n" +
            "3. Apply constraints between parts\n" +
            "4. Verify the assembly moves correctly (if applicable)\n\n" +
            "**Common Constraints:**\n" +
            "• **Mate**: Two faces are coincident (touching)\n" +
            "• **Concentric**: Two cylindrical faces share an axis\n" +
            "• **Distance**: Two faces are separated by a specific distance\n" +
            "• **Angle**: Two faces form a specific angle\n\n" +
            "**Key Concept:** The goal is to remove all 6 DOF for each part (fully constrained). " +
            "Over-constrained assemblies cause errors; under-constrained assemblies have unwanted motion.\n\n" +
            "📖 *Lessons: assembly-intro, constraints-joints (Intermediate tier)*"
    }

    private fun generateMaterialResponse(lower: String): String {
        if (lower.contains("select") || lower.contains("choose") || lower.contains("which") || lower.contains("recommend")) {
            return "**Material Selection Guide**\n\n" +
                "**Step 1: Identify Requirements**\n" +
                "• Load: How much force? (determines yield strength needed)\n" +
                "• Weight: Is mass critical? (aerospace → aluminium/titanium)\n" +
                "• Environment: Corrosion? Temperature? Chemicals?\n" +
                "• Cost: Budget constraints?\n" +
                "• Manufacturing: Machining? Casting? 3D printing?\n\n" +
                "**Step 2: Material Candidates**\n" +
                "| Application | Material | Why |\n" +
                "|---|---|---|\n" +
                "| Structural frame | Steel (S355) | High strength, low cost |\n" +
                "| Aerospace bracket | Aluminium (7075-T6) | Light, strong, machinable |\n" +
                "| Medical implant | Titanium (Ti-6Al-4V) | Biocompatible, corrosion resistant |\n" +
                "| Consumer housing | ABS/PLA (polymer) | Cheap, 3D printable |\n" +
                "| High-temp exhaust | Inconel 718 | Maintains strength at 700°C |\n\n" +
                "📖 *Lesson: material-selection (Advanced tier)*"
        }
        return "**Engineering Materials — Properties and Selection**\n\n" +
            "**Key Properties:**\n" +
            "• **Yield Strength (σ_y)**: Stress at permanent deformation\n" +
            "• **Young's Modulus (E)**: Stiffness (resistance to elastic deformation)\n" +
            "• **Density (ρ)**: Mass per volume\n" +
            "• **Poisson's Ratio (ν)**: Lateral strain / axial strain (≈0.3 for metals)\n\n" +
            "**Common Materials:**\n" +
            "| Material | σ_y (MPa) | E (GPa) | ρ (kg/m³) | Use Case |\n" +
            "|---|---|---|---|---|\n" +
            "| Steel S355 | 355 | 210 | 7850 | Structures, frames |\n" +
            "| Al 6061-T6 | 276 | 69 | 2700 | Aerospace, enclosures |\n" +
            "| Ti-6Al-4V | 880 | 114 | 4430 | Aerospace, medical |\n" +
            "| Copper C110 | 210 | 117 | 8960 | Electrical, heat exchangers |\n" +
            "| ABS | 40 | 2.3 | 1050 | Prototypes, housings |\n\n" +
            "📖 *Lesson: material-selection (Advanced tier)*\n\n" +
            "Ask me about a specific application and I'll recommend materials!"
    }

    private fun generateFEAResponse(lower: String): String {
        if (lower.contains("safety") || lower.contains("factor")) {
            return "**Safety Factor Calculation**\n\n" +
                "**Formula:**\n" +
                "```\n" +
                "Safety Factor (n) = σ_yield / σ_von_mises\n" +
                "```\n\n" +
                "**Interpretation:**\n" +
                "• n > 2.0: Very safe (conservative design)\n" +
                "• n = 1.5–2.0: Standard for most applications\n" +
                "• n = 1.2–1.5: Acceptable for weight-critical designs\n" +
                "• n < 1.2: Risk of failure — redesign needed\n" +
                "• n < 1.0: **FAILURE** — stress exceeds yield\n\n" +
                "**Example:**\n" +
                "Steel bracket (σ_y = 355 MPa) with FEA showing σ_VM = 180 MPa:\n" +
                "```\n" +
                "n = 355 / 180 = 1.97 → Safe (good margin)\n" +
                "```\n\n" +
                "📖 *Lesson: fea-intro (Advanced tier)*"
        }
        return "**Finite Element Analysis (FEA) — Complete Guide**\n\n" +
            "FEA predicts how parts behave under load by dividing the geometry into small elements.\n\n" +
            "**The FEA Process:**\n" +
            "1. **Mesh**: Divide geometry into tetrahedral or hexahedral elements\n" +
            "2. **Material**: Assign material properties (E, ν, ρ)\n" +
            "3. **Boundary Conditions**: Fix constrained faces\n" +
            "4. **Loads**: Apply forces, pressures, or moments\n" +
            "5. **Solve**: The solver computes displacement and stress\n" +
            "6. **Interpret**: Check Von Mises stress vs. yield strength\n\n" +
            "**Mesh Types:**\n" +
            "| Type | Elements | Best For |\n" +
            "|---|---|---|\n" +
            "| Tetrahedral (Tet) | 4-node | Complex geometry |\n" +
            "| Hexahedral (Hex) | 8-node | Regular shapes (more accurate) |\n" +
            "| Shell | 2D | Thin-walled structures |\n" +
            "| Beam | 1D | Structural members |\n\n" +
            "**Critical Rule:** Always validate FEA with hand calculations. FEA is only as good as the model.\n\n" +
            "📖 *Lesson: fea-intro (Advanced tier)*"
    }

    private fun generateNURBSResponse(lower: String): String {
        if (lower.contains("continuity") || lower.contains("g0") || lower.contains("g1") || lower.contains("g2") || lower.contains("g3")) {
            return "**Curvature Continuity — G0 to G3**\n\n" +
                "| Level | Name | Description | Visual Effect | Use Case |\n" +
                "|---|---|---|---|---|\n" +
                "| G0 | Position | Shared endpoint | Sharp corner | Basic geometry |\n" +
                "| G1 | Tangent | Shared tangent direction | Smooth direction | General surfaces |\n" +
                "| G2 | Curvature | Shared curvature value | Smooth reflection | Automotive (Class A) |\n" +
                "| G3 | Acceleration | Shared curvature rate of change | Ultra-smooth | Premium surfaces |\n\n" +
                "**Why It Matters:**\n" +
                "• G0: Visible seam, light reflects differently on each side\n" +
                "• G1: Smooth to the eye, but light reflection shows a kink\n" +
                "• G2: Light reflection is smooth — required for car body panels\n" +
                "• G3: Perfectly smooth — used for luxury product surfaces\n\n" +
                "📖 *Lesson: nurbs-curves (Advanced tier)*"
        }
        return "**NURBS: Non-Uniform Rational B-Splines**\n\n" +
            "NURBS are the mathematical foundation of professional CAD surfaces.\n\n" +
            "**Key Components:**\n" +
            "• **Control Points**: Define the shape (curve passes near them, not through them)\n" +
            "• **Weights**: Pull the curve toward/away from control points\n" +
            "• **Knot Vector**: Defines the influence of each control point\n" +
            "• **Degree**: Polynomial degree (3 = cubic, most common)\n\n" +
            "**Why NURBS?**\n" +
            "• Exact representation of circles, spheres, cylinders\n" +
            "• Smooth curvature control\n" +
            "• Industry standard (STEP, IGES, SAT all use NURBS)\n" +
            "• Compact representation of complex shapes\n\n" +
            "📖 *Lesson: nurbs-curves (Advanced tier)*\n\n" +
            "Want to learn about curvature continuity (G0–G3)?"
    }

    private fun generateCAMResponse(lower: String): String {
        if (lower.contains("g-code") || lower.contains("gcode") || lower.contains("code")) {
            return "**G-code Reference — Essential Commands**\n\n" +
                "**Motion Commands:**\n" +
                "| Code | Function | Example |\n" +
                "|---|---|---|\n" +
                "| G00 | Rapid move (positioning) | G00 X50 Y30 |\n" +
                "| G01 | Linear cut at feed rate | G01 X100 F200 |\n" +
                "| G02 | Clockwise arc | G02 X50 Y50 R25 |\n" +
                "| G03 | Counter-clockwise arc | G03 X50 Y50 R25 |\n\n" +
                "**Setting Commands:**\n" +
                "| Code | Function |\n" +
                "|---|---|\n" +
                "| G17 | XY plane selection |\n" +
                "| G20 | Inch mode |\n" +
                "| G21 | Metric mode |\n" +
                "| G90 | Absolute positioning |\n" +
                "| G91 | Incremental positioning |\n" +
                "| M03 | Spindle on (CW) |\n" +
                "| M05 | Spindle off |\n" +
                "| M08 | Coolant on |\n" +
                "| M09 | Coolant off |\n" +
                "| M30 | Program end |\n\n" +
                "📖 *Lesson: toolpath-basics (Advanced tier)*"
        }
        return "**CAM: From Digital Design to Physical Part**\n\n" +
            "CAM (Computer-Aided Manufacturing) bridges CAD geometry to CNC machines.\n\n" +
            "**CNC Operations:**\n" +
            "• **Milling**: Rotating tool cuts stationary workpiece\n" +
            "• **Turning**: Rotating workpiece cut by stationary tool\n" +
            "• **Drilling**: Rotating tool creates holes\n\n" +
            "**Toolpath Strategy:**\n" +
            "| Phase | Stepover | Purpose |\n" +
            "|---|---|---|\n" +
            "| Roughing | 50–80% | Bulk material removal |\n" +
            "| Semi-finish | 20–30% | Prepare for finishing |\n" +
            "| Finishing | 5–15% | Final surface quality |\n\n" +
            "**Feeds and Speeds (Aluminium 6061):**\n" +
            "• Spindle speed: 8000–12000 RPM\n" +
            "• Feed rate: 1000–3000 mm/min\n" +
            "• Depth of cut: 1–3 mm (roughing), 0.2–0.5 mm (finishing)\n\n" +
            "**DFM Rules:**\n" +
            "• Minimum internal radius = tool radius\n" +
            "• Avoid deep narrow slots (tool deflection)\n" +
            "• Design for 3-axis access where possible\n\n" +
            "📖 *Lessons: cam-intro, toolpath-basics (Advanced tier)*"
    }

    private fun generateToleranceResponse(lower: String): String {
        return "**Tolerances and GD&T**\n\n" +
            "**Standard Tolerances:**\n" +
            "| Grade | Tolerance | Manufacturing Method | Cost |\n" +
            "|---|---|---|---|\n" +
            "| Loose | ±0.5 mm | Rough machining | Low |\n" +
            "| Standard | ±0.1 mm | CNC machining | Medium |\n" +
            "| Tight | ±0.025 mm | Precision machining | High |\n" +
            "| Very tight | ±0.005 mm | Grinding/lapping | Very high |\n\n" +
            "**GD&T Controls (ASME Y14.5):**\n" +
            "• **Form**: Flatness, roundness, cylindricity\n" +
            "• **Orientation**: Perpendicularity, parallelism, angularity\n" +
            "• **Location**: Position, concentricity, symmetry\n" +
            "• **Runout**: Circular runout, total runout\n" +
            "• **Profile**: Profile of a line, profile of a surface\n\n" +
            "**Tolerance Stack-Up:**\n" +
            "When features depend on each other, tolerances accumulate:\n" +
            "```\n" +
            "Total tolerance = √(t₁² + t₂² + ... + tₙ²)  (RSS method)\n" +
            "```\n\n" +
            "📖 *Lessons: cam-intro, toolpath-basics (Advanced tier)*"
    }

    private fun generateUnitResponse(lower: String): String {
        return "**Engineering Units — SI System**\n\n" +
            "**Base Units:**\n" +
            "| Quantity | Unit | Symbol | CAD Usage |\n" +
            "|---|---|---|---|\n" +
            "| Length | metre | m | Usually mm in CAD |\n" +
            "| Mass | kilogram | kg | Material properties |\n" +
            "| Time | second | s | Dynamic analysis |\n" +
            "| Temperature | kelvin | K | Thermal analysis |\n" +
            "| Force | newton | N | Loads and reactions |\n" +
            "| Pressure | pascal | Pa | Stress (usually MPa) |\n\n" +
            "**Critical Conversions:**\n" +
            "• 1 m = 1000 mm = 100 cm\n" +
            "• 1 inch = 25.4 mm\n" +
            "• 1 foot = 304.8 mm\n" +
            "• 1 MPa = 1 N/mm² = 145 psi\n" +
            "• 1 GPa = 1000 MPa\n\n" +
            "**⚠️ Warning:** Unit consistency is critical in CAD. A model in inches exported to a mm system will be 25.4× too large. Always verify units before modelling!\n\n" +
            "📖 *Lesson: units-conventions (Beginner tier)*"
    }

    private fun generateDesignIntentResponse(lower: String): String {
        return "**Design Intent: The Engineering Mindset**\n\n" +
            "Design intent means your dimensions encode *engineering requirements*, not just numbers.\n\n" +
            "**Example: Bracket Design**\n" +
            "• ❌ Bad: \"Width = 100 mm\" (arbitrary number)\n" +
            "• ✅ Good: \"Width = Component_Width + 2 × Clearance\" (driven by requirement)\n\n" +
            "**Why It Matters:**\n" +
            "• When the component changes, the bracket updates automatically\n" +
            "• Other engineers understand *why* each dimension exists\n" +
            "• The model is easy to modify without breaking\n\n" +
            "**Parametric Modelling Principles:**\n" +
            "1. Critical dimensions are explicit (not implied)\n" +
            "2. Features are related to each other (not independent)\n" +
            "3. The model degrades gracefully when parameters change\n" +
            "4. Sketches are fully constrained (all dimensions defined)\n\n" +
            "📖 *Lesson: design-intent (Beginner tier)*"
    }

    private fun generateShellDraftResponse(lower: String): String {
        if (lower.contains("draft")) {
            return "**Draft Angle: Taper for Manufacturing**\n\n" +
                "A draft angle applies a taper to vertical walls during extrusion or shell operations.\n\n" +
                "**Why Draft Is Needed:**\n" +
                "• Injection moulding: Part must release from the mould\n" +
                "• Castings: Same mould-release requirement\n" +
                "• Deep drawing: Prevents tearing\n\n" +
                "**Draft Guidelines:**\n" +
                "| Process | Minimum Draft | Typical |\n" +
                "|---|---|---|\n" +
                "| Injection moulding | 0.5° | 1°–3° |\n" +
                "| Die casting | 1° | 2°–5° |\n" +
                "| Sand casting | 1° | 3°–5° |\n" +
                "| Machining | 0° | 0° (no draft needed) |\n\n" +
                "📖 *Lesson: extrusion-concepts (Beginner tier)*"
        }
        return "**Shell: Hollowing a Solid**\n\n" +
            "A shell operation removes material from inside a solid, leaving a thin wall.\n\n" +
            "**Parameters:**\n" +
            "• Wall thickness: How thick the remaining shell is (e.g., 2 mm)\n" +
            "• Open face: Which face to remove (the opening)\n\n" +
            "**Applications:**\n" +
            "• Plastic housings (injection moulded)\n" +
            "• Containers and bottles\n" +
            "• Lightweight structural parts\n" +
            "• Heat sinks (thin fins)\n\n" +
            "**Design Rules:**\n" +
            "• Minimum wall thickness: 0.8 mm (moulding), 1.5 mm (casting)\n" +
            "• Uniform wall thickness prevents warping\n" +
            "• Add ribs for stiffness instead of thicker walls"
    }

    private fun generateQuizResponse(lower: String): String {
        return "**Quizzes and Assessments in ZylForge**\n\n" +
            "Each lesson includes a knowledge check quiz at the end.\n\n" +
            "**Quiz Features:**\n" +
            "• Multiple-choice questions with explanations\n" +
            "• Numeric input questions for calculations\n" +
            "• True/false questions for concept verification\n" +
            "• Immediate feedback with correct answers\n\n" +
            "**How to Take a Quiz:**\n" +
            "1. Open a lesson from the **Learn** section\n" +
            "2. Navigate through all lesson sections\n" +
            "3. The quiz is the last section\n" +
            "4. Answer all questions, then tap **Check Answers**\n" +
            "5. Review explanations for any incorrect answers\n\n" +
            "**Course-Level Assessments:**\n" +
            "Some courses have additional assessments that test across multiple lessons.\n\n" +
            "**Tip:** If you struggle with a quiz, ask me about the topic — I'll explain it in detail!"
    }

    private fun generateCertificateResponse(lower: String): String {
        return "**Progress Tracking and Certification**\n\n" +
            "**Your Learning Journey:**\n" +
            "1. Complete individual lessons (text + quiz + exercises)\n" +
            "2. Complete all lessons in a module\n" +
            "3. Complete all modules in a course\n" +
            "4. Complete all courses in the learning path\n\n" +
            "**Progress Dashboard:**\n" +
            "Access your progress from the **Learn** screen → **My Progress** button.\n" +
            "It shows:\n" +
            "• Overall path completion percentage\n" +
            "• Per-course progress bars\n" +
            "• Per-module lesson completion status\n" +
            "• Assessment scores\n\n" +
            "**Enterprise Certification:**\n" +
            "For institutional users, ZylForge supports HMAC-signed completion attestations. " +
            "These are cryptographically verified certificates that prove course completion."
    }

    private fun generateLessonNavigationResponse(lower: String): String {
        return "**ZylForge Curriculum Structure**\n\n" +
            "**10 Courses across 3 Tiers:**\n\n" +
            "**🟢 Beginner (3 courses, FREE):**\n" +
            "1. CAD Foundations — Coordinate systems, units\n" +
            "2. Primitive Modelling — Basic shapes, design intent\n" +
            "3. Profile to Form — Extrusion concepts and practice\n\n" +
            "**🟡 Intermediate (4 courses):**\n" +
            "4. Boolean Operations — Union, subtraction, intersection (FREE)\n" +
            "5. Detail Features — Fillets, chamfers, holes, patterns (FREE)\n" +
            "6. Loft & Sweep — Advanced modelling (PRO)\n" +
            "7. Assembly & Constraints — Multi-part design (PRO)\n\n" +
            "**🔴 Advanced (3 courses):**\n" +
            "8. Engineering Analysis — Materials, FEA (PRO)\n" +
            "9. Surface Modelling — NURBS, surface ops (ENTERPRISE)\n" +
            "10. CAM & Manufacturing — CNC, G-code (ENTERPRISE)\n\n" +
            "Navigate to **Learn** to start your journey!"
    }

    private fun generateCalculationResponse(lower: String): String {
        return "**Engineering Calculations I Can Help With:**\n\n" +
            "**Stress & Safety:**\n" +
            "• σ = F/A (simple stress)\n" +
            "• n = σ_y / σ_VM (safety factor)\n" +
            "• δ = FL/AE (axial deformation)\n\n" +
            "**Beam Bending:**\n" +
            "• M = F × L (moment)\n" +
            "• σ = M × c / I (bending stress)\n" +
            "• I = b×h³/12 (rectangular moment of inertia)\n\n" +
            "**Material Properties:**\n" +
            "• ρ = m/V (density)\n" +
            "• E = σ/ε (Young's modulus)\n" +
            "• ν = -ε_lateral/ε_axial (Poisson's ratio)\n\n" +
            "**Manufacturing:**\n" +
            "• V_c = π × D × N / 1000 (cutting speed)\n" +
            "• f = f_z × z × N (feed rate)\n\n" +
            "Describe your problem and I'll walk through the calculation step by step!"
    }

    private fun generateIntelligentDefault(userMessage: String, lower: String): String {
        // Try to be helpful even when no specific topic matches
        return when {
            lower.length < 5 -> "Could you provide more detail? I'm here to help with any CAD, engineering, or manufacturing question."

            lower.contains("thank") -> "You're welcome! Feel free to ask anything else about CAD, engineering, or manufacturing. I'm here to help you learn! 🎓"

            lower.contains("bye") || lower.contains("goodbye") -> "Goodbye! Keep exploring the ZylForge curriculum. Remember: practice makes perfect in CAD. See you next time! 👋"

            else -> "That's an interesting question! Let me think about the best way to help.\n\n" +
                "I'm most effective when you ask about:\n" +
                "• **CAD operations**: \"How does extrusion work?\"\n" +
                "• **Engineering concepts**: \"What is Von Mises stress?\"\n" +
                "• **Manufacturing**: \"What G-code do I need for milling?\"\n" +
                "• **Material selection**: \"What material should I use for...?\"\n" +
                "• **Calculations**: \"Calculate the safety factor for...\"\n\n" +
                "Could you rephrase your question, or would you like me to suggest topics based on the curriculum?"
        }
    }
}
