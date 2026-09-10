package com.zylvex.zylforgetutorial

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.zylvex.zylforgetutorial.data.PreferencesViewModel
import com.zylvex.zylforgetutorial.ui.navigation.ZylForgeNavGraph
import com.zylvex.zylforgetutorial.ui.theme.ZylForgeTheme
import org.koin.androidx.viewmodel.ext.android.viewModel

class MainActivity : ComponentActivity() {
    private val prefsViewModel: PreferencesViewModel by viewModel()

    override fun onCreate(savedInstanceState: Bundle?) {
        installSplashScreen()
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val themeMode by prefsViewModel.themeMode.collectAsStateWithLifecycle()
            ZylForgeTheme(themeMode = themeMode) {
                ZylForgeNavGraph(prefsViewModel = prefsViewModel)
            }
        }
    }
}
