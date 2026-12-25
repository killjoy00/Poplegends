package com.rsm.poplegends.services;

import static org.junit.Assert.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;
import com.google.android.gms.games.AuthenticationResult;
import com.google.android.gms.games.GamesSignInClient;
import com.google.android.gms.games.PlayersClient;
import com.google.android.gms.games.SnapshotsClient;
import com.google.android.gms.games.SnapshotsClient.DataOrConflict;
import com.google.android.gms.games.SnapshotsClient.SnapshotConflict;
import com.google.android.gms.games.snapshot.Snapshot;
import com.google.android.gms.games.snapshot.SnapshotContents;
import com.google.android.gms.games.snapshot.SnapshotMetadata;
import com.google.android.gms.games.snapshot.SnapshotMetadataChange;
import com.google.android.gms.tasks.OnCompleteListener;
import com.google.android.gms.tasks.OnFailureListener;
import com.google.android.gms.tasks.OnSuccessListener;
import com.google.android.gms.tasks.Task;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.Executor;
import org.junit.Before;
import org.junit.Test;
import org.mockito.ArgumentCaptor;

public class CloudSavesTest {

    private GamesSignInClient signInClient;
    private PlayersClient playersClient;
    private SnapshotsClient snapshotsClient;
    private CloudSaves cloud;

    @Before
    public void setUp() {
        signInClient = mock(GamesSignInClient.class);
        playersClient = mock(PlayersClient.class);
        snapshotsClient = mock(SnapshotsClient.class);
        cloud = new CloudSaves(true, () -> signInClient, () -> playersClient, () -> snapshotsClient, Runnable::run);
    }

    @SuppressWarnings("unchecked")
    private static <T> Task<T> okTask(T value) {
        Task<T> task = mock(Task.class);
        when(task.isSuccessful()).thenReturn(true);
        when(task.getResult()).thenReturn(value);
        when(task.addOnCompleteListener(any(OnCompleteListener.class))).thenAnswer((inv) -> {
            OnCompleteListener<T> l = inv.getArgument(0);
            l.onComplete(task);
            return task;
        });
        when(task.addOnSuccessListener(any(OnSuccessListener.class))).thenAnswer((inv) -> {
            OnSuccessListener<T> l = inv.getArgument(0);
            l.onSuccess(value);
            return task;
        });
        when(task.addOnSuccessListener(any(Executor.class), any(OnSuccessListener.class))).thenAnswer((inv) -> {
            Executor exec = inv.getArgument(0);
            OnSuccessListener<T> l = inv.getArgument(1);
            exec.execute(() -> l.onSuccess(value));
            return task;
        });
        when(task.addOnFailureListener(any(OnFailureListener.class))).thenReturn(task);
        return task;
    }

    private static Snapshot snapshot(String body, boolean writeResult) throws IOException {
        Snapshot snap = mock(Snapshot.class);
        SnapshotContents contents = mock(SnapshotContents.class);
        SnapshotMetadata meta = mock(SnapshotMetadata.class);
        when(meta.getSnapshotId()).thenReturn("snap-id");
        when(snap.getMetadata()).thenReturn(meta);
        when(snap.getSnapshotContents()).thenReturn(contents);
        when(contents.readFully()).thenReturn(body.getBytes(StandardCharsets.UTF_8));
        when(contents.writeBytes(any(byte[].class))).thenReturn(writeResult);
        return snap;
    }

    @SuppressWarnings("unchecked")
    private static DataOrConflict<Snapshot> clean(Snapshot snap) {
        DataOrConflict<Snapshot> doc = mock(DataOrConflict.class);
        when(doc.isConflict()).thenReturn(false);
        when(doc.getData()).thenReturn(snap);
        return doc;
    }

    @Test
    public void accountHandlesUnconfiguredUnauthenticatedAndSignedIn() throws Exception {
        CloudSaves off = new CloudSaves(false, () -> signInClient, () -> playersClient, () -> snapshotsClient, Runnable::run);
        PluginCall offCall = mock(PluginCall.class);
        off.account(offCall);
        ArgumentCaptor<JSObject> offRes = ArgumentCaptor.forClass(JSObject.class);
        verify(offCall).resolve(offRes.capture());
        assertFalse(offRes.getValue().getBoolean("ready"));
        assertFalse(offRes.getValue().getBoolean("signIn"));

        AuthenticationResult noAuth = mock(AuthenticationResult.class);
        when(noAuth.isAuthenticated()).thenReturn(false);
        Task<AuthenticationResult> noAuthTask = okTask(noAuth);
        when(signInClient.isAuthenticated()).thenReturn(noAuthTask);
        PluginCall needSignIn = mock(PluginCall.class);
        cloud.account(needSignIn);
        ArgumentCaptor<JSObject> needRes = ArgumentCaptor.forClass(JSObject.class);
        verify(needSignIn).resolve(needRes.capture());
        assertFalse(needRes.getValue().getBoolean("ready"));
        assertTrue(needRes.getValue().getBoolean("signIn"));

        AuthenticationResult authed = mock(AuthenticationResult.class);
        when(authed.isAuthenticated()).thenReturn(true);
        Task<AuthenticationResult> authedTask = okTask(authed);
        Task<String> idTask = okTask("player-42");
        when(signInClient.isAuthenticated()).thenReturn(authedTask);
        when(playersClient.getCurrentPlayerId()).thenReturn(idTask);
        PluginCall readyCall = mock(PluginCall.class);
        cloud.account(readyCall);
        ArgumentCaptor<JSObject> readyRes = ArgumentCaptor.forClass(JSObject.class);
        verify(readyCall).resolve(readyRes.capture());
        assertTrue(readyRes.getValue().getBoolean("ready"));
        assertEquals("player-42", readyRes.getValue().getString("id"));
    }

    @Test
    public void loadReadsSnapshotAndClosesEvenOnError() throws Exception {
        Snapshot snap = snapshot("{\"v\":1}", true);
        Task<DataOrConflict<Snapshot>> openTask = okTask(clean(snap));
        when(snapshotsClient.open(anyString(), eq(true), eq(SnapshotsClient.RESOLUTION_POLICY_MANUAL)))
            .thenReturn(openTask);
        PluginCall loadCall = mock(PluginCall.class);

        cloud.load(loadCall);

        ArgumentCaptor<JSObject> res = ArgumentCaptor.forClass(JSObject.class);
        verify(loadCall).resolve(res.capture());
        JSArray saves = (JSArray) res.getValue().get("saves");
        assertEquals(1, saves.length());
        assertEquals("{\"v\":1}", saves.getString(0));
        verify(snapshotsClient).discardAndClose(snap);

        // If readFully throws, snapshot is still discarded and call rejected.
        Snapshot broken = mock(Snapshot.class);
        SnapshotContents brokenContents = mock(SnapshotContents.class);
        when(broken.getSnapshotContents()).thenReturn(brokenContents);
        when(brokenContents.readFully()).thenThrow(new IOException("corrupt"));
        Task<DataOrConflict<Snapshot>> brokenTask = okTask(clean(broken));
        when(snapshotsClient.open(anyString(), eq(true), eq(SnapshotsClient.RESOLUTION_POLICY_MANUAL)))
            .thenReturn(brokenTask);
        PluginCall badLoad = mock(PluginCall.class);

        cloud.load(badLoad);

        verify(badLoad).reject("corrupt", "failed");
        verify(snapshotsClient).discardAndClose(broken);
    }

    @Test
    public void saveCommitsMatchingStateAndRejectsChangedOrWriteFailureWithClose() throws Exception {
        Snapshot initial = snapshot("{\"v\":1}", true);
        Task<DataOrConflict<Snapshot>> initialTask = okTask(clean(initial));
        when(snapshotsClient.open(anyString(), eq(true), eq(SnapshotsClient.RESOLUTION_POLICY_MANUAL)))
            .thenReturn(initialTask);
        cloud.load(mock(PluginCall.class));

        // Another device saved in between -> reject "changed" and discard snapshot.
        Snapshot newer = snapshot("{\"v\":1,\"other\":true}", true);
        Task<DataOrConflict<Snapshot>> newerTask = okTask(clean(newer));
        when(snapshotsClient.open(anyString(), eq(true), eq(SnapshotsClient.RESOLUTION_POLICY_MANUAL)))
            .thenReturn(newerTask);
        PluginCall staleSave = mock(PluginCall.class);
        when(staleSave.getString("text")).thenReturn("{\"v\":1,\"mine\":true}");
        cloud.save(staleSave);
        verify(staleSave).reject("Another device saved first", "changed");
        verify(snapshotsClient).discardAndClose(newer);

        // writeBytes returns false -> reject "failed" and discard snapshot (no leak).
        Snapshot cantWrite = snapshot("{\"v\":1}", false);
        Task<DataOrConflict<Snapshot>> cantWriteTask = okTask(clean(cantWrite));
        when(snapshotsClient.open(anyString(), eq(true), eq(SnapshotsClient.RESOLUTION_POLICY_MANUAL)))
            .thenReturn(cantWriteTask);
        PluginCall failWrite = mock(PluginCall.class);
        when(failWrite.getString("text")).thenReturn("{\"v\":1,\"mine\":true}");
        cloud.save(failWrite);
        verify(failWrite).reject("Save not written", "failed");
        verify(snapshotsClient).discardAndClose(cantWrite);

        // Happy path -> commitAndClose and resolve.
        Snapshot writable = snapshot("{\"v\":1}", true);
        Task<DataOrConflict<Snapshot>> writableTask = okTask(clean(writable));
        Task<SnapshotMetadata> commitTask = okTask(mock(SnapshotMetadata.class));
        when(snapshotsClient.open(anyString(), eq(true), eq(SnapshotsClient.RESOLUTION_POLICY_MANUAL)))
            .thenReturn(writableTask);
        when(snapshotsClient.commitAndClose(eq(writable), any(SnapshotMetadataChange.class)))
            .thenReturn(commitTask);
        PluginCall okSave = mock(PluginCall.class);
        when(okSave.getString("text")).thenReturn("{\"v\":1,\"mine\":true}");
        cloud.save(okSave);
        verify(okSave).resolve();
        verify(snapshotsClient, never()).discardAndClose(writable);
    }

    @Test
    @SuppressWarnings("unchecked")
    public void saveResolvesConflictAndRequestsReRead() throws Exception {
        Snapshot a = snapshot("{\"a\":1}", true);
        Snapshot b = snapshot("{\"b\":2}", true);
        SnapshotContents resolution = mock(SnapshotContents.class);
        when(resolution.writeBytes(any(byte[].class))).thenReturn(true);
        SnapshotConflict conflict = mock(SnapshotConflict.class);
        when(conflict.getConflictId()).thenReturn("cid-1");
        when(conflict.getSnapshot()).thenReturn(a);
        when(conflict.getConflictingSnapshot()).thenReturn(b);
        when(conflict.getResolutionSnapshotContents()).thenReturn(resolution);
        DataOrConflict<Snapshot> conflicted = mock(DataOrConflict.class);
        when(conflicted.isConflict()).thenReturn(true);
        when(conflicted.getConflict()).thenReturn(conflict);

        Task<DataOrConflict<Snapshot>> conflictTask = okTask(conflicted);
        when(snapshotsClient.open(anyString(), eq(true), eq(SnapshotsClient.RESOLUTION_POLICY_MANUAL)))
            .thenReturn(conflictTask);
        cloud.load(mock(PluginCall.class));

        Snapshot resolvedSnap = snapshot("{\"a\":1,\"b\":2}", true);
        Task<DataOrConflict<Snapshot>> resolvedTask = okTask(clean(resolvedSnap));
        when(
            snapshotsClient.resolveConflict(
                eq("cid-1"),
                eq("snap-id"),
                any(SnapshotMetadataChange.class),
                eq(resolution)
            )
        ).thenReturn(resolvedTask);

        PluginCall saveCall = mock(PluginCall.class);
        when(saveCall.getString("text")).thenReturn("{\"a\":1,\"b\":2}");
        cloud.save(saveCall);

        verify(saveCall).reject("Combined another copy", "changed");
        verify(snapshotsClient).discardAndClose(resolvedSnap);
    }
}
