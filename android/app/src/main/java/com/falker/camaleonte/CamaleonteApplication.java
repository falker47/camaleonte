package com.falker.camaleonte;

import android.app.Application;
import android.content.Context;

import com.google.android.gms.games.PlayGamesSdk;

public class CamaleonteApplication extends Application {

    @Override
    public void onCreate() {
        super.onCreate();
        // Play Games starts only once games-ids.xml carries the project id from
        // Play Console; until then the app runs exactly as without it.
        if (isPlayGamesConfigured(this)) {
            try {
                PlayGamesSdk.initialize(this);
            } catch (RuntimeException ignored) {
                // Achievements are optional: never stop the game for them.
            }
        }
    }

    /** True when games-ids.xml holds a Play Games project id (digits only). */
    static boolean isPlayGamesConfigured(Context context) {
        String projectId = context.getString(R.string.game_services_project_id).trim();
        return projectId.matches("\\d+");
    }
}
