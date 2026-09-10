# ZylForge Tutorial — ProGuard rules
# Compose / Android tooling keeps itself; these are explicit guards.

# Keep line numbers for crash reports
-keepattributes SourceFile,LineNumberTable

# Compose compiler / runtime
-keep class androidx.compose.** { *; }
-dontwarn androidx.compose.**

# Material Icons Extended (uses reflection for lookups in some paths)
-keep class androidx.compose.material.icons.** { *; }

# Kotlin
-keep class kotlin.** { *; }
-dontwarn kotlin.**

# Navigation Compose
-keep class androidx.navigation.** { *; }
-dontwarn androidx.navigation.**

# R8 full-mode safe defaults
-dontusemixedcaseclassnames
-optimizations !code/simplification/arithmetic,!code/simplification/cast,!field/*,!class/merging/*
