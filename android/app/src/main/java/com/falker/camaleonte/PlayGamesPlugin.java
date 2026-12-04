package com.falker.camaleonte;

import android.app.Activity;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.games.AchievementsClient;
import com.google.android.gms.games.PlayGames;

/**
 * Play Games achievements for the web layer (src/lib/playGames.ts).
 *
 * Every call is best effort and resolves: without the Play Games project id in
 * games-ids.xml, without a signed-in player or offline, nothing is sent and the
 * game carries on. Unlocks are fire-and-forget, so Play services queue them
 * while the phone is offline.
 */
@CapacitorPlugin(name = "PlayGames")
public class PlayGamesPlugin extends Plugin {

    @PluginMethod
    public void isAuthenticated(PluginCall call) {
        Activity activity = getActivity();
        if (!CamaleonteApplication.isPlayGamesConfigured(getContext()) || activity == null) {
            resolveAuthenticated(call, false);
            return;
        }
        try {
            PlayGames.getGamesSignInClient(activity)
                .isAuthenticated()
                .addOnCompleteListener(task -> resolveAuthenticated(
                    call,
                    task.isSuccessful() && task.getResult() != null && task.getResult().isAuthenticated()
                ));
        } catch (RuntimeException e) {
            resolveAuthenticated(call, false);
        }
    }

    @PluginMethod
    public void unlock(PluginCall call) {
        AchievementsClient achievements = getAchievementsClient();
        String id = call.getString("id", "");
        if (achievements != null && !id.isEmpty()) {
            try {
                achievements.unlock(id);
            } catch (RuntimeException ignored) {
                // Best effort: the progress is kept on the phone and sent again at the next launch.
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void setSteps(PluginCall call) {
        AchievementsClient achievements = getAchievementsClient();
        String id = call.getString("id", "");
        int steps = call.getInt("steps", 0);
        if (achievements != null && !id.isEmpty() && steps > 0) {
            try {
                // Play Games keeps the highest count: a lower one never takes progress away.
                achievements.setSteps(id, steps);
            } catch (RuntimeException ignored) {
                // Best effort, as in unlock().
            }
        }
        call.resolve();
    }

    private AchievementsClient getAchievementsClient() {
        Activity activity = getActivity();
        if (!CamaleonteApplication.isPlayGamesConfigured(getContext()) || activity == null) return null;
        try {
            return PlayGames.getAchievementsClient(activity);
        } catch (RuntimeException e) {
            return null;
        }
    }

    private static void resolveAuthenticated(PluginCall call, boolean authenticated) {
        JSObject result = new JSObject();
        result.put("authenticated", authenticated);
        call.resolve(result);
    }
}
