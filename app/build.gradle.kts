plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
}

android {
    namespace = "com.zylvex.zylforgetutorial"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.zylvex.zylforgetutorial"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
    }

    signingConfigs {
        create("release") {
            storeFile = file("zylforge-release.keystore")
            storePassword = System.getenv("ZYLFORGE_KEYSTORE_PASSWORD")
                ?: (findProperty("ZYLFORGE_KEYSTORE_PASSWORD") as String?)
                ?: error("ZYLFORGE_KEYSTORE_PASSWORD not set. Export env var or add to gradle.properties.")
            keyAlias = "zylforge"
            keyPassword = System.getenv("ZYLFORGE_KEY_PASSWORD")
                ?: (findProperty("ZYLFORGE_KEY_PASSWORD") as String?)
                ?: error("ZYLFORGE_KEY_PASSWORD not set. Export env var or add to gradle.properties.")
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
}
