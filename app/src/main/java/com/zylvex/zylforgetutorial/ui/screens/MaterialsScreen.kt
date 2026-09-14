package com.zylvex.zylforgetutorial.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.zylvex.zylforgetutorial.ui.theme.*

// ─── Data Model ────────────────────────────────────────────────────────────────

data class EngineeringMaterial(
    val name: String,
    val category: String,
    val density: Double,           // kg/m³
    val yieldStrength: Double,     // MPa
    val youngsModulus: Double,     // GPa
    val poissonsRatio: Double,
    val ultimateTensile: Double,   // MPa
    val elongation: Double,        // %
    val hardness: String,          // Brinell or Rockwell
    val meltingPoint: Int,         // °C
    val thermalConductivity: Double, // W/m·K
    val color: Color,
    val description: String,
    val commonUses: List<String>,
)

// ─── Full Materials Database (50 materials, 10 categories) ─────────────────────

private val materials = listOf(
    // ── STEEL (6) ──────────────────────────────────────────────────────────────
    EngineeringMaterial("Structural Steel (A36)", "Steel", 7850.0, 250.0, 200.0, 0.26, 400.0, 20.0, "119 HB", 1425, 50.2,
        Color(0xFF71717A), "General-purpose carbon steel for structural shapes, plates, and bars. The workhorse of construction and manufacturing.",
        listOf("Building frames", "Bridges", "Machine bases", "Welded structures")),
    EngineeringMaterial("Stainless Steel 304", "Steel", 8000.0, 215.0, 193.0, 0.29, 505.0, 40.0, "170 HB", 1450, 16.2,
        Color(0xFF94A3B8), "Austenitic stainless steel with excellent corrosion resistance and formability. The most widely used stainless grade.",
        listOf("Food processing equipment", "Chemical tanks", "Kitchen appliances", "Architectural trim")),
    EngineeringMaterial("Stainless Steel 316L", "Steel", 8000.0, 205.0, 193.0, 0.29, 515.0, 40.0, "170 HB", 1400, 16.3,
        Color(0xFF94A3B8), "Low-carbon 316 variant with superior corrosion resistance, especially to chlorides and marine environments.",
        listOf("Marine hardware", "Medical implants", "Pharmaceutical equipment", "Chemical processing")),
    EngineeringMaterial("Tool Steel D2", "Steel", 7700.0, 1600.0, 210.0, 0.28, 1900.0, 8.0, "62 HRC", 1420, 20.0,
        Color(0xFF64748B), "High-carbon, high-chromium cold-work tool steel with excellent wear resistance and edge retention.",
        listOf("Stamping dies", "Cutting tools", "Shear blades", "Thread rolling dies")),
    EngineeringMaterial("Spring Steel (1095)", "Steel", 7850.0, 525.0, 200.0, 0.27, 860.0, 10.0, "55 HRC", 1480, 48.0,
        Color(0xFF78716C), "High-carbon spring steel that can be heat-treated to high hardness. Excellent elastic properties.",
        listOf("Leaf springs", "Coil springs", "Hand tools", "Blades")),
    EngineeringMaterial("HSLA Steel (A572)", "Steel", 7850.0, 345.0, 200.0, 0.28, 450.0, 18.0, "135 HB", 1460, 48.0,
        Color(0xFF71717A), "High-strength low-alloy steel with better strength-to-weight ratio than A36. Uses micro-alloying for strength.",
        listOf("Heavy construction", "Transmission towers", "Freight cars", "Off-road equipment")),

    // ── ALUMINIUM (5) ──────────────────────────────────────────────────────────
    EngineeringMaterial("Aluminium 6061-T6", "Aluminium", 2700.0, 276.0, 68.9, 0.33, 310.0, 12.0, "95 HB", 582, 167.0,
        Color(0xFFD4D4D8), "The most versatile aluminium alloy. Good strength, corrosion resistance, and machinability. Heat-treatable.",
        listOf("Aircraft structures", "Bicycle frames", "Marine fittings", "Electronic enclosures")),
    EngineeringMaterial("Aluminium 7075-T6", "Aluminium", 2810.0, 503.0, 71.7, 0.33, 572.0, 11.0, "150 HB", 635, 130.0,
        Color(0xFFD4D4D8), "Aircraft-grade aluminium with very high strength. Zinc as primary alloying element. Not weldable.",
        listOf("Aircraft wing spars", "Climbing equipment", "Bicycle components", "Firearms receivers")),
    EngineeringMaterial("Aluminium 2024-T3", "Aluminium", 2780.0, 345.0, 73.1, 0.33, 483.0, 18.0, "120 HB", 502, 121.0,
        Color(0xFFD4D4D8), "Copper-alloyed aluminium with excellent fatigue resistance. Primary structural aircraft alloy since the 1930s.",
        listOf("Aircraft fuselage skins", "Wing tension members", "Rivet fasteners")),
    EngineeringMaterial("Aluminium 5052-H32", "Aluminium", 2680.0, 193.0, 70.3, 0.33, 228.0, 12.0, "60 HB", 607, 138.0,
        Color(0xFFD4D4D8), "Non-heat-treatable marine-grade alloy with excellent corrosion resistance. Good formability and weldability.",
        listOf("Fuel tanks", "Marine hardware", "Pressure vessels", "Electronic chassis")),
    EngineeringMaterial("Cast Aluminium A356", "Aluminium", 2680.0, 165.0, 72.4, 0.33, 228.0, 5.0, "75 HB", 615, 151.0,
        Color(0xFFD4D4D8), "Hypoeutectic aluminium-silicon casting alloy. Excellent castability, good strength when T6 heat-treated.",
        listOf("Engine blocks", "Wheels", "Pump housings", "Aerospace castings")),

    // ── TITANIUM (3) ───────────────────────────────────────────────────────────
    EngineeringMaterial("Titanium Ti-6Al-4V", "Titanium", 4430.0, 880.0, 113.8, 0.34, 950.0, 14.0, "36 HRC", 1660, 6.7,
        Color(0xFF6B7280), "The workhorse titanium alloy — 50% of all titanium production. Excellent strength-to-weight and corrosion resistance.",
        listOf("Aerospace structural", "Medical implants", "Marine fasteners", "Chemical processing")),
    EngineeringMaterial("Titanium CP Grade 2", "Titanium", 4510.0, 275.0, 105.0, 0.34, 345.0, 20.0, "80 HB", 1670, 16.4,
        Color(0xFF6B7280), "Commercially pure titanium. Excellent corrosion resistance and formability. Lower strength than alloys.",
        listOf("Chemical processing", "Desalination plants", "Medical devices", "Heat exchangers")),
    EngineeringMaterial("Titanium Ti-6Al-2Sn", "Titanium", 4480.0, 800.0, 110.0, 0.34, 860.0, 15.0, "34 HRC", 1600, 7.5,
        Color(0xFF6B7280), "Near-alpha titanium alloy with excellent creep resistance at elevated temperatures up to 540°C.",
        listOf("Jet engine compressor blades", "Airframe structures", "Military aircraft")),

    // ── COPPER (4) ─────────────────────────────────────────────────────────────
    EngineeringMaterial("Copper C110 (ETP)", "Copper", 8960.0, 69.0, 117.0, 0.34, 221.0, 45.0, "42 HB", 1083, 388.0,
        Color(0xFFB45309), "Electrolytic tough pitch copper. Highest electrical conductivity of any engineering metal. 101% IACS.",
        listOf("Electrical wiring", "Bus bars", "Transformer windings", "PCB traces")),
    EngineeringMaterial("Brass C360", "Copper", 8500.0, 125.0, 97.0, 0.34, 340.0, 18.0, "78 HB", 900, 115.0,
        Color(0xFFF59E0B), "Free-machining brass with 3% lead for excellent chip breaking. The most machinable copper alloy.",
        listOf("Precision screws", "Valve stems", "Gears", "Plumbing fittings")),
    EngineeringMaterial("Phosphor Bronze C510", "Copper", 8860.0, 165.0, 110.0, 0.34, 380.0, 20.0, "85 HB", 1050, 62.0,
        Color(0xFFD97706), "Tin-phosphorus bronze with excellent fatigue resistance, spring properties, and corrosion resistance.",
        listOf("Springs", "Bearings", "Electrical connectors", "Bellows")),
    EngineeringMaterial("Beryllium Copper C172", "Copper", 8250.0, 965.0, 128.0, 0.30, 1172.0, 5.0, "38 HRC", 980, 105.0,
        Color(0xFFA16207), "Highest strength copper alloy. Non-sparking, non-magnetic. Can be precipitation hardened to 40 HRC.",
        listOf("Non-sparking tools", "Mould inserts", "Aerospace connectors", "Oil well instruments")),

    // ── SUPERALLOY (4) ─────────────────────────────────────────────────────────
    EngineeringMaterial("Inconel 718", "Superalloy", 8190.0, 1035.0, 200.0, 0.30, 1240.0, 12.0, "36 HRC", 1336, 11.4,
        Color(0xFF475569), "Nickel-chromium precipitation-hardened superalloy. Maintains strength at temperatures up to 700°C. Good weldability.",
        listOf("Jet engine turbine discs", "Rocket motors", "Nuclear reactor cores", "Oil & gas wellheads")),
    EngineeringMaterial("Hastelloy C-276", "Superalloy", 8890.0, 310.0, 206.0, 0.30, 785.0, 40.0, "180 HB", 1370, 10.2,
        Color(0xFF475569), "Nickel-molybdenum-chromium superalloy with outstanding corrosion resistance to the most aggressive media.",
        listOf("Flue gas desulphurisation", "Chemical reactors", "Pharmaceutical processing", "Waste treatment")),
    EngineeringMaterial("Waspaloy", "Superalloy", 8230.0, 795.0, 211.0, 0.29, 1120.0, 15.0, "38 HRC", 1330, 11.3,
        Color(0xFF475569), "Nickel-cobalt-chromium superalloy for turbine engine components requiring high strength at 870°C.",
        listOf("Turbine blades", "Turbine discs", "Afterburner components", "Fasteners")),
    EngineeringMaterial("Nimonic 80A", "Superalloy", 8160.0, 520.0, 207.0, 0.29, 880.0, 20.0, "250 HB", 1370, 11.0,
        Color(0xFF475569), "Nickel-chromium alloy hardened by titanium and aluminium additions. Excellent creep resistance at 815°C.",
        listOf("Gas turbine blades", "Nuclear boilers", "Exhaust valves", "Heat treatment fixtures")),

    // ── COMPOSITE (4) ──────────────────────────────────────────────────────────
    EngineeringMaterial("Carbon Fibre UD (T700)", "Composite", 1600.0, 0.0, 135.0, 0.30, 0.0, 0.0, "N/A", 350, 8.0,
        Color(0xFF1C1917), "Unidirectional carbon fibre reinforced polymer. Specific strength 5× that of steel at 1/5 the weight.",
        listOf("Aerospace structures", "Formula 1 chassis", "Tennis rackets", "Wind turbine blades")),
    EngineeringMaterial("Glass Fibre GFRP", "Composite", 1900.0, 0.0, 20.0, 0.28, 0.0, 0.0, "N/A", 250, 0.4,
        Color(0xFFD4D4D8), "Glass fibre reinforced polymer. Lower strength than CFRP but much cheaper. Good electrical insulation.",
        listOf("Boat hulls", "Storage tanks", "Automotive body panels", "Printed circuit boards")),
    EngineeringMaterial("Kevlar 49 (Aramid)", "Composite", 1440.0, 0.0, 76.0, 0.36, 0.0, 0.0, "N/A", 427, 0.4,
        Color(0xFFF59E0B), "Aramid fibre composite with exceptional impact resistance and energy absorption. Five times stronger than steel per weight.",
        listOf("Ballistic armour", "Aircraft panels", "Ropes & cables", "Sporting goods")),
    EngineeringMaterial("Basalt Fibre", "Composite", 2650.0, 0.0, 89.0, 0.26, 0.0, 0.0, "N/A", 1450, 0.3,
        Color(0xFF44403C), "Volcanic rock fibre with properties between glass and carbon fibre. Environmentally friendly — no chemical additives.",
        listOf("Bridge reinforcement", "Pipe rebar", "Automotive brake pads", "Fire-resistant panels")),

    // ── POLYMER (7) ────────────────────────────────────────────────────────────
    EngineeringMaterial("PEEK", "Polymer", 1310.0, 100.0, 3.6, 0.38, 120.0, 30.0, "Shore D 85", 343, 0.25,
        Color(0xFF78716C), "Polyetheretherketone — the highest performance engineering thermoplastic. Chemically resistant to 260°C continuous.",
        listOf("Aerospace bearings", "Medical implants", "Semiconductor parts", "Oil & gas seals")),
    EngineeringMaterial("PTFE (Teflon)", "Polymer", 2150.0, 15.0, 0.5, 0.46, 25.0, 300.0, "Shore D 55", 327, 0.25,
        Color(0xFFE4E4E7), "Polytetrafluoroethylene — lowest friction coefficient of any solid. Virtually chemically inert. Non-stick.",
        listOf("Non-stick coatings", "Chemical seals", "Bearings", "Gaskets")),
    EngineeringMaterial("Nylon 6/6", "Polymer", 1140.0, 70.0, 2.9, 0.40, 85.0, 30.0, "Rockwell R 120", 264, 0.25,
        Color(0xFFEC4899), "The most widely used engineering thermoplastic. Excellent wear resistance, toughness, and self-lubricating properties.",
        listOf("Gears", "Bearings", "Cable ties", "Automotive intake manifolds")),
    EngineeringMaterial("Polycarbonate", "Polymer", 1200.0, 65.0, 2.4, 0.37, 75.0, 100.0, "Rockwell R 125", 267, 0.20,
        Color(0xFF22D3EE), "Transparent engineering thermoplastic with 250× the impact resistance of glass. UV-stabilised grades available.",
        listOf("Safety glazing", "Eyewear lenses", "Machine guards", "LED light covers")),
    EngineeringMaterial("ABS", "Polymer", 1050.0, 45.0, 2.3, 0.35, 55.0, 30.0, "Rockwell R 110", 230, 0.17,
        Color(0xFFF4F4F5), "Acrylonitrile butadiene styrene — the prototyping and 3D printing material. Good impact strength, easily machined.",
        listOf("3D printing filament", "Lego bricks", "Automotive trim", "Appliance housings")),
    EngineeringMaterial("Delrin (POM)", "Polymer", 1410.0, 70.0, 3.2, 0.37, 85.0, 35.0, "Rockwell M 90", 175, 0.37,
        Color(0xFFE4E4E7), "Polyoxymethylene — acetal homopolymer with excellent dimensional stability, low friction, and high fatigue resistance.",
        listOf("Precision gears", "Zippers", "Fuel system components", "Conveyor links")),
    EngineeringMaterial("UHMWPE", "Polymer", 930.0, 20.0, 0.8, 0.42, 40.0, 350.0, "Shore D 64", 136, 0.42,
        Color(0xFFF4F4F5), "Ultra-high molecular weight polyethylene. Extremely wear-resistant and self-lubricating. Higher abrasion resistance than steel.",
        listOf("Joint replacements", "Cutting boards", "Conveyor belt liners", "Bulletproof vests")),

    // ── CERAMIC (3) ────────────────────────────────────────────────────────────
    EngineeringMaterial("Alumina (Al₂O₃)", "Ceramic", 3950.0, 0.0, 370.0, 0.22, 310.0, 0.0, "1500 HV", 2072, 25.0,
        Color(0xFFF4F4F5), "The most widely used engineering ceramic. Extreme hardness, wear resistance, and electrical insulation at high temperature.",
        listOf("Cutting tool inserts", "Spark plug insulators", "Hip joint replacements", "Wear-resistant linings")),
    EngineeringMaterial("Silicon Carbide (SiC)", "Ceramic", 3210.0, 0.0, 410.0, 0.17, 500.0, 0.0, "2500 HV", 2730, 120.0,
        Color(0xFF1C1917), "Harder than alumina with excellent thermal conductivity. Used where extreme wear and high temperature combine.",
        listOf("Sandblast nozzles", "High-temperature heat exchangers", "Semiconductor wafers", "Bulletproof plates")),
    EngineeringMaterial("Zirconia (ZrO₂)", "Ceramic", 6050.0, 0.0, 210.0, 0.31, 900.0, 0.0, "1200 HV", 2715, 2.0,
        Color(0xFFECFDF5), "Toughness transformation ceramic — the only ceramic that resists crack propagation. Bio-compatible and aesthetically white.",
        listOf("Dental crowns", "Cutting blades", "Fuel cell electrolyte", "Luxury watch cases")),

    // ── CAST IRON (3) ──────────────────────────────────────────────────────────
    EngineeringMaterial("Grey Cast Iron", "Cast Iron", 7200.0, 130.0, 100.0, 0.26, 200.0, 0.5, "180 HB", 1200, 46.0,
        Color(0xFF57534E), "The classic cast iron — graphite flakes give excellent vibration damping and machinability. Brittle but cheap to produce.",
        listOf("Engine blocks", "Machine tool beds", "Pipe fittings", "Brake discs")),
    EngineeringMaterial("Ductile Iron (GGG-50)", "Cast Iron", 7100.0, 320.0, 170.0, 0.27, 500.0, 7.0, "170 HB", 1150, 36.0,
        Color(0xFF57534E), "Spheroidal graphite iron — graphite in spheres instead of flakes. Much tougher than grey iron, still castable.",
        listOf("Crankshafts", "Heavy-duty gears", "Pipe and fittings", "Suspension components")),
    EngineeringMaterial("White Cast Iron", "Cast Iron", 7500.0, 0.0, 175.0, 0.25, 280.0, 0.0, "450 HB", 1250, 15.0,
        Color(0xFFD4D4D8), "Extremely hard, brittle iron with all carbon in cementite form. Used as wear-resistant surface layer in duplex castings.",
        listOf("Rolling mill rolls", "Grinding balls", "Slurry pump impellers", "Crusher liners")),

    // ── MAGNESIUM (2) ──────────────────────────────────────────────────────────
    EngineeringMaterial("Magnesium AZ31B", "Magnesium", 1770.0, 200.0, 45.0, 0.35, 260.0, 15.0, "73 HB", 630, 96.0,
        Color(0xFFD4D4D8), "Wrought magnesium alloy — the lightest structural metal. 33% lighter than aluminium. Good formability at elevated temperatures.",
        listOf("Aerospace components", "Automotive body panels", "Electronic housings", "Power tool casings")),
    EngineeringMaterial("Magnesium AZ91D", "Magnesium", 1810.0, 150.0, 45.0, 0.35, 230.0, 3.0, "63 HB", 595, 72.0,
        Color(0xFFD4D4D8), "Die-cast magnesium alloy with good corrosion resistance. The most widely used magnesium casting alloy.",
        listOf("Laptop housings", "Camera bodies", "Automotive valve covers", "Luggage frames")),
)

private val categories = listOf("All") + materials.map { it.category }.distinct()

// ─── Main Screen ───────────────────────────────────────────────────────────────

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MaterialsScreen(onBack: () -> Unit) {
    var searchQuery by rememberSaveable { mutableStateOf("") }
    var selectedCategory by rememberSaveable { mutableStateOf("All") }
    var selectedMaterial by remember { mutableStateOf<EngineeringMaterial?>(null) }
    var compareList by remember { mutableStateOf(listOf<EngineeringMaterial>()) }
    var showComparison by remember { mutableStateOf(false) }

    val filteredMaterials = materials.filter { mat ->
        (selectedCategory == "All" || mat.category == selectedCategory) &&
        (searchQuery.isBlank() || mat.name.contains(searchQuery, ignoreCase = true) ||
            mat.category.contains(searchQuery, ignoreCase = true))
    }

    Box(modifier = Modifier.fillMaxSize().background(
        Brush.verticalGradient(listOf(ZfZinc950, ZfZinc900, ZfZinc950))
    )) {
        AnimatedVisibility(
            visible = selectedMaterial != null,
            enter = fadeIn(tween(300)),
            exit = fadeOut(tween(300)),
        ) {
            selectedMaterial?.let { mat ->
                MaterialDetailScreen(
                    material = mat,
                    isInCompareList = compareList.any { it.name == mat.name },
                    onBack = { selectedMaterial = null },
                    onToggleCompare = {
                        compareList = if (compareList.any { it.name == mat.name }) {
                            compareList.filter { it.name != mat.name }
                        } else if (compareList.size < 3) {
                            compareList + mat
                        } else compareList
                    }
                )
            }
        }

        AnimatedVisibility(
            visible = showComparison && compareList.size >= 2,
            enter = fadeIn(tween(300)),
            exit = fadeOut(tween(300)),
        ) {
            MaterialComparisonScreen(
                materials = compareList,
                onBack = { showComparison = false },
            )
        }

        if (selectedMaterial == null && !showComparison) {
            Column(modifier = Modifier.fillMaxSize()) {
                TopAppBar(
                    title = {
                        Column {
                            Text("Materials Library", color = ZfZinc100, fontWeight = FontWeight.Bold)
                            Text("${materials.size} engineering materials", color = ZfZinc500, fontSize = 12.sp)
                        }
                    },
                    navigationIcon = {
                        IconButton(onClick = onBack) {
                            Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back", tint = ZfTeal)
                        }
                    },
                    actions = {
                        if (compareList.size >= 2) {
                            FilledTonalButton(
                                onClick = { showComparison = true },
                                modifier = Modifier.padding(end = 8.dp),
                                colors = ButtonDefaults.filledTonalButtonColors(
                                    containerColor = ZfTeal.copy(alpha = 0.2f),
                                    contentColor = ZfTeal,
                                ),
                            ) {
                                Icon(Icons.Filled.Compare, null, modifier = Modifier.size(18.dp))
                                Spacer(Modifier.width(4.dp))
                                Text("Compare ${compareList.size}", fontSize = 13.sp)
                            }
                        }
                    },
                    colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.Transparent),
                )

                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    placeholder = { Text("Search materials...", color = ZfZinc500) },
                    leadingIcon = { Icon(Icons.Filled.Search, null, tint = ZfZinc500) },
                    trailingIcon = {
                        if (searchQuery.isNotBlank()) {
                            IconButton(onClick = { searchQuery = "" }) {
                                Icon(Icons.Filled.Clear, "Clear", tint = ZfZinc500)
                            }
                        }
                    },
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp),
                    shape = RoundedCornerShape(16.dp),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = ZfTeal,
                        unfocusedBorderColor = ZfZinc700,
                        focusedContainerColor = ZfZinc800.copy(alpha = 0.5f),
                        unfocusedContainerColor = ZfZinc800.copy(alpha = 0.3f),
                        cursorColor = ZfTeal,
                        focusedTextColor = ZfZinc100,
                        unfocusedTextColor = ZfZinc200,
                    ),
                    singleLine = true,
                )

                LazyRow(
                    contentPadding = PaddingValues(horizontal = 16.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.padding(vertical = 4.dp),
                ) {
                    items(categories) { cat ->
                        FilterChip(
                            selected = selectedCategory == cat,
                            onClick = { selectedCategory = cat },
                            label = { Text(cat, fontSize = 13.sp) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = ZfTeal,
                                selectedLabelColor = ZfZinc950,
                                containerColor = ZfZinc800.copy(alpha = 0.4f),
                                labelColor = ZfZinc400,
                            ),
                            border = FilterChipDefaults.filterChipBorder(
                                borderColor = ZfZinc700,
                                selectedBorderColor = ZfTeal,
                                enabled = true,
                                selected = selectedCategory == cat,
                            ),
                        )
                    }
                }

                Spacer(Modifier.height(8.dp))

                LazyColumn(
                    contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    itemsIndexed(filteredMaterials, key = { _, m -> m.name }) { index, mat ->
                        MaterialCard(
                            material = mat,
                            index = index,
                            isSelectedForCompare = compareList.any { it.name == mat.name },
                            onClick = { selectedMaterial = mat },
                            onToggleCompare = {
                                compareList = if (compareList.any { it.name == mat.name }) {
                                    compareList.filter { it.name != mat.name }
                                } else if (compareList.size < 3) {
                                    compareList + mat
                                } else compareList
                            }
                        )
                    }
                    item { Spacer(Modifier.height(80.dp)) }
                }
            }
        }
    }
}

// ─── Material Card ─────────────────────────────────────────────────────────────

@Composable
private fun MaterialCard(
    material: EngineeringMaterial,
    index: Int,
    isSelectedForCompare: Boolean,
    onClick: () -> Unit,
    onToggleCompare: () -> Unit,
) {
    val scale by animateFloatAsState(targetValue = 1f, animationSpec = tween(200), label = "cardScale")

    Card(
        modifier = Modifier.fillMaxWidth().scale(scale).clickable { onClick() },
        shape = RoundedCornerShape(16.dp),
        colors = CardDefaults.cardColors(containerColor = ZfZinc800.copy(alpha = 0.5f)),
    ) {
        Row(
            modifier = Modifier.padding(16.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(
                modifier = Modifier.size(48.dp).clip(RoundedCornerShape(12.dp)).background(material.color),
            )
            Spacer(Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(material.name, color = ZfZinc100, fontWeight = FontWeight.SemiBold, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text(material.category, color = ZfTeal, fontSize = 12.sp)
                Spacer(Modifier.height(4.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    PropertyChip("ρ ${material.density.toInt()}", "kg/m³")
                    PropertyChip("σy ${material.yieldStrength.toInt()}", "MPa")
                    PropertyChip("E ${material.youngsModulus.toInt()}", "GPa")
                }
            }
            IconButton(onClick = onToggleCompare, modifier = Modifier.size(36.dp)) {
                Icon(
                    if (isSelectedForCompare) Icons.Filled.CheckCircle else Icons.Filled.AddCircleOutline,
                    contentDescription = "Compare",
                    tint = if (isSelectedForCompare) ZfTeal else ZfZinc600,
                    modifier = Modifier.size(22.dp),
                )
            }
        }
    }
}

@Composable
private fun PropertyChip(value: String, unit: String) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(value, color = ZfZinc200, fontSize = 12.sp, fontWeight = FontWeight.Medium)
        Text(unit, color = ZfZinc500, fontSize = 9.sp)
    }
}

// ─── Material Detail Screen ────────────────────────────────────────────────────

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun MaterialDetailScreen(
    material: EngineeringMaterial,
    isInCompareList: Boolean,
    onBack: () -> Unit,
    onToggleCompare: () -> Unit,
) {
    Column(
        modifier = Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(ZfZinc950, ZfZinc900))).statusBarsPadding(),
    ) {
        TopAppBar(
            title = { Text(material.name, color = ZfZinc100, maxLines = 1, overflow = TextOverflow.Ellipsis) },
            navigationIcon = {
                IconButton(onClick = onBack) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back", tint = ZfTeal)
                }
            },
            actions = {
                FilledTonalButton(
                    onClick = onToggleCompare,
                    colors = ButtonDefaults.filledTonalButtonColors(
                        containerColor = if (isInCompareList) ZfTeal.copy(alpha = 0.3f) else ZfZinc700,
                        contentColor = if (isInCompareList) ZfTeal else ZfZinc300,
                    ),
                ) {
                    Icon(if (isInCompareList) Icons.Filled.CheckCircle else Icons.Filled.AddCircleOutline, null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(4.dp))
                    Text(if (isInCompareList) "In Compare" else "Compare", fontSize = 13.sp)
                }
            },
            colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.Transparent),
        )

        LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            // Header card
            item {
                Card(shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = ZfZinc800.copy(alpha = 0.6f))) {
                    Row(modifier = Modifier.padding(20.dp), verticalAlignment = Alignment.CenterVertically) {
                        Box(modifier = Modifier.size(64.dp).clip(RoundedCornerShape(16.dp)).background(material.color))
                        Spacer(Modifier.width(16.dp))
                        Column {
                            Text(material.category, color = ZfTeal, fontSize = 13.sp)
                            Text(material.name, color = ZfZinc100, fontWeight = FontWeight.Bold, fontSize = 20.sp)
                        }
                    }
                }
            }

            // Description
            item {
                Card(shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = ZfZinc800.copy(alpha = 0.4f))) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Text("Description", color = ZfTeal, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                        Spacer(Modifier.height(8.dp))
                        Text(material.description, color = ZfZinc200, lineHeight = 22.sp)
                    }
                }
            }

            // Mechanical properties
            item {
                Card(shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = ZfZinc800.copy(alpha = 0.4f))) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Text("Mechanical Properties", color = ZfTeal, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                        Spacer(Modifier.height(12.dp))
                        val props = listOf(
                            Triple("Density", "${material.density.toInt()} kg/m³", Icons.Filled.Layers),
                            Triple("Yield Strength", "${material.yieldStrength.toInt()} MPa", Icons.Filled.FitnessCenter),
                            Triple("Ultimate Tensile", "${material.ultimateTensile.toInt()} MPa", Icons.Filled.TrendingUp),
                            Triple("Young's Modulus", "${material.youngsModulus} GPa", Icons.Filled.Straighten),
                            Triple("Poisson's Ratio", "${material.poissonsRatio}", Icons.Filled.CompareArrows),
                            Triple("Elongation", "${material.elongation}%", Icons.Filled.ShowChart),
                            Triple("Hardness", material.hardness, Icons.Filled.Gavel),
                            Triple("Melting Point", "${material.meltingPoint}°C", Icons.Filled.LocalFireDepartment),
                            Triple("Thermal Cond.", "${material.thermalConductivity} W/m·K", Icons.Filled.Thermostat),
                        )
                        props.chunked(3).forEach { row ->
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                row.forEach { (label, value, icon) ->
                                    PropertyTile(label = label, value = value, icon = icon, modifier = Modifier.weight(1f))
                                }
                            }
                            Spacer(Modifier.height(8.dp))
                        }
                    }
                }
            }

            // Common uses
            item {
                Card(shape = RoundedCornerShape(16.dp), colors = CardDefaults.cardColors(containerColor = ZfZinc800.copy(alpha = 0.4f))) {
                    Column(modifier = Modifier.padding(16.dp)) {
                        Text("Common Uses", color = ZfTeal, fontWeight = FontWeight.SemiBold, fontSize = 14.sp)
                        Spacer(Modifier.height(8.dp))
                        material.commonUses.forEach { use ->
                            Row(modifier = Modifier.padding(vertical = 3.dp), verticalAlignment = Alignment.CenterVertically) {
                                Icon(Icons.Filled.CheckCircle, null, tint = ZfTeal, modifier = Modifier.size(14.dp))
                                Spacer(Modifier.width(8.dp))
                                Text(use, color = ZfZinc200)
                            }
                        }
                    }
                }
            }
            item { Spacer(Modifier.height(32.dp)) }
        }
    }
}

@Composable
private fun PropertyTile(
    label: String,
    value: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    modifier: Modifier = Modifier,
) {
    Card(modifier = modifier, shape = RoundedCornerShape(12.dp), colors = CardDefaults.cardColors(containerColor = ZfZinc900.copy(alpha = 0.7f))) {
        Column(modifier = Modifier.padding(10.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            Icon(icon, null, tint = ZfTeal, modifier = Modifier.size(18.dp))
            Spacer(Modifier.height(4.dp))
            Text(value, color = ZfZinc100, fontWeight = FontWeight.SemiBold, fontSize = 13.sp)
            Text(label, color = ZfZinc500, fontSize = 9.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
        }
    }
}

// ─── Material Comparison Screen ────────────────────────────────────────────────

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun MaterialComparisonScreen(
    materials: List<EngineeringMaterial>,
    onBack: () -> Unit,
) {
    Column(
        modifier = Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(ZfZinc950, ZfZinc900))).statusBarsPadding(),
    ) {
        TopAppBar(
            title = { Text("Compare Materials", color = ZfZinc100) },
            navigationIcon = {
                IconButton(onClick = onBack) {
                    Icon(Icons.AutoMirrored.Filled.ArrowBack, "Back", tint = ZfTeal)
                }
            },
            colors = TopAppBarDefaults.topAppBarColors(containerColor = Color.Transparent),
        )

        LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            // Material headers
            item {
                Row(modifier = Modifier.fillMaxWidth()) {
                    Spacer(modifier = Modifier.width(120.dp))
                    materials.forEach { mat ->
                        Text(mat.name, color = ZfTeal, fontWeight = FontWeight.Bold, fontSize = 11.sp,
                            modifier = Modifier.weight(1f).padding(start = 8.dp), maxLines = 2)
                    }
                }
            }

            val props = listOf(
                "Density (kg/m³)" to { m: EngineeringMaterial -> m.density.toInt().toString() },
                "Yield (MPa)" to { m: EngineeringMaterial -> m.yieldStrength.toInt().toString() },
                "UTS (MPa)" to { m: EngineeringMaterial -> m.ultimateTensile.toInt().toString() },
                "E (GPa)" to { m: EngineeringMaterial -> m.youngsModulus.toString() },
                "ν" to { m: EngineeringMaterial -> m.poissonsRatio.toString() },
                "Elongation (%)" to { m: EngineeringMaterial -> m.elongation.toString() },
                "Hardness" to { m: EngineeringMaterial -> m.hardness },
                "Melting (°C)" to { m: EngineeringMaterial -> m.meltingPoint.toString() },
                "k (W/m·K)" to { m: EngineeringMaterial -> m.thermalConductivity.toString() },
            )

            items(props) { (label, getter) ->
                val values = materials.map { getter(it) }
                val maxVal = values.mapNotNull { it.toDoubleOrNull() }.maxOrNull()

                Card(shape = RoundedCornerShape(10.dp), colors = CardDefaults.cardColors(containerColor = ZfZinc800.copy(alpha = 0.4f))) {
                    Row(modifier = Modifier.padding(12.dp), verticalAlignment = Alignment.CenterVertically) {
                        Text(label, color = ZfZinc400, fontSize = 12.sp, modifier = Modifier.width(120.dp))
                        materials.forEachIndexed { i, _ ->
                            val numVal = values[i].toDoubleOrNull()
                            val isBest = numVal != null && numVal == maxVal && maxVal != null && values.count { it.toDoubleOrNull() == maxVal } == 1
                            Text(values[i], color = if (isBest) ZfTeal else ZfZinc200,
                                fontWeight = if (isBest) FontWeight.Bold else FontWeight.Normal,
                                fontSize = 13.sp, modifier = Modifier.weight(1f).padding(start = 8.dp))
                        }
                    }
                }
            }
            item { Spacer(Modifier.height(32.dp)) }
        }
    }
}
