plugins {
    id("com.android.application")
}

android {
    namespace = "com.kushal.focuspane"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.kushal.focuspane"
        minSdk = 26
        targetSdk = 36
        versionCode = 70
        versionName = "7.0.0"
    }

    androidResources {
        // Store MP4s uncompressed inside APK for instant zero-RAM mmap Range streaming!
        noCompress += listOf("mp4", "woff2")
    }

    sourceSets {
        getByName("main") {
            // Directly share desktop FocusPane ui/ with zero duplication!
            assets.srcDirs("../../ui")
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            signingConfig = signingConfigs.getByName("debug")
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    lint {
        checkReleaseBuilds = false
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.18.0")
}
