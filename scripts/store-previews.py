"""Measure only public App Store trailer geometry. No frames are retained."""
import cv2 as cv
import numpy as np
import statistics
import math
import subprocess
import re
import urllib.request

# US app listing, trailer ID
apps = {'panda': 'bubble-shooter-panda-pop/id700970012',
        'witch': 'bubble-witch-3-saga/id1095254858'}
# Fixed sampling windows from the first pass over these specific edits.
# Each tuple gives first frame, last frame, and approximate endpoint centers
# at width 300. Track moving circles near the line, never use the anchors
# themselves for the speed estimate. Skip the cut before the second volley.
tracks = {
    'P293297958_default.m3u8': [
        ('volley-left', 116, 121, (124,402), (62,256)),
        ('volley-right', 116, 123, (156,406), (288,232)),
        ('second-volley-right', 222, 226, (190,378), (270,276)),
    ],
    'P62163511_default.m3u8': [
        ('single', 125, 129, (146,418), (130,246)),
    ],
}
cv.setNumThreads(2)


def report(name, window, observations):
    label, start, end, a, b = window
    hits = []
    for i in range(start, end+1):
        ms, motion, data = observations[i]
        if motion > 35:
            raise ValueError('Scene change within sample')
        t = (i-start)/(end-start)
        expected = [u+(v-u)*t for u,v in zip(a,b)]
        nearest = sorted((math.dist(c[:2], expected), c) for c in data
                         if 11 <= c[2] <= 21 and c[3] >= 20)
        if nearest and nearest[0][0] <= 16:
            hits.append((i,ms,nearest[0][1]))
    if len(hits) < 3 or hits[0][0]!=start or hits[-1][0]!=end:
        raise ValueError('Cannot reproduce trajectory ' + label)
    if any(y[1]<=x[1] or y[2][1]>=x[2][1] for x,y in zip(hits,hits[1:])):
        raise ValueError('Invalid time or direction')
    diameter = 2*statistics.median(c[2] for _,_,c in hits)
    elapsed = hits[-1][1]-hits[0][1]
    speed = math.dist(hits[-1][2][:2],hits[0][2][:2])*1000/elapsed/diameter
    print('RESULT',name,label,[(i,round(ms,2),c[:3]) for i,ms,c in hits],
          'diameter',diameter,'diameters/sec',round(speed,2),flush=True)
    return speed


def measure(name, app):
    doc = urllib.request.urlopen('https://apps.apple.com/us/app/' + app, timeout=25).read().decode()
    link = re.search(r'https://apptrailers\.itunes\.apple\.com/itunes-assets/[a-zA-Z0-9_./-]+\.m3u8', doc)
    if not link:
        raise ValueError("No App Store preview")
    clip = link.group().split('/')[-1]
    windows = tracks[clip]
    observations = {}
    stream = cv.VideoCapture(link.group(), cv.CAP_FFMPEG)
    if not stream.isOpened():
        raise ValueError("Stream unavailable")
    prev = None
    for i in range(max(w[2] for w in windows)+1):
        ok, frame = stream.read()
        if not ok:
            break
        h, w = frame.shape[:2]
        frame = cv.resize(frame, (300, round(h*300/w)), interpolation=cv.INTER_AREA)
        ms = stream.get(cv.CAP_PROP_POS_MSEC)
        gray = cv.cvtColor(frame, cv.COLOR_BGR2GRAY)
        diff = cv.absdiff(prev, frame) if prev is not None else np.zeros_like(frame)
        prev = frame
        if not any(v[1]<=i<=v[2] for v in windows): continue
        motion = diff.max(axis=2) > 28
        circles = cv.HoughCircles(cv.GaussianBlur(gray,(3,3),0.8),cv.HOUGH_GRADIENT,1,15,
                                  param1=75,param2=17,minRadius=7,maxRadius=22)
        data = []
        for x,y,r in np.rint(circles[0]).astype(int) if circles is not None else []:
            if x<6 or y<6: continue
            box = np.s_[y-6:y+6,x-6:x+6]
            moving = round(100*motion[box].mean())
            data.append([int(x),int(y),int(r),moving])
        observations[i] = (ms,round(100*motion.mean()),data)
    stream.release()
    print('RESULT', name, clip, w, h, 'timestamps', [round(t[0],2) for t in observations.values()])
    return [report(name, v, observations) for v in windows]


if __name__ == '__main__':
    speeds = [v for name, app in apps.items() for v in measure(name, app)]
    subprocess.run(['node','scripts/cadence-study.mjs',*map(str,speeds)],check=True)
