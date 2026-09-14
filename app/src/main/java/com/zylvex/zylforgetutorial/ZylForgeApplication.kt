package com.zylvex.zylforgetutorial

import android.app.Application
import com.zylvex.zylforgetutorial.BuildConfig
import com.zylvex.zylforgetutorial.ai.AiTutorService
import com.zylvex.zylforgetutorial.ai.LLMTutorService
import com.zylvex.zylforgetutorial.ai.SuperIntelligentAiTutorService
import com.zylvex.zylforgetutorial.auth.AuthService
import com.zylvex.zylforgetutorial.auth.AuthViewModel
import com.zylvex.zylforgetutorial.auth.DemoAuthService
import com.zylvex.zylforgetutorial.billing.BillingService
import com.zylvex.zylforgetutorial.billing.DemoBillingService
import com.zylvex.zylforgetutorial.billing.EntitlementManager
import com.zylvex.zylforgetutorial.data.PreferencesViewModel
import com.zylvex.zylforgetutorial.data.ProgressViewModel
import com.zylvex.zylforgetutorial.data.SubscriptionViewModel
import org.koin.android.ext.koin.androidContext
import org.koin.androidx.viewmodel.dsl.viewModel
import org.koin.core.context.GlobalContext.startKoin
import org.koin.dsl.module

/**
 * Application class that bootstraps the dependency graph.
 *
 * All service interfaces are registered here. Swap implementations by changing
 * the single<> bindings — the rest of the app references only the interfaces.
 */
class ZylForgeApplication : Application() {

    override fun onCreate() {
        super.onCreate()
        startKoin {
            androidContext(this@ZylForgeApplication)
            modules(appModule)
        }
    }

    private val appModule = module {
        // Services — swap these bindings for production implementations
        single<AiTutorService> {
            val key = BuildConfig.AI_API_KEY
            if (key.isNotBlank()) {
                LLMTutorService(
                    apiKey = key,
                    baseUrl = BuildConfig.AI_BASE_URL,
                    model = BuildConfig.AI_MODEL,
                    provider = BuildConfig.AI_PROVIDER,
                )
            } else {
                SuperIntelligentAiTutorService()
            }
        }
        single<AuthService> {
            // Use Firebase Auth when google-services.json is configured.
            // Falls back to DemoAuthService when Firebase is not available
            // (sideloaded APK, development, no google-services.json).
            try {
                val instance = com.google.firebase.FirebaseApp.getInstance()
                if (instance != null) {
                    com.zylvex.zylforgetutorial.auth.FirebaseAuthService()
                } else {
                    DemoAuthService()
                }
            } catch (_: IllegalStateException) {
                // Firebase not initialized — no google-services.json
                DemoAuthService()
            }
        }
        single<BillingService> {
            // Use Play Billing when available.
            // Falls back to DemoBillingService on emulators, sideloaded, or
            // devices without Google Play Services.
            try {
                com.zylvex.zylforgetutorial.billing.PlayBillingService(androidContext())
            } catch (_: Throwable) {
                DemoBillingService()
            }
        }
        single { EntitlementManager(get()) }
        single { com.zylvex.zylforgetutorial.domain.education.GamificationEngine(androidContext()) }

        // ViewModels
        viewModel { PreferencesViewModel(get()) }
        viewModel { ProgressViewModel(get()) }
        viewModel { SubscriptionViewModel(get()) }
        viewModel { AuthViewModel(get()) }
    }
}
