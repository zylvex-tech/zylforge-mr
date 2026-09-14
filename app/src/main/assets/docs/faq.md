# ZylForge FAQ

## General

**Q: What is ZylForge?**
A: ZylForge is an AI-powered engineering education platform for learning mechanical engineering CAD, materials science, FEA, and manufacturing.

**Q: Is ZylForge free?**
A: The first 3 courses (CAD Foundations, Primitive Modelling, Profile to Form) are free. Advanced courses require a PRO or ENTERPRISE subscription.

**Q: Does ZylForge work offline?**
A: Yes. All learning content, the 3D viewport, materials library, and engineering tools work without an internet connection. The AI Tutor requires internet if configured with an API key.

**Q: What age group is ZylForge for?**
A: ZylForge is designed for engineering students, professionals, and enthusiasts aged 16+. The content ranges from beginner to advanced.

## Learning

**Q: How long does it take to complete all courses?**
A: The full curriculum is approximately 120 hours. At 1 hour per day, that's about 4 months.

**Q: Can I skip courses?**
A: Courses build on each other. We recommend following the order, but you can navigate freely.

**Q: What happens if I get a quiz question wrong?**
A: You'll see the correct answer and an explanation. You still earn 2 XP for attempting.

**Q: How do I reset my progress?**
A: Go to Settings → Tutorial → Restart tutorial from the beginning.

## 3D Viewport

**Q: Why does the viewport look different from a real CAD system?**
A: The mobile viewport uses Three.js for educational visualization. It demonstrates concepts but is not a production CAD kernel.

**Q: Can I export models from the viewport?**
A: Not yet. The viewport is for learning. Use ZylForge OS desktop for production geometry.

**Q: The viewport is white/blank. What do I do?**
A: Your device may not support WebGL. Try updating your device software or using a different device.

## AI Tutor

**Q: How do I enable the AI Tutor?**
A: Set your API key in Settings → AI Configuration, or in `local.properties` as `AI_API_KEY`.

**Q: Which AI providers are supported?**
A: OpenAI (GPT-4o), Anthropic (Claude), and any OpenAI-compatible API (Together, Groq, Ollama).

**Q: The AI Tutor gives generic answers. Why?**
A: Without an API key, it uses a keyword-based offline engine. Set an API key for LLM-powered responses.

## Materials

**Q: Where do the material values come from?**
A: Values are from standard engineering references (ASM, MMPDS, MatWeb). Always verify with your material supplier.

**Q: Can I add custom materials?**
A: Not yet. This is planned for a future update.

## Technical

**Q: What Android version do I need?**
A: Android 8.0 (API 26) or higher.

**Q: How much storage does ZylForge use?**
A: Approximately 10–15 MB.

**Q: My progress disappeared after an update. What happened?**
A: Progress is stored locally in DataStore. If you clear app data, progress is lost. This does not happen during normal updates.

**Q: How do I report a bug?**
A: Visit our GitHub repository or community forum to report issues.
