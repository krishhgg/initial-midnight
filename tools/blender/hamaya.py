"""Tsubaki. Main houses, storehouses and the workrooms lining the shore road."""
from mesh import *
from funaya import *
from fishery import hoop,coil,crate
from random import Random

mantle=mat('716151',.723,0,192)
sawn=mat('774e32',.692,0,172)
fir=mat('b38c5d',.611,0,172)
chestnut=mat('603d28',.617,0,172)
board=mat('382a21',.714,0,172)
bamboo=mat('b28f55',.688,0,172)
reeds=mat('9c8555',.776,0,192)
blueTile=mat('33444c',.413,.211,20)
silt=mat('71685f',.842,0,11)
riverstone=mat('b6b2a7',.813,0,11)
stained=mat('908579',.75,0,195)
porcelain=mat('e8e4d4',.294,.18)
china=mat('597986',.251,.173)
charcoal=mat('28211e',.719,0,192)
enamel=mat('324139',.234,.246,166)
ash=mat('6e6256',.811,0,196)
ume=mat('b85138',.479,.063)
jade=mat('294e49',.296,.309,19)
olivine=mat('665935',.292,.211,19)
amber=mat('91481f',.266,.211,19)
labelWhite=mat('e9d9b3',.583)
labelRed=mat('98311e',.527)
gold=mat('f4b83e',.349,.288,19)
steel=mat('abb0ad',.342,.587,19)
teak=mat('824028',.466,.042,172)
shadow=mat('1e1c18',.861)
yellow=mat('e4a827',.396,.088,166)
boxRed=mat('ac391c',.463,.083,166)
boxBlue=mat('396373',.466,.063,166)
seaweed=mat('27302a',.771)
berry=mat('d23018',.354,.023)
silverFish=mat('bbcad3',.187,.445,19)
flesh=mat('de7b65',.524)
matte=mat('d9cb99',.769,0,163)
chili=mat('af3627',.342,.028,169,.732)
rows=[old,timber,new,walnut,timber,timber2]
facade=[white,walnut,ironwood,clay,mantle,white]
hue=[clear,night,cold,glass,night,clear]
roofs=[tile,blueTile,ridge,tile,slate,ridge]
h=[6.189,5.829,6.378,5.192,6.067,6.57]
rise=[2.512,2.27,2.302,1.771,1.989,2.724]
X=4.487
Z=5.06

def timberGrid(o,y,z,w,n,height,lite,tone=timber):
    for j in range(n+1):
        x=(j/n-.5)*w
        o.box((x,y,z),(.143,height,.176),tone)
        if lite:continue
        for t in [-1,1]:
            o.box((x,y+t*(height*.5-.131),z+.108),(.269,.127,.134),tone)
            o.rod((x,y+t*(height*.5-.131),z+.16),(x,y+t*(height*.5-.131),z+.188),.023,iron,6)

def residential(o,k,lod):
    lite=lod!=0
    w=X*2;z=Z
    timber=rows[k]
    # Beams extend past the plaster so that angled sunlight reveals
    # the depth of the post and lintel joints.
    if k in [0,4]:
        o.box((0,1.529,z),(w,2.684,.189),clay if k==0 else ash)
        slats(o,0,.724,z+.129,w,1.11,lite,81+k,17)
    else:slats(o,0,1.468,z,w,2.757,lite,91+k,29 if k in (2,3) else 5)
    center=[-.764,-2.645,1.731,2.624,-1.757,.148][k]
    door=[2.045,2.543,2.471,2.071,3.419,3.271][k]
    if k==5:
        slats(o,center,1.313,z+.216,door,2.513,lite,26,11)
        for sign in [-1,1]:
            u=center+sign*door*.5
            o.box((u,1.446,z+.393),(.224,2.689,.318),white)
            o.box((u,1.481,z+.546),(.095,2.462,.126),grey)
            o.box((center+sign*.113,1.317,z+.363),(.066,.286,.073),iron)
        o.box((center,1.373,z+.372),(.071,2.34,.106),old)
        o.box((center,.873,z+.408),(door,.086,.059),iron)
        o.box((center,1.982,z+.408),(door,.086,.059),iron)
    else:panel(o,center,1.364,z+.151,door,2.233,lite,hue[(k+2)%6],timber,k not in (1,3))
    o.box((center,.062,z+.64),(door+.44,.147,1.2),riverstone)
    o.box((center,.17,z+.426),(door+.198,.096,.856),silt)
    for low,high in [(-X+.383,center-door*.5-.391),(center+door*.5+.391,X-.383)]:
        if high-low<1.173:continue
        x=(low+high)*.5;size=high-low
        if k==3:
            slats(o,x,1.402,z+.224,size,2.143,lite,328,33)
            panel(o,x,1.926,z+.292,size-.287,.733,lite,cold,timber,False)
        elif k==5:
            o.box((x,1.518,z+.063),(size,2.594,.312),white)
            panel(o,x,1.814,z+.23,size-.224,.764,lite,cold,old,True)
        else:panel(o,x,1.614,z+.167,size,1.331,lite,hue[k],timber,k!=4)
        if lod==2:continue
        if k in (2,4):
            n=round(size/(.241 if lite else .107))
            for i in range(n+1):
                o.box((low+i*size/n,1.408,z+.489),(.051,1.917,.061),timber)
            for y in [.536,1.133,1.978,2.287]:o.box((x,y,z+.512),(size+.147,.084,.054),timber)
        if k in (0,1):
            fence(o,x,.664,z+.432,size,.646,timber,lite)
            if k==1:blind(o,x,2.013,z+.41,size,.871,lite)
        if not lite and k not in (2,4):
            condenser(o,x,.593,z+.403)
            for u in [-.326,.326]:o.box((x+u,.173,z+.394),(.126,.22,.467),sandstone)
    if lod==2:return
    for s in [-1,1]:
        u=center+s*(door*.5+.133)
        o.box((u,1.449,z+.268),(.187,2.653,.287),timber)
        o.box((u,.316,z+.271),(.246,.446,.301),granite)
    o.box((center,2.541,z+.282),(door+.674,.12,.303),timber)
    if k==5 or k==3:
        awning(o,center,2.932,z+.288,door+.673,1.122,roofs[k],lite,True)
    else:
        awning(o,0,2.972,z+.118,9.357,1.439,roofs[k],lite,True)
    if not lite:
        # Brass handles, the door bell, and an enamel house number.
        s=1 if center<0 else -1
        if k!=5:
            for t in [-1,1]:
                x=center+.113*t
                o.rod((x,1.014,z+.309),(x,1.472,z+.31),.023,brass,8)
                o.rod((x,1.011,z+.294),(x,1.011,z+.354),.024,brass,8)
            o.box((center+s*(door*.5+.122),1.31,z+.421),(.113,.194,.047),iron)
            o.rod((center+s*(door*.5+.122),1.324,z+.442),(center+s*(door*.5+.122),1.324,z+.467),.042,ali,12)
        letterbox(o,center+s*(door*.5+.511),z+.371,k+2)
        power(o,-s*(X-.494),z+.152,-s)
        lantern(o,center-s*(door*.5+.157),2.072,z+.497,1.136)

def loft(o,k,lod,shop):
    lite=lod!=0
    z=Z-.146
    w=2*X
    top=h[k]
    facing=facade[k]
    tint=rows[k]
    high=top-2.827
    if k in [0,3,5]:
        o.box((0,top-high*.5,z),(w,high,.159),facing)
    else:slats(o,0,top-high*.5,z,w,high,lite,k+8,14 if k==1 else 36)
    o.box((0,2.911,z+.126),(w,.273,.27),tint)
    if k in [0,5]:
        for i in [-1,1]:
            u=i*2.061
            pane=.874 if k==5 else 1.614
            y=top-1.328
            panel(o,u,y,z+.127,pane,.988,lite,cold,old)
            if lod!=2:
                awning(o,u,y+.747,z+.212,pane+.36,.426,tile,lite)
                for j in range(5):
                    o.box((u+(j-2)*pane*.174,y,z+.346),(.051,1.142,.061),charcoal)
                for s in [-1,1]:o.box((u+s*pane*.561,y,z+.212),(.139,1.242,.32),facing)
        return
    if k==3:
        panel(o,0,top-1.287,z+.112,5.426,1.298,lite,glass,tint,False)
        if not lite:
            for s in [-1,1]:
                slats(o,s*3.486,top-1.282,z+.289,1.348,1.612,False,64,29)
        return
    n=3 if k!=2 else 4
    for i in range(n):
        u=8.204*((i+.5)/n-.5)
        panel(o,u,top-1.532,z+.114,8.204/n-.187,1.816,lite,hue[k],tint,k!=4)
    timberGrid(o,top-high*.5,z+.139,8.37,n,high,lite,tint)
    if lod==2:return
    depth=1.247 if not shop and k in [1,4] else .556
    o.box((0,3.139,z+depth*.5),(8.764,.191,depth),board)
    o.box((0,3.167,z+depth),(8.882,.257,.151),tint)
    fence(o,0,3.24,z+depth-.051,8.496,.792,tint,lite)
    for s in [-1,1]:
        for y in [3.341,3.994]:o.box((s*4.227,y,z+depth*.5),(.073,.053,depth),tint)
    if k==2:blind(o,-2.064,top-1.213,z+.477,3.83,1.533,lite)
    if k==1:blind(o,2.761,top-1.166,z+.42,2.433,1.277,lite)
    if not lite:
        for i in range(12):
            u=(i-5.5)*.728
            o.box((u,3.036,z+.5*depth),(.089,.137,depth+.217),old)
        for i in range(7):
            u=(i-3)*1.347
            o.rod((u,3.041,z+.089),(u,3.147,z+depth),.046,tint,6)

def storefront(o,store,lod):
    lite=lod!=0
    z=Z
    # Open bay with the shopfront recessed behind a pair of piers.
    ridge=rows[[0,1,3,4,2,3,5][store]]
    end=3.436
    o.box((0,.061,z-1.019),(8.963,.164,3.016),silt)
    o.box((0,.137,z-1.196),(6.942,.084,2.648),fir)
    o.box((0,2.736,z-.953),(8.974,.224,2.687),board)
    o.box((0,2.862,z+.229),(8.947,.176,.316),chestnut)
    o.box((0,2.553,z+.219),(8.898,.247,.18),old)
    o.box((0,2.394,z+.214),(8.997,.073,.181),ridge)
    for s in [-1,1]:
        u=s*(end+.534)
        slats(o,u,1.328,z+.097,1.044,2.59,lite,118+s+store*13,6)
        o.box((u,1.462,z-1),(1.037,2.727,2.199),timber)
        o.box((s*end,1.429,z+.219),(.181,2.816,.267),board)
        o.box((s*end,.227,z+.213),(.236,.392,.323),stained)
        if store==0 or store==6:
            panel(o,s*2.382,1.41,z-.362,1.956,2.181,lite,night,old)
        else:panel(o,s*2.411,1.746,z-.843,1.971,1.534,lite,night,old,store!=5)
        if store not in (0,2,6):
            o.box((s*2.382,.521,z-.414),(1.978,.832,1.017),old)
            o.box((s*2.382,.938,z-.37),(2.139,.114,1.247),sawn)
            if not lite:slats(o,s*2.382,.547,z+.108,1.959,.661,False,84+s,16)
    if store in (2,6):
        panel(o,0,1.37,z-.937,2.774,2.293,lite,night,board)
    else:
        panel(o,0,1.383,z-2.104,3.177,2.322,lite,hue[store%6],timber)
        for s in [-1,1]:
            o.box((s*1.397,1.42,z-.964),(.146,2.428,1.962),board)
    if lod==2:return
    for u in [-1.382,1.382]:
        o.box((u,1.381,z+.097),(.147,2.534,.273),ridge)
        o.box((u,.234,z+.092),(.243,.31,.322),granite)
    for u in [-3.835,3.835]:lightbox(o,u,1.991,z+.592,lite)
    for s in [-1,1]:
        o.box((s*4.338,1.42,z+.221),(.211,2.832,.323),board)
    awning(o,0,3.133,z+.155,9.24,1.268,blueTile if store in (1,3,5) else tile,lite,True)
    o.box((0,2.591,z+1.444),(9.259,.246,.118),old)
    if not lite:
        for j in [-1,0,1]:
            o.box((j*2.313,2.614,z-.477),(.912,.044,.201),lit if store==5 else warm)
        for j in range(18):
            o.box(((j-8.5)*.493,2.737,z+.652),(.081,.139,1.161),old,(.268,0,0))

def building(k,lod,shop=-1):
    o=Model()
    lite=lod!=0
    z=Z;x=X
    height=h[k]
    # Set the inner face back on shop lots, so the retail part is an
    # actual room with a floor, a ceiling and a separate rear wall.
    setback=2.429 if shop>=0 else .118
    o.box((0,1.498,-setback*.5),(2*x-.221,2.772,2*z-setback-.039),shadow)
    o.box((0,4.207+(height-5.687)*.5,-.171),(2*x-.168,height-2.918,2*z-.476),shadow)
    o.box((0,.019,-.171),(x*2+.066,.303,2*z-.213),granite)
    o.box((0,2.776,-.021),(x*2+.189,.221,2*z+.193),timber)
    for s in [-1,1]:
        a=len(o.v)
        o.box((0,height*.5,0),(2*z-.13,height-.141,.184),facade[k])
        if lod==0:
            slats(o,0,1.376,.092,2*z-.177,2.591,False,k*7+s,6 if k<3 else 47)
            timberGrid(o,height*.5,.128,9.919,5,height-.127,lite,old)
            o.box((0,2.819,.102),(2*z,.141,.277),old)
            for j in [-1,0,1]:
                u=j*2.867+.381
                panel(o,u,height-1.322,.198,1.892,1.236,True,hue[k],old,False)
        elif lod==1:
            panel(o,-.871,height-1.436,.161,3.77,1.117,True,glass,old,False)
        for t in [-1,1]:
            o.box((t*(z-.138),height*.5,.123),(.218,height,.211),old)
        move(o,a,x*s,0,0,s*pi*.5)
    start=len(o.v)
    o.box((0,height*.5,z-.13),(x*2,height,.222),facade[(k+2)%6])
    o.box((0,2.779,z-.036),(x*2,.189,.153),timber)
    if lod<2:
        for i in range(3):
            panel(o,(i-1)*2.413,height-1.426,z+.089,2.041,1.387,True,hue[(k+1)%6],old,False)
        if not lite:
            panel(o,1.694,1.242,z+.089,1.383,2.099,False,glass,iron,False)
            panel(o,-1.584,1.621,z+.035,3.114,1.238,True,glass,iron,False)
    move(o,start,a=pi)
    if shop>=0:storefront(o,shop,lod)
    else:residential(o,k,lod)
    loft(o,k,lod,shop>=0)
    # A mix of street-facing ridges and gables breaks up the skyline.
    front=k in [2,5]
    roof=roofs[k]
    if lod==2:
        start=len(o.v)
        if front:gable(o,10.142,11.522,height,rise[k],roof)
        else:
            gable(o,11.561,10.127,height,rise[k],roof)
            move(o,start,a=pi*.5)
    else:
        kawara(o,10.142,11.522,height,rise[k],roof,lite,int(front))
        for s in [-1,1]:
            o.box((s*(x-.111),height*.5,z+.1),(.211,height,.217),timber)
            o.box((s*(x-.111),.344,z+.138),(.281,.671,.287),stained)
            if not lite:
                rainpipe(o,s*(x-.117),z+.317,height-.138,.519,grey)
        if not lite:
            for i in range(19):
                u=(i-9)*.496
                o.box((u,height-.314,z+.203),(.133,.196,.891),board)
                o.box((u,height-.271,z+.682),(.183,.094,.193),old)
            o.box((0,height-.471,z+.143),(2*x,.115,.293),rows[k])
            for s in [-1,1]:
                u=s*(x-.411)
                o.box((u,height-.432,z+.354),(.224,.372,.882),board)
                o.box((u,height-.56,z+.477),(.261,.241,.654),timber)
            if k in (2,4,5):
                # A short copper flue and rain cap catch the sky reflection.
                u=-1.53 if k==5 else 1.622
                y=height+rise[k]-.822
                o.box((u,y-.276,-.336),(.781,.876,.817),silt)
                o.rod((u,y,-.336),(u,y+1.397,-.336),.219,grey,17)
                for j in range(5):
                    v=y+.374+.162*j
                    o.rod((u,v,-.336),(u,v+.031,-.336),.231,pewter,17)
                o.rod((u,y+1.328,-.336),(u,y+1.56,-.336),.329,grey,14,.081)
    return o

def models():
    for lod,end in enumerate(['','_lite','_far']):
        for i in range(6):yield 'hamaya'+str(i)+end,building(i,lod)
        for i,k in enumerate([0,1,4,2,3,1,5]):
            yield 'hamayaShop'+str(i)+end,building(k,lod,i)
