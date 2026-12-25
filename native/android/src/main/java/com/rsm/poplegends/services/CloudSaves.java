package com.rsm.poplegends.services;

import android.app.Activity;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;
import com.google.android.gms.games.GamesSignInClient;
import com.google.android.gms.games.PlayGames;
import com.google.android.gms.games.PlayersClient;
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
import java.util.function.Supplier;

/**
 * One saved game in the player's Google Play Games account. The game combines saves itself, so
 * this only hands over every copy and never writes over one the game hasn't read.
 */
class CloudSaves {

    private static final String NAME = "pop-legends-save-v1";
    private static final SnapshotMetadataChange DETAILS = new SnapshotMetadataChange.Builder()
        .setDescription("Pop Legends")
        .build();

    private final boolean configured;
    private final Supplier<GamesSignInClient> signInClient;
    private final Supplier<PlayersClient> playersClient;
    private final Supplier<SnapshotsClient> snapshotsClient;
    private final Executor files;
    private List<String> seen = new ArrayList<>();

    CloudSaves(Activity activity) {
        this(
            PlayGamesStart.configured(activity),
            () -> PlayGames.getGamesSignInClient(activity),
            () -> PlayGames.getPlayersClient(activity),
            () -> PlayGames.getSnapshotsClient(activity),
            Executors.newSingleThreadExecutor()
        );
    }

    CloudSaves(
        boolean configured,
        Supplier<GamesSignInClient> signInClient,
        Supplier<PlayersClient> playersClient,
        Supplier<SnapshotsClient> snapshotsClient,
        Executor files
    ) {
        this.configured = configured;
        this.signInClient = signInClient;
        this.playersClient = playersClient;
        this.snapshotsClient = snapshotsClient;
        this.files = files;
    }

    private SnapshotsClient client() {
        return snapshotsClient.get();
    }

    void account(PluginCall call) {
        if (!configured) {
            call.resolve(new JSObject().put("ready", false).put("signIn", false));
            return;
        }
        signInClient
            .get()
            .isAuthenticated()
            .addOnCompleteListener((task) -> {
                if (!task.isSuccessful() || !task.getResult().isAuthenticated()) {
                    call.resolve(new JSObject().put("ready", false).put("signIn", true));
                    return;
                }
                playersClient
                    .get()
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
        signInClient
            .get()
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
                    JSArray saves = new JSArray();
                    for (String text : seen) saves.put(text);
                    call.resolve(new JSObject().put("saves", saves));
                } catch (Exception e) {
                    call.reject(e.getMessage(), "failed");
                } finally {
                    if (!opened.isConflict()) client().discardAndClose(opened.getData());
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
        boolean handoff = false;
        try {
            if (!seen.containsAll(copies(opened))) {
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
            handoff = true;
            client()
                .commitAndClose(snapshot, DETAILS)
                .addOnSuccessListener((done) -> call.resolve())
                .addOnFailureListener((e) -> call.reject(e.getMessage(), "failed"));
        } catch (Exception e) {
            call.reject(e.getMessage(), "failed");
        } finally {
            if (!handoff && !opened.isConflict()) client().discardAndClose(opened.getData());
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
