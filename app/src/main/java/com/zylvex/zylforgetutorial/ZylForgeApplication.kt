package com.zylvex.zylforgetutorial

import android.app.Application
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
 * We deliberately avoid a heavy DI framework in a tutorial app, but Koin keeps
 * the [PreferencesViewModel] single-instance and testable. If Koin is unwanted
 * in the future, swap this for manual ViewModelProvider.Factory wiring.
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
        viewModel { PreferencesViewModel(get()) }
        viewModel { ProgressViewModel(get()) }
        viewModel { SubscriptionViewModel(get()) }
    }
}
