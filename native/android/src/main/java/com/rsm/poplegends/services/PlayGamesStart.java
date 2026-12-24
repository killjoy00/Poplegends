package com.rsm.poplegends.services;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import com.google.android.gms.games.PlayGamesSdk;

/** Starts Google Play Games with the app, but only when this build has an ID for it. */
public class PlayGamesStart extends ContentProvider {

    static boolean configured(Context context) {
        return !context.getString(R.string.pop_play_games_id).trim().isEmpty();
    }

    @Override
    public boolean onCreate() {
        Context context = getContext();
        if (context != null && configured(context)) PlayGamesSdk.initialize(context);
        return true;
    }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection, String[] args, String order) {
        return null;
    }

    @Override
    public String getType(Uri uri) {
        return null;
    }

    @Override
    public Uri insert(Uri uri, ContentValues values) {
        return null;
    }

    @Override
    public int delete(Uri uri, String selection, String[] args) {
        return 0;
    }

    @Override
    public int update(Uri uri, ContentValues values, String selection, String[] args) {
        return 0;
    }
}
