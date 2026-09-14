# Gamification System — Manual Processes

This document covers every manual step you need to execute to customize, tune, and maintain the gamification system.

---

## 1. Adjusting XP Values

**File**: `app/src/main/java/com/zylvex/zylforgetutorial/domain/education/GamificationEngine.kt`

All XP values are defined as constants at the top of the class. To change them, edit these values:

```kotlin
// XP constants — adjust these to tune difficulty
private val xpPerQuestionCorrect = 10
private val xpPerQuestionWrong = 2
private val xpPerLessonComplete = 50
private val xpPerExerciseComplete = 25
private val xpPerCourseComplete = 200
private val xpPerStreakDay = 5
private val streakBonusMultiplier = 1.5  // 50% bonus for streaks
```

**XP Multiplier by Level** (in `getXpMultiplier()`):
```kotlin
ContentLevel.BEGINNER -> 1.0f
ContentLevel.INTERMEDIATE -> 1.0f
ContentLevel.ADVANCED -> 1.5f
ContentLevel.EXPERT -> 2.0f
```

**How to tune:**
1. Open the file in Android Studio
2. Change the values
3. Rebuild and test
4. If XP feels too slow, increase `xpPerQuestionCorrect` or decrease `xpPerLevelUp()`

---

## 2. Adjusting Level Thresholds

**File**: `GamificationEngine.kt` — `xpPerLevelUp()` method

Current formula: `500 + (level * 200)`

This means:
- Level 1→2: 700 XP
- Level 2→3: 900 XP
- Level 3→4: 1100 XP
- Level 10→11: 2500 XP

**To make leveling faster** (recommended for beginners): Change to `300 + (level * 150)`

**To make leveling slower** (for hardcore learners): Change to `800 + (level * 300)`

**To use flat thresholds**: Return a fixed number like `1000`

---

## 3. Adding New Badges

**File**: `GamificationEngine.kt` — `initializeBadges()` method

Each badge is defined as a `Badge` data class. To add a new badge:

### Step 1: Add the badge definition
```kotlin
Badge(
    id = "my-new-badge",           // Unique string ID
    name = "My New Badge",          // Display name
    description = "Do something awesome", // Description shown to user
    icon = "ic_trophy",             // Icon identifier (for future asset mapping)
    tier = ContentLevel.INTERMEDIATE, // BEGINNER, INTERMEDIATE, or ADVANCED
    isUnlocked = false,
    unlockedAt = null,
),
```

### Step 2: Add the unlock check in `checkBadges()`
```kotlin
if (!badges["my-new-badge"]!!.isUnlocked && /* your condition */) {
    unlockBadge("my-new-badge")
}
```

Common conditions you can check:
- `_playerState.value.totalXP >= 1000` — XP threshold
- `_courseProgress.value.containsKey("course-id")` — course completed
- `_playerState.value.lessonsCompleted.contains("lesson-id")` — specific lesson done
- `_playerState.value.currentStreak >= 7` — streak threshold
- `_playerState.value.perfectLessons.size >= 5` — number of perfect scores

### Step 3: Rebuild
The badge will appear in the AchievementsScreen automatically, grouped by its tier.

---

## 4. Tagging Content with Difficulty Levels

**File**: Each lesson JSON in `app/src/main/assets/lessons/`

Every lesson has a `level` field in its JSON. Valid values: `"beginner"`, `"intermediate"`, `"advanced"`, `"expert"`.

### Example — tagging a new lesson:
```json
{
    "id": "lesson-my-new-lesson",
    "title": "My New Lesson",
    "level": "intermediate",
    "moduleId": "my-module",
    "courseId": "my-course",
    "sections": [ ... ]
}
```

### Current lesson level assignments:

**BEGINNER:**
- lesson-coordinate-systems.json
- lesson-cad-intro.json
- lesson-sketching-basics.json
- lesson-basic-modelling.json
- lesson-extrude-revolve.json

**INTERMEDIATE:**
- lesson-boolean-ops.json
- lesson-fillet-chamfer.json
- lesson-loft.json
- lesson-sweep.json
- lesson-assembly.json

**ADVANCED:**
- lesson-fea.json
- lesson-materials.json
- lesson-cam.json
- lesson-surface-modelling.json

### When adding a new course:
Also update the course's `level` in `courses.json`:
```json
{
    "id": "my-course",
    "title": "My Course",
    "level": "intermediate",
    ...
}
```

And update the badge checks in `GamificationEngine.kt` if the course should trigger a badge.

---

## 5. Adding a New Course to the Gamification System

### Step 1: Create the course JSON
Add a new entry in `app/src/main/assets/courses.json` with the appropriate `level`.

### Step 2: Create lesson JSON files
Add lesson files in `app/src/main/assets/lessons/` with the matching `courseId` and `level`.

### Step 3: Update course completion tracking
In `GamificationEngine.kt`, update the helper methods if needed:
- `areAllBeginnerCoursesComplete()` — lists BEGINNER course IDs
- `areMaterialLessonsComplete()` — lists material-related lesson IDs
- `areFeaLessonsComplete()` — lists FEA-related lesson IDs

### Step 4: Add a course completion badge (optional)
Follow the "Adding New Badges" process above with a condition like:
```kotlin
_courseProgress.value.containsKey("my-course")
```

---

## 6. Creating Custom Badge Icons

### Option A: Use Material Icons (Quick)
The current system uses Material icon names as strings. To use a different Material icon, change the `icon` field in the badge definition:
```kotlin
icon = "ic_star"  // Will map to Icons.Filled.Star
```

### Option B: Create Custom Vector Drawables (Recommended for Production)
1. Design the badge in Figma/Sketch at 64×64dp
2. Export as Android Vector Drawable XML
3. Save to `app/src/main/res/drawable/ic_badge_xxx.xml`
4. Update the `icon` field to reference the drawable resource name
5. Update `AchievementsScreen.kt` to load via `painterResource(R.drawable.ic_badge_xxx)`

### Option C: Use PNG Images
1. Create 64×64dp PNG images (provide 1x, 2x, 3x variants)
2. Place in `drawable-mdpi`, `drawable-hdpi`, `drawable-xhdpi` folders
3. Reference via `R.drawable.ic_badge_xxx`

---

## 7. Testing the Gamification System

### Quick Test Flow
1. Install the debug APK on a device/emulator
2. Open a BEGINNER lesson (e.g., "Understanding Coordinate Systems")
3. Answer quiz questions — verify XP popup appears
4. Complete the lesson — verify "Complete Lesson" awards XP
5. Go to Achievements screen — verify XP bar and badges update
6. Complete 3 lessons to trigger "Streak Starter" badge
7. Complete all BEGINNER courses to trigger "Foundation Builder" badge

### Reset Gamification Data (for testing)
The gamification data is stored in Android DataStore. To reset:

**Option A: Clear app data** (on device)
- Settings → Apps → ZylForge Tutorial → Storage → Clear Data

**Option B: Uninstall and reinstall** the app

**Option C: Add a reset button** (for development)
Add this to SettingsScreen:
```kotlin
Button(onClick = {
    // Clear the DataStore file
    context.deleteDataStore("zylforge_gamification")
}) {
    Text("Reset Gamification")
}
```

### Verify DataStore Persistence
1. Complete a lesson and earn XP
2. Force-stop the app
3. Reopen the app
4. Check Achievements screen — XP and badges should persist

---

## 8. Tuning the Difficulty Curve

### Beginner Experience
**Goal**: Fast progress, frequent rewards, build confidence
- XP per question: 10 (current)
- Level threshold: 500 + (level × 200) (current)
- Streak bonus: 1.5× (current)
- Badge frequency: Award badges for basic actions (first lesson, first quiz, 3-day streak)

**If beginners feel stuck**: Increase `xpPerQuestionCorrect` to 15 or decrease `xpPerLevelUp()` base to 300.

### Intermediate Experience
**Goal**: Consistent effort rewarded, accuracy matters
- XP per question: 10 (same)
- Level threshold: Same formula (naturally harder at higher levels)
- Introduce accuracy-based bonuses (already implemented: `highAccuracyQuizzes` tracking)
- Badge frequency: Award for course completion and consistency

**If intermediate users disengage**: Add "Challenge Mode" questions with 2× XP for harder questions.

### Advanced Experience
**Goal**: Mastery and expertise, professional-grade achievement
- XP multiplier: 1.5× for ADVANCED content (already implemented)
- Level threshold: Same formula (but levels are harder to reach)
- Badge frequency: Award for mastery (perfect scores, all courses, 30-day streak)
- Scenario questions: Multi-step reasoning with bonus XP

**If advanced users need more challenge**: Add time-limited quizzes with bonus XP for speed.

---

## 9. Troubleshooting

### "XP not appearing after quiz"
- Check that `GamificationEngine` is injected in `LessonViewerScreen` (via Koin)
- Check that `recordQuestionAnswered()` is called in `QuizSectionContent`
- Check logcat for `GamificationEngine` tag

### "Badges not unlocking"
- Check the condition in `checkBadges()` matches your test scenario
- Ensure the badge ID matches exactly (case-sensitive)
- Check that `checkBadges()` is called after the relevant state change

### "AchievementsScreen shows empty"
- Check that `GamificationEngine` is registered in Koin (`ZylForgeApplication.kt`)
- Check that the screen is receiving the engine via `koinInject()`
- Check logcat for DataStore read errors

### "Level up not triggering"
- Check `xpPerLevelUp()` formula
- Verify XP is accumulating (check `playerState.totalXP`)
- Check that `checkLevelUp()` is called after `addXP()`

### "Streak resets unexpectedly"
- Streaks reset if no lesson is completed for 24+ hours
- Check `lastActivityDate` in `PlayerState`
- Ensure `updateStreak()` is called on every lesson completion

---

## 10. Data Schema Reference

### PlayerState (stored in DataStore as JSON)
```kotlin
data class PlayerState(
    val totalXP: Int = 0,
    val currentLevel: Int = 1,
    val currentStreak: Int = 0,
    val longestStreak: Int = 0,
    val lastActivityDate: String? = null,
    val lessonsCompleted: Set<String> = emptySet(),
    val exercisesCompleted: Set<String> = emptySet(),
    val quizzesCompleted: Set<String> = emptySet(),
    val questionsAnswered: Int = 0,
    val questionsCorrect: Int = 0,
    val perfectLessons: Set<String> = emptySet(),
    val highAccuracyQuizzes: Int = 0,
    val beginnerQuestionsAnswered: Int = 0,
    val beginnerQuestionsCorrect: Int = 0,
)
```

### Badge
```kotlin
data class Badge(
    val id: String,
    val name: String,
    val description: String,
    val icon: String,
    val tier: ContentLevel,
    val isUnlocked: Boolean = false,
    val unlockedAt: String? = null,
)
```

### Level Names
1. Novice
2. Apprentice
3. Journeyman
4. Craftsman
5. Artisan
6. Expert
7. Master
8. Grandmaster
9. Sage
10. Legend

---

*This document is your operational manual. Refer to it whenever you need to adjust the gamification experience.*
