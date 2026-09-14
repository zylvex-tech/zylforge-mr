plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
    id("com.google.gms.google-services")
}

android {
    namespace = "com.zylvex.zylforgetutorial"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.zylvex.zylforgetutorial"
        minSdk = 26
        targetSdk = 35
        versionCode = 2
        versionName = "1.1.0"

        // AI provider configuration — set in local.properties or environment
        buildConfigField("String", "AI_API_KEY",
            "\"${project.findProperty("AI_API_KEY") ?: System.getenv("AI_API_KEY") ?: ""}\"")
        buildConfigField("String", "AI_BASE_URL",
            "\"${project.findProperty("AI_BASE_URL") ?: System.getenv("AI_BASE_URL") ?: "https://api.openai.com/v1"}\"")
        buildConfigField("String", "AI_MODEL",
            "\"${project.findProperty("AI_MODEL") ?: System.getenv("AI_MODEL") ?: "gpt-4o"}\"")
        buildConfigField("String", "AI_PROVIDER",
            "\"${project.findProperty("AI_PROVIDER") ?: System.getenv("AI_PROVIDER") ?: "openai"}\"")
    }

    signingConfigs {
        create("release") {
            storeFile = file("zylforge-release.keystore")
            storePassword = System.getenv("ZYLFORGE_KEYSTORE_PASSWORD")
                ?: (findProperty("ZYLFORGE_KEYSTORE_PASSWORD") as String?)
                ?: ""
            keyAlias = "zylforge"
            keyPassword = System.getenv("ZYLFORGE_KEY_PASSWORD")
                ?: (findProperty("ZYLFORGE_KEY_PASSWORD") as String?)
                ?: ""
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro",
            )
            signingConfig = signingConfigs.getByName("release")
        }
    }

    buildFeatures {
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

kotlin {
    jvmToolchain(17)
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.activity.compose)
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.compose.ui)
    implementation(libs.androidx.compose.ui.tooling.preview)
    implementation(libs.androidx.compose.material3)
    implementation(libs.androidx.compose.material.icons.extended)
    implementation(libs.androidx.navigation.compose)
    implementation(libs.androidx.datastore.preferences)
    implementation(libs.koin.android)
    implementation(libs.koin.androidx.compose)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.androidx.core.splashscreen)

    // Firebase Auth
    implementation(platform("com.google.firebase:firebase-bom:33.7.0"))
    implementation("com.google.firebase:firebase-auth-ktx")
    implementation("com.google.android.gms:play-services-auth:21.3.0")

    // Google Play Billing
    implementation("com.android.billingclient:billing-ktx:7.0.0")

    testImplementation(libs.junit)
    testImplementation(libs.org.json)
    testImplementation(libs.kotlinx.coroutines.test)
}
