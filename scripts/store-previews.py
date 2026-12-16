"""Measure only public App Store trailer geometry. No frames are retained."""
import cv2 as cv
import numpy as np
import json
import re
import urllib.request

# US app listing, trailer ID
apps = {'panda': 'bubble-shooter-panda-pop/id700970012',
        'witch': 'bubble-witch-3-saga/id1095254858'}
cv.setNumThreads(2)

def measure(name, app):
    doc = urllib.request.urlopen('https://apps.apple.com/us/app/' + app, timeout=25).read().decode()
    link = re.search(r'https://apptrailers\.itunes\.apple\.com/itunes-assets/[a-zA-Z0-9_./-]+\.m3u8', doc)
    if not link:
        raise ValueError("No App Store preview")
    stream = cv.VideoCapture(link.group(), cv.CAP_FFMPEG)
    if not stream.isOpened():
        raise ValueError("Stream unavailable")
    fps = stream.get(cv.CAP_PROP_FPS)
    prev = None
    for i in range(1500):
        ok, frame = stream.read()
        if not ok:
            break
        h, w = frame.shape[:2]
        frame = cv.resize(frame, (300, round(h*300/w)), interpolation=cv.INTER_AREA)
        if i == 0:
            print('RESULT', name, link.group().split('/')[-1], w, h, fps, frame.shape)
        gray = cv.cvtColor(frame, cv.COLOR_BGR2GRAY)
        diff = cv.absdiff(prev, frame) if prev is not None else np.zeros_like(frame)
        prev = frame
        motion = diff.max(axis=2) > 28
        circles = cv.HoughCircles(cv.GaussianBlur(gray,(3,3),0.8),cv.HOUGH_GRADIENT,1,15,
                                  param1=75,param2=17,minRadius=7,maxRadius=22)
        data = []
        for x,y,r in np.rint(circles[0]).astype(int) if circles is not None else []:
            if x<6 or y<6: continue
            box = np.s_[y-6:y+6,x-6:x+6]
            moving = round(100*motion[box].mean())
            if moving<15 and i%10: continue
            data.append([int(x),int(y),int(r),moving,*map(int,frame[box].mean(axis=(0,1)))])
        print('FRAME',name,i,round(100*motion.mean()),json.dumps(data,separators=(',',':')))
    print('RESULT',name,'frames',i)
    stream.release()
    if i<30: raise ValueError('Too few frames')

errors = []
for name, app in apps.items():
    try: measure(name, app)
    except Exception as e:
        errors.append((name,str(e)))
if errors: raise RuntimeError(errors)
