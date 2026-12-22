"""Hand-authored cutout rigs from the original Pop Legends guardian illustrations.
The head/torso cutouts preserve character identity; the remaining pieces use shaded
material patches from the same source. All parts occupy independent atlas regions.
"""
from pathlib import Path
import sys, json, hashlib, base64, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps
from scipy.ndimage import distance_transform_edt
ROOT=Path(__file__).resolve().parents[1]/'public/art'
OUT=ROOT/'guardian-atlases'; OUT.mkdir(exist_ok=True)
S=2; ORIGIN=120; DIM=480
IDS=['thorn','slime','snow','dragon','forge','golem','manta','roc','mirror','sorcerer','kraken']
P={
 'thorn':('#324228','#c7d98b',(15,163,115,254),(4,137,95,226)),
 'slime':('#3c205c','#f3bf7a',(48,99,183,173),(50,105,180,170)),
 'snow':('#384d72','#def4ff',(6,98,135,186),(83,144,198,252)),
 'dragon':('#2f4c80','#d6faff',(155,26,245,115),(129,168,248,251)),
 'forge':('#472e40','#ffd07d',(7,134,122,221),(180,120,253,234)),
 'golem':('#3b374d','#fbd786',(0,14,91,105),(3,157,113,247)),
 'manta':('#3d427c','#ffda93',(7,9,103,90),(8,109,102,165)),
 'roc':('#432d71','#ffd98e',(6,34,107,112),(18,131,137,242)),
 'mirror':('#4b3b83','#f2d9ff',(4,157,103,250),(151,146,251,245)),
 'kraken':('#2b1660','#c9f6ff',(70,60,186,100),(20,180,110,225)),
 'sorcerer':('#322045','#e5b5ff',(3,133,100,228),(52,127,131,225)),
}

def xy(p):return tuple(round((v+ORIGIN)*S) for v in p)
def smooth_points(points,passes=2):
    for _ in range(passes):
        pts=[]
        for a,b in zip(points,points[1:]+points[:1]):
            pts.extend([(.76*a[0]+.24*b[0],.76*a[1]+.24*b[1]),(.24*a[0]+.76*b[0],.24*a[1]+.76*b[1])])
        points=pts
    return points

def polygon_mask(points, size=(DIM,DIM), transform=xy):
    m=Image.new('L',size); ImageDraw.Draw(m).polygon([transform(p) for p in points],fill=255)
    return m.filter(ImageFilter.GaussianBlur(.55))

def blend(a,b,t):return tuple(round(x*(1-t)+y*t) for x,y in zip(a,b))
def color(s):return tuple(int(s[i:i+2],16) for i in [1,3,5])

def texture_layer(source,rect,mask,edge,light,flip=False):
    bbox=mask.getbbox(); w,h=bbox[2]-bbox[0],bbox[3]-bbox[1]
    tx=source.crop(rect).convert('RGB')
    if flip:tx=ImageOps.mirror(tx)
    tx=ImageOps.fit(tx,(w,h),Image.Resampling.LANCZOS)
    ar=np.asarray(tx).astype(float)
    yy,xx=np.mgrid[0:h,0:w]; nx=xx/max(1,w-1);ny=yy/max(1,h-1)
    lightmap=.70+.41*np.clip(1-np.sqrt(((nx-.32)*.95)**2+((ny-.23)*.83)**2),0,1)-.12*ny
    dist=distance_transform_edt(np.asarray(mask.crop(bbox))>127)
    depth=np.clip(dist/(max(5,min(w,h)*.25)),0,1)
    lightmap=lightmap*(.78+.22*depth)
    ar=np.clip(ar*lightmap[:,:,None],0,255).astype('uint8')
    tile=Image.fromarray(ar).convert('RGBA'); tile.putalpha(mask.crop(bbox))
    layer=Image.new('RGBA',(DIM,DIM)); layer.alpha_composite(tile,bbox[:2])
    # Subtle painted rim and occlusion, rather than flat vector outlines.
    erode=mask.filter(ImageFilter.MinFilter(5)); ring=np.asarray(mask,dtype=np.int16)-np.asarray(erode,dtype=np.int16)
    ring=np.clip(ring,0,255).astype('uint8'); outline=Image.new('RGBA',(DIM,DIM),edge);outline.putalpha(Image.fromarray((ring*.55).astype('uint8')));layer.alpha_composite(outline)
    rim=Image.new('RGBA',(DIM,DIM),light);rim.putalpha(Image.fromarray((ring*.16).astype('uint8')));layer.alpha_composite(rim)
    return layer

class Rig:
    def __init__(self,id):self.id=id;self.source=Image.open(ROOT/'painted'/f'boss-{id}.webp').convert('RGB').resize((256,256));self.parts={};self.edge,self.light,self.tex,self.tex2=P[id]
    def put(self,name,parent,pivot,z,motion,layer):
        assert name not in self.parts and (parent is None or parent in self.parts), (name,parent)
        self.parts[name]=(parent,pivot,z,motion,layer)
    def shape(self,name,parent,pivot,z,motion,points,rect=None,flip=False):
        organic=self.id in ('thorn','slime','snow','manta','roc','sorcerer') or 'hand' in name
        if organic and ('wing' not in name or self.id=='manta'):points=smooth_points(points,2)
        elif 'wing' not in name and 'prism' not in name:points=smooth_points(points,1)
        m=polygon_mask(points); l=texture_layer(self.source,rect or self.tex,m,self.edge,self.light,flip)
        self.put(name,parent,pivot,z,motion,l)
    def cut(self,name,parent,pivot,z,motion,srcpoly,box,flip=False):
        m=polygon_mask(srcpoly,(256,256),lambda p:tuple(p));b=m.getbbox(); im=self.source.convert('RGBA');im.putalpha(m);im=im.crop(b)
        if flip:im=ImageOps.mirror(im)
        x0,y0,x1,y1=box; im=im.resize(((x1-x0)*S,(y1-y0)*S),Image.Resampling.LANCZOS)
        l=Image.new('RGBA',(DIM,DIM));l.alpha_composite(im,xy((x0,y0)));self.put(name,parent,pivot,z,motion,l)
    def limb(self,k,shoulder,elbow,hand,w1,w2,z=1,m='arm',r1=None,r2=None,tip='claw'):
        # Separate upper limb and lower limb around an overlapping rounded joint.
        side='left' if k<0 else 'right';upper=side+'-upper';lower=side+'-lower'
        def contour(a,b,w,cap=.17):
            ax,ay=a;bx,by=b;dx=bx-ax;dy=by-ay;ln=max(1,math.hypot(dx,dy));ux=dx/ln;uy=dy/ln;nx=-uy;ny=ux
            return [(ax-ux*w*.25+nx*w*.38,ay-uy*w*.25+ny*w*.38),(ax-ux*w*.1-nx*w*.45,ay-uy*w*.1-ny*w*.45),(ax+dx*.5-nx*w*.55,ay+dy*.5-ny*w*.55),(bx+ux*w*.28-nx*w*.38,by+uy*w*.28-ny*w*.38),(bx+ux*w*.35,by+uy*w*.35),(bx+ux*w*.23+nx*w*.4,by+uy*w*.23+ny*w*.4),(ax+dx*.45+nx*w*.53,ay+dy*.45+ny*w*.53)]
        self.shape(upper,'body',shoulder,z,[[m,k*.75],['hit',k*.08]],contour(shoulder,elbow,w1),r1 or self.tex,flip=k>0)
        self.shape(lower,upper,elbow,z+1,[[m,k*-.42],['strike',k*.12]],contour(elbow,hand,w2),r2 or self.tex2,flip=k>0)
        hx,hy=hand
        if tip=='claw':
            points=[(hx-w2*.50,hy-5),(hx+w2*.40,hy-7),(hx+w2*.53,hy+8),(hx+w2*.25,hy+14),(hx+w2*.08,hy+8),(hx-w2*.06,hy+16),(hx-w2*.21,hy+9),(hx-w2*.38,hy+13),(hx-w2*.58,hy+5)]
            self.shape(side+'-hand',lower,hand,z+2,[['strike',k*.13]],points,r2 or self.tex2,flip=k>0)
        elif tip=='gel':
            self.shape(side+'-hand',lower,hand,z+2,[['breath',k*.12]],[(hx-13,hy-9),(hx-4,hy-16),(hx+11,hy-12),(hx+17,hy),(hx+9,hy+13),(hx-8,hy+12),(hx-17,hy+3)],r2 or self.tex2)
    def leg(self,k,hip,knee,foot,w=25):
        side='left' if k<0 else 'right';x,y=hip;a,b=knee;f,g=foot
        self.shape(side+'-thigh','body',hip,-4,[['breath',k*.018],['strike',k*.05]],[(x-w*.5,y-8),(x+w*.5,y-8),(a+w*.52,b),(a+w*.28,b+9),(a-w*.47,b+9),(a-w*.55,b-5)],self.tex2,k>0)
        self.shape(side+'-foot',side+'-thigh',knee,-3,[['tail',k*.07]],[(a-w*.47,b-9),(a+w*.47,b-9),(f+w*.4,g-7),(f+w*.7,g+6),(f+w*.4,g+12),(f-w*.65,g+12),(f-w*.75,g+5),(f-w*.4,g-7)],self.tex2,k>0)
    def wing(self,k,shoulder,tip,kind):
        side='left' if k<0 else 'right';sx,sy=shoulder;ex,ey=tip;dx=ex-sx;dy=ey-sy
        def pt(t,o):return (sx+dx*t,sy+dy*t+o)
        if kind=='manta': pts=[pt(-.05,-7),pt(.22,-21),pt(.65,-37),pt(1,-30),pt(.95,-8),pt(.7,11),pt(.45,26),pt(.13,19),pt(-.08,12)]
        elif kind=='roc':pts=[pt(-.06,-9),pt(.2,-20),pt(.65,-34),pt(1,-28),pt(.91,-5),pt(.8,-11),pt(.85,16),pt(.62,9),pt(.65,33),pt(.42,25),pt(.31,37),pt(.08,19)]
        else:pts=[pt(-.06,-6),pt(.25,-33),pt(.63,-42),pt(1,-30),pt(.82,-9),pt(.94,8),pt(.62,1),pt(.68,30),pt(.37,16),pt(.09,22)]
        self.shape(side+'-wing','body',shoulder,-7,[['wing',k*.7],['strike',k*.12]],pts,self.tex,k<0)
        p=pt(.63,-9)
        self.shape(side+'-wingtip',side+'-wing',p,-8,[['wing',k*.4],['breath',k*.025]],[pt(.47,-14),pt(.86,-29),pt(1.08,-28),pt(1.0,-1),pt(.87,-5),pt(.94,17),pt(.69,8),pt(.58,21)],self.tex,k<0)
    def tail(self,base,bend,end,w=18):
        x,y=base;a,b=bend;c,d=end
        self.shape('tail-base','body',base,-6,[['tail',.65]],[(x-w,y-4),(x+w,y-4),(a+w*.7,b-4),(a+w*.55,b+8),(a-w*.65,b+7),(a-w*.7,b-6)],self.tex2)
        self.shape('tail-tip','tail-base',bend,-5,[['tail',.55]],[(a-w*.7,b-6),(a+w*.65,b-6),(c+w*.4,d-8),(c+w*.6,d-17),(c+w*.9,d-4),(c+w*.2,d+8),(c-w*.5,d+6)],self.tex2)
    def export(self):
        # Shelf pack with transparent padding, preserving actual pivot coordinates.
        rects={}; W=1024; x=y=4; rh=0; sprites=[]
        for name,(parent,pivot,z,motion,layer) in self.parts.items():
            bbox=layer.getbbox();px,py=xy(pivot);l,t,r,b=bbox;l=max(0,min(l,px)-3);t=max(0,min(t,py)-3);r=min(DIM,max(r,px+1)+3);b=min(DIM,max(b,py+1)+3)
            sprite=layer.crop((l,t,r,b));w,h=sprite.size
            if x+w+4>W:x=4;y+=rh+8;rh=0
            pp=(0,0) if parent is None else self.parts[parent][1]
            rects[name]={'id':name,'parent':parent,'rect':[x,y,w,h],'x':pivot[0]-pp[0],'y':pivot[1]-pp[1],'px':px-l,'py':py-t,'z':z,'scale':1/S,'motion':motion};sprites.append((sprite,x,y));x+=w+8;rh=max(rh,h)
        H=y+rh+4;atlas=Image.new('RGBA',(W,H));
        for im,x,y in sprites:atlas.alpha_composite(im,(x,y))
        path=OUT/f'{self.id}.webp';atlas.save(path,'WEBP',quality=92,method=6,alpha_quality=100)
        idle=Image.new('RGBA',(DIM,DIM));
        for name,(_,_,_,_,l) in sorted(self.parts.items(),key=lambda q:q[1][2]):idle.alpha_composite(l)
        return {'url':f'./art/guardian-atlases/{self.id}.webp','width':W,'height':H,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'parts':list(rects.values())},idle

def make(id):
 r=Rig(id)
 # Each character is traced in its original visual identity; body components overlap at the joints.
 if id=='thorn':
    r.cut('body',None,(0,0),0,[['breath',.012]],[(0,168),(14,145),(52,153),(77,134),(114,142),(148,135),(187,155),(217,163),(235,197),(213,211),(217,247),(196,255),(13,255),(0,239)],(-55,-27,51,67))
    r.shape('neck','body',(0,-23),-1,[['head',.25]],[(-19,-47),(19,-47),(28,-11),(-25,-7)],(114,104,173,151));r.cut('head','neck',(0,-25),6,[['head',1.3]],[(15,0),(36,0),(46,18),(64,19),(72,4),(91,0),(108,20),(131,15),(149,34),(174,31),(179,12),(198,3),(214,0),(211,20),(226,28),(244,16),(255,0),(255,31),(242,49),(224,60),(209,71),(224,79),(211,89),(192,94),(184,114),(177,138),(160,158),(144,159),(129,130),(103,137),(105,115),(75,111),(87,96),(51,94),(83,76),(91,64),(63,58),(44,43),(31,35),(20,19)],(-68,-105,77,-7))
    for k in [-1,1]:r.leg(k,(k*23,46),(k*29,72),(k*34,91),28);r.limb(k,(k*38,-9),(k*67,14),(k*82,36),29,24,-2,tip='claw')
    r.tail((0,46),(42,65),(79,62),15)
 elif id=='slime':
    r.cut('body',None,(0,0),0,[['breath',.022]],[(20,132),(38,99),(63,70),(97,59),(135,58),(167,69),(194,86),(218,118),(230,151),(216,183),(237,208),(222,230),(197,246),(155,254),(111,255),(66,249),(33,239),(3,219),(0,177)],(-74,-49,74,78))
    r.cut('crown','body',(0,-39),7,[['head',1.4],['breath',.05]],[(30,23),(48,2),(56,19),(77,18),(94,1),(111,18),(142,2),(155,6),(170,28),(166,48),(147,60),(64,73),(36,63)],(-45,-84,37,-35))
    for k in [-1,1]:r.limb(k,(k*58,19),(k*76,33),(k*91,29),31,26,-2,r1=(54,91,133,145),r2=(64,109,132,150),tip='gel')
    # Royal staff remains an independently hinged prop.
    r.shape('staff','right-hand',(88,28),6,[['arm',-.45]],[(84,51),(91,51),(96,-64),(89,-64)],(236,73,254,171));r.cut('staff-orb','staff',(93,-61),7,[['head',.8]],[(202,4),(220,0),(242,0),(255,12),(255,55),(242,73),(220,67),(205,49),(196,25)],(69,-104,111,-61))
 elif id=='snow':
    r.cut('body',None,(0,0),0,[['breath',.012]],[(0,118),(23,96),(53,86),(95,95),(133,104),(167,105),(194,124),(220,148),(233,186),(222,253),(16,255),(0,223)],(-57,-30,54,62))
    r.shape('neck','body',(0,-25),2,[['head',.22]],[(-25,-45),(25,-45),(27,-7),(-29,-7)],(115,79,168,129));r.cut('head','neck',(0,-24),6,[['head',1.3]],[(37,40),(55,22),(73,18),(89,30),(102,13),(130,12),(147,24),(159,33),(177,38),(189,49),(189,62),(177,76),(186,93),(180,118),(164,137),(139,149),(114,147),(81,131),(59,112),(40,90),(31,67)],(-43,-93,46,-15))
    for k in [-1,1]:r.leg(k,(k*23,43),(k*29,68),(k*37,89),31);r.limb(k,(k*43,-13),(k*65,22),(k*78,52),38,34,-2,tip='claw')
 elif id=='dragon':
    r.cut('body',None,(0,0),0,[['breath',.016]],[(102,130),(137,101),(162,104),(200,81),(245,72),(255,88),(255,255),(89,255),(108,211),(88,205),(121,175),(97,168)],(-47,-23,48,67))
    r.cut('head','body',(0,-23),6,[['head',1.2]],[(8,72),(30,60),(46,30),(88,7),(75,35),(129,6),(152,0),(143,26),(190,8),(219,0),(201,24),(246,10),(255,17),(235,44),(252,54),(220,69),(230,83),(196,97),(188,122),(174,145),(156,164),(126,160),(116,130),(92,121),(69,137),(58,166),(48,154),(44,130),(25,114),(18,96)],(-66,-93,63,-8))
    for k in [-1,1]:r.wing(k,(k*27,-9),(k*93,-29),'dragon');r.leg(k,(k*20,43),(k*26,64),(k*35,85),24);r.limb(k,(k*28,2),(k*47,21),(k*55,40),19,16,2,tip='claw')
    r.tail((15,42),(57,66),(91,54),15)
 elif id=='forge':
    r.cut('body',None,(0,0),0,[['breath',.012]],[(101,114),(124,92),(161,95),(182,94),(210,90),(255,101),(255,255),(132,255),(100,226),(111,197),(89,177)],(-49,-27,57,62))
    r.shape('neck','body',(0,-26),2,[['head',.2]],[(-23,-42),(23,-42),(31,-7),(-31,-7)],(121,92,168,141));r.cut('head','neck',(0,-27),7,[['head',1.2]],[(38,0),(60,0),(51,23),(59,40),(73,46),(94,29),(105,29),(122,20),(146,26),(159,39),(180,31),(192,15),(196,0),(214,0),(231,20),(235,38),(229,58),(211,75),(197,88),(192,105),(172,128),(160,143),(126,145),(94,129),(81,108),(67,99),(59,79),(45,69),(34,47),(32,23)],(-62,-105,57,-8))
    for k in [-1,1]:r.leg(k,(k*25,44),(k*31,70),(k*39,88),34);r.limb(k,(k*40,-15),(k*68,18),(k*78,42),38,33,-2,tip='claw')
    r.shape('hammer-handle','left-hand',(-77,42),5,[['arm',.4]],[(-80,48),(-73,48),(-66,-25),(-74,-25)],(78,212,97,252))
    r.cut('hammer','hammer-handle',(-70,-23),6,[['head',.4]],[(2,137),(46,106),(84,121),(124,151),(120,193),(80,219),(38,207),(2,180)],(-110,-60,-49,-8))
 elif id=='golem':
    r.cut('body',None,(0,0),1,[['breath',.01]],[(72,91),(99,72),(139,76),(168,89),(188,84),(227,97),(255,133),(255,214),(232,244),(195,255),(83,255),(60,218),(51,164),(56,118)],(-54,-32,54,61))
    r.shape('neck','body',(0,-29),4,[['head',.28]],[(-22,-46),(22,-46),(24,-8),(-24,-8)],(109,73,166,101));r.cut('head','neck',(0,-27),6,[['head',1.4]],[(91,51),(99,31),(111,21),(133,16),(153,18),(174,29),(181,48),(179,63),(166,77),(142,82),(119,76),(97,67)],(-34,-77,34,-26))
    for k in [-1,1]:r.leg(k,(k*25,43),(k*29,67),(k*38,87),34);r.limb(k,(k*42,-15),(k*67,18),(k*83,45),43,37,-2,tip='claw')
 elif id=='manta':
    r.cut('body',None,(0,0),2,[['breath',.025]],[(51,105),(90,82),(114,81),(147,92),(176,113),(195,130),(191,150),(166,170),(121,188),(84,199),(60,183),(80,167),(49,155),(33,136)],(-45,-29,50,44))
    r.cut('head','body',(15,-10),6,[['head',1.2]],[(116,75),(129,64),(147,63),(163,80),(176,95),(191,97),(209,111),(230,115),(236,130),(228,146),(212,157),(190,161),(172,149),(151,148),(134,130),(125,112),(112,101)],(-3,-49,64,11))
    for k in [-1,1]:r.wing(k,(k*25,-4),(k*91,-32),'manta')
    r.tail((-14,31),(-45,59),(-68,80),13)
 elif id=='roc':
    r.cut('body',None,(0,0),0,[['breath',.016]],[(42,120),(76,109),(116,114),(154,116),(192,151),(214,170),(223,206),(207,242),(177,255),(41,255),(18,234),(31,211),(13,187),(39,168),(23,151)],(-48,-24,50,67))
    r.cut('head','body',(0,-20),6,[['head',1.35]],[(9,19),(48,22),(76,10),(112,5),(148,12),(175,20),(201,25),(224,39),(237,51),(247,68),(244,91),(236,108),(230,86),(218,84),(207,115),(194,139),(182,162),(164,172),(148,157),(111,158),(93,135),(66,137),(74,118),(41,113),(66,97),(40,85),(54,73),(27,66),(41,54)],(-58,-95,66,-6))
    for k in [-1,1]:r.wing(k,(k*29,-9),(k*94,-27),'roc');r.leg(k,(k*19,44),(k*22,70),(k*29,90),25)
    r.tail((0,41),(-26,66),(-49,89),17)
 elif id=='mirror':
    r.cut('body',None,(0,0),0,[['breath',.015]],[(18,164),(55,141),(90,135),(122,137),(150,131),(189,153),(221,175),(235,205),(226,255),(23,255),(3,225)],(-51,-24,51,63))
    r.cut('head','body',(0,-23),6,[['head',1.35]],[(47,51),(66,42),(86,51),(91,20),(105,6),(114,44),(132,58),(157,53),(164,23),(185,7),(184,42),(208,20),(220,5),(223,40),(213,60),(207,80),(193,90),(170,108),(162,132),(147,157),(126,169),(117,147),(106,127),(89,105),(69,93),(49,76),(41,66)],(-57,-98,59,-8))
    for k in [-1,1]:r.leg(k,(k*23,45),(k*27,68),(k*34,88),25);r.limb(k,(k*36,-8),(k*62,15),(k*79,29),25,21,-2,tip='claw');r.shape(('left' if k<0 else 'right')+'-prism','body',(k*42,2),-6,[['wing',k*.52],['strike',k*.13]],[(k*37,7),(k*52,-35),(k*82,-48),(k*77,-14),(k*98,-24),(k*90,14),(k*66,38),(k*51,31)],r.tex,flip=k>0)
    r.tail((12,43),(51,64),(82,50),17)
 elif id=='sorcerer':
    r.cut('body',None,(0,0),0,[['breath',.014]],[(0,114),(27,98),(61,111),(91,116),(127,114),(157,140),(169,175),(194,209),(183,232),(159,246),(125,250),(108,255),(84,249),(63,254),(29,248),(5,255),(0,238)],(-58,-28,55,91))
    r.cut('head','body',(0,-22),6,[['head',1.35]],[(3,57),(8,26),(17,0),(43,0),(60,35),(81,40),(105,27),(132,4),(143,18),(145,35),(164,26),(172,47),(181,61),(185,75),(177,94),(161,107),(149,124),(118,144),(96,139),(66,132),(40,124),(26,106),(6,97)],(-55,-98,56,-9))
    for k in [-1,1]:r.limb(k,(k*36,-9),(k*61,20),(k*77,7),31,26,-2,tip='claw')
    r.cut('orb','right-hand',(81,-8),7,[['wing',.38],['head',.7]],[(193,87),(215,84),(238,88),(255,109),(255,138),(244,163),(219,170),(197,157),(183,137),(183,107)],(60,-53,104,-9))
 elif id=='kraken':
    # Pieces keep their places from the portrait, so each arm swings from its own root.
    def part(name,parent,pivot,z,motion,poly):
        xs=[p[0] for p in poly];ys=[p[1] for p in poly];k=.69
        at=lambda x,y:(round((x-128)*k),round((y-132)*k))
        r.cut(name,parent,at(*pivot),z,motion,poly,at(min(xs),min(ys))+at(max(xs),max(ys)))
    part('body',None,(128,132),2,[['breath',.022]],[(62,58),(76,34),(98,19),(128,13),(158,19),(180,34),(194,58),(201,86),(199,116),(193,146),(188,166),(178,182),(150,184),(106,184),(78,182),(68,166),(63,146),(57,116),(55,86)])
    part('crown','body',(128,86),7,[['head',.9],['breath',.03]],[(57,90),(60,74),(84,65),(108,61),(114,34),(119,27),(128,48),(138,27),(143,34),(148,61),(172,65),(196,74),(199,90),(172,82),(146,80),(128,99),(110,80),(84,82)])
    for side,m in (('left',lambda x:x),('right',lambda x:256-x)):
        k=-1 if side=='left' else 1
        flip=lambda pts:[(m(x),y) for x,y in pts]
        part(side+'-wing','body',(m(60),90),1,[['wing',k*.5],['strike',k*.1]],flip([(24,45),(46,49),(61,62),(62,86),(62,111),(46,114),(30,119),(33,103),(24,91),(15,86),(26,78),(31,66)]))
        part(side+'-upper','body',(m(80),178),-2,[['arm',k*.5],['tail',k*.18]],flip([(0,72),(12,60),(27,58),(29,74),(15,82),(15,120),(24,150),(46,180),(80,172),(84,184),(60,194),(34,196),(14,186),(0,168)]))
        part(side+'-lower','body',(m(104),182),4,[['arm',k*-.42],['strike',k*.16]],flip([(122,178),(108,175),(84,186),(56,188),(28,196),(10,214),(6,236),(14,255),(56,255),(66,240),(62,226),(50,218),(58,222),(78,226),(100,216),(114,206),(120,192)]))
    part('tail-base','body',(128,186),5,[['tail',.5],['breath',.02]],[(116,186),(128,181),(142,186),(150,204),(154,228),(148,250),(140,255),(104,255),(98,244),(100,232),(112,226),(122,228),(121,212)])
 else:raise ValueError(id)
 return r.export()

def main():
 only=sys.argv[1:]
 if only:
    # Rebuild the named rigs and leave the others untouched.
    path=ROOT/'guardian-atlas-manifest.mjs';text=path.read_text();start=text.index('{');end=text.rindex('}')+1
    manifest=json.loads(text[start:end])
    for id in only:
        manifest[id],idle=make(id);print(id,len(manifest[id]['parts']))
    path.write_text(text[:start]+json.dumps(manifest,indent=2)+text[end:]);return
 manifest={}; sheet=Image.new('RGB',(1200,510),'#202238');d=ImageDraw.Draw(sheet)
 for i,id in enumerate(IDS):
    m,idle=make(id);manifest[id]=m
    idle.thumbnail((226,226));x=i%5*240;y=i//5*255;sheet.paste(idle,(x+7,y+3),idle);d.text((x+10,y+230),f'{id} / {len(m["parts"])} joints',fill='#ebdfbd')
    print(id,m['width'],m['height'],len(m['parts']))
 (OUT/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
 sheet.save(Path(__file__).resolve().parents[1]/'guardian-atlas-contact.png')
if __name__=='__main__':main()
