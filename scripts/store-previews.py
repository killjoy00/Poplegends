import re, urllib.request, html, concurrent.futures
apps=['bubble-witch-3-saga/id1095254858','bubble-shooter-panda-pop/id700970012','bubble-shooter-classic-pop/id1392850214','bubble-pop-origin-puzzle-game/id1487907763']
def preview(app):
    try:
        doc=html.unescape(urllib.request.urlopen('https://apps.apple.com/us/app/'+app,timeout=25).read().decode()).replace(r'\/','/')
        links=list(dict.fromkeys(re.findall(r'https://[\w.-]+\.apple\.com/[^\s"<>]+?\.m3u8|https://[\w.-]+\.mzstatic\.com/[^\s"<>]+?\.(?:m3u8|mp4)',doc)))
        print(app,len(doc),len(links),doc.count('.m3u8'),doc.count('.mp4'),doc.count('videoUrl'),links[:1],flush=True)
    except Exception as e: print(app,type(e).__name__,str(e)[:100])
with concurrent.futures.ThreadPoolExecutor(3) as pool: list(pool.map(preview,apps))
