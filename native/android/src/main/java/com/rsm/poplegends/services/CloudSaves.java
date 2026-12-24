package com.rsm.poplegends.services;

import android.app.Activity;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;
import com.google.android.gms.games.PlayGames;
import com.google.android.gms.games.SnapshotsClient;
import com.google.android.gms.games.SnapshotsClient.DataOrConflict;
import com.google.android.gms.games.SnapshotsClient.SnapshotConflict;
import com.google.android.gms.games.snapshot.Snapshot;
import com.google.android.gms.games.snapshot.SnapshotContents;
import com.google.android.gms.games.snapshot.SnapshotMetadataChange;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Executor;
import java.util.concurrent.Executors;

/**
 * One saved game in the player's Google Play Games account. The game combines saves itself, so
 * this only hands over every copy and never writes over one the game hasn't read.
 */
class CloudSaves {

    private static final String NAME = "pop-legends-save-v1";
    private static final SnapshotMetadataChange DETAILS = new SnapshotMetadataChange.Builder()
        .setDescription("Pop Legends")
        .build();

    private final Activity activity;
    private final boolean configured;
    private final Executor files = Executors.newSingleThreadExecutor();
    private List<String> seen = new ArrayList<>();

    CloudSaves(Activity activity) {
        this.activity = activity;
        configured = PlayGamesStart.configured(activity);
    }

    private SnapshotsClient client() {
        return PlayGames.getSnapshotsClient(activity);
    }

    void account(PluginCall call) {
        if (!configured) {
            call.resolve(new JSObject().put("ready", false).put("signIn", false));
            return;
        }
        PlayGames.getGamesSignInClient(activity)
            .isAuthenticated()
            .addOnCompleteListener((task) -> {
                if (!task.isSuccessful() || !task.getResult().isAuthenticated()) {
                    call.resolve(new JSObject().put("ready", false).put("signIn", true));
                    return;
                }
                PlayGames.getPlayersClient(activity)
                    .getCurrentPlayerId()
                    .addOnSuccessListener((id) -> call.resolve(new JSObject().put("ready", true).put("id", id)))
                    .addOnFailureListener((e) -> call.reject(e.getMessage(), "failed"));
            });
    }

    void signIn(PluginCall call) {
        if (!configured) {
            call.resolve(new JSObject().put("ready", false));
            return;
        }
        PlayGames.getGamesSignInClient(activity)
            .signIn()
            .addOnCompleteListener((task) ->
                call.resolve(new JSObject().put("ready", task.isSuccessful() && task.getResult().isAuthenticated()))
            );
    }

    void load(PluginCall call) {
        client()
            .open(NAME, true, SnapshotsClient.RESOLUTION_POLICY_MANUAL)
            .addOnSuccessListener(files, (opened) -> {
                try {
                    seen = copies(opened);
                    if (!opened.isConflict()) client().discardAndClose(opened.getData());
                    JSArray saves = new JSArray();
                    for (String text : seen) saves.put(text);
                    call.resolve(new JSObject().put("saves", saves));
                } catch (Exception e) {
                    call.reject(e.getMessage(), "failed");
                }
            })
            .addOnFailureListener((e) -> call.reject(e.getMessage(), "failed"));
    }

    void save(PluginCall call) {
        String text = call.getString("text");
        if (text == null) {
            call.reject("Missing save");
            return;
        }
        client()
            .open(NAME, true, SnapshotsClient.RESOLUTION_POLICY_MANUAL)
            .addOnSuccessListener(files, (opened) -> write(call, text, opened))
            .addOnFailureListener((e) -> call.reject(e.getMessage(), "failed"));
    }

    private void write(PluginCall call, String text, DataOrConflict<Snapshot> opened) {
        try {
            if (!seen.containsAll(copies(opened))) {
                if (!opened.isConflict()) client().discardAndClose(opened.getData());
                call.reject("Another device saved first", "changed");
                return;
            }
            byte[] bytes = text.getBytes(StandardCharsets.UTF_8);
            if (opened.isConflict()) {
                SnapshotConflict conflict = opened.getConflict();
                SnapshotContents contents = conflict.getResolutionSnapshotContents();
                if (!contents.writeBytes(bytes)) throw new IOException("Save not written");
                client()
                    .resolveConflict(
                        conflict.getConflictId(),
                        conflict.getSnapshot().getMetadata().getSnapshotId(),
                        DETAILS,
                        contents
                    )
                    // More copies may be waiting. Read them the next time around.
                    .addOnSuccessListener(files, (next) -> {
                        if (!next.isConflict()) client().discardAndClose(next.getData());
                        call.reject("Combined another copy", "changed");
                    })
                    .addOnFailureListener((e) -> call.reject(e.getMessage(), "failed"));
                return;
            }
            Snapshot snapshot = opened.getData();
            if (!snapshot.getSnapshotContents().writeBytes(bytes)) throw new IOException("Save not written");
            client()
                .commitAndClose(snapshot, DETAILS)
                .addOnSuccessListener((done) -> {
                    call.resolve();
                })
                .addOnFailureListener((e) -> call.reject(e.getMessage(), "failed"));
        } catch (Exception e) {
            call.reject(e.getMessage(), "failed");
        }
    }

    private static List<String> copies(DataOrConflict<Snapshot> opened) throws IOException {
        List<String> out = new ArrayList<>();
        if (opened.isConflict()) {
            add(out, opened.getConflict().getSnapshot());
            add(out, opened.getConflict().getConflictingSnapshot());
        } else add(out, opened.getData());
        return out;
    }

    private static void add(List<String> out, Snapshot snapshot) throws IOException {
        String text = new String(snapshot.getSnapshotContents().readFully(), StandardCharsets.UTF_8);
        if (!text.isEmpty()) out.add(text);
    }
}
