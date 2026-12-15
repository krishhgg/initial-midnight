"""Elevator lobby, emergency stairs and mechanical equipment at South Port."""
from parkhaus import *
from kawara import move

panelGrey=mat('c7c5b9',.546,.079,208)
tile=mat('b7b6ab',.593,.061,207)
brown=mat('554b46',.461,.279,166)
alloy=mat('919791',.247,.701,19)
teal=mat('11756e',.412,.314,166)
jade=mat('59faad',.358,.182,209,1.62)
indicator=mat('ff9944',.347,.091,209,3.422)
screen=mat('12322e',.237,.317)
window=mat('324e51',.163,.371,16,.049)
sheets=mat('e3efdf',.382,.098,209,.411)
copper=mat('71442b',.323,.387,166)
clampGrey=mat('687377',.531,.389,166)

def tile_box(id):
    if id<16:return (id%8*128,id//8*128,128,128)
    if id<24:return (id%4*256,256 if id<20 else 352,256,96)
    if id<26:return (id%2*512,448,512,144)
    if id<30:return ((id-26)*256,592,256,192)
    if id<38:return ((id-30)*128,784,128,128)
    return ((id-38)*64,912,64,112)

def label(o,id,x,y,z,w,h,glow=0):
    u,v,a,b=tile_box(id)
    points=[(x-w*.5,y+h*.5,z),(x+w*.5,y+h*.5,z),(x+w*.5,y-h*.5,z),(x-w*.5,y-h*.5,z)]
    uv=[((u+d)/1024,(v+f)/1024) for d,f in [(2,2),(a-2,2),(a-2,b-2),(2,b-2)]]
    o.panel(points,mat('ffffff',.362,.058,212 if glow else 211,glow),(0,0,1),uv)

def casing(o,id,x,y,z,w,h,glow=.531,lite=False):
    o.box((x,y,z),(w+.046,h+.046,.074),carbon,bevel=0 if lite else .01)
    label(o,id,x,y,z+.04,w,h,glow)

def pay(lite=False):
    o=Model()
    o.box((0,.093,-.013),(.83,.181,.753),bearing)
    o.box((0,.943,-.059),(.753,1.604,.664),safety,bevel=0 if lite else .039)
    o.box((0,.483,.276),(.671,.528,.036),teal)
    o.box((0,1.261,.288),(.716,.868,.06),shell,bevel=0 if lite else .033)
    label(o,30,0,1.274,.325,.683,.81,.247)
    o.box((0,1.768,.073),(.829,.108,.981),carbon)
    o.box((0,1.707,.475),(.621,.033,.091),white)
    if not lite:
        for s in (-1,1):
            o.box((s*.397,1.26,.328),(.087,.969,.296),safety)
            o.box((s*.204,.836,.344),(.166,.082,.021),web)
            for j in range(5):o.box((s*.368,.36+.069*j,-.06),(.024,.037,.443),lintel)
        o.box((0,1.091,.342),(.449,.106,.087),bearing)
        o.box((0,1.092,.387),(.417,.046,.044),rubber)
        o.box((0,1.106,.409),(.379,.012,.021),jade)
        for j in range(4):
            x=-.238+j*.161
            o.rod((x,.978,.316),(x,.978,.359),.038,red if j==0 else carbon,9)
        o.rod((.264,.62,.293),(.264,.62,.336),.032,inox,10)
    return o

def elevator(lite=False):
    # Face +Z. Footprint is 8.04 m by 6.22 m. Two sets of stainless
    # doors share the call panel, and the step-free lane passes to the left.
    o=Model()
    o.box((0,2.276,0),(8.04,4.552,6.22),tile)
    for dz in (-3.14,3.14):
        o.box((0,.126,dz),(8.172,.239,.163),grit)
        o.box((0,3.568,dz),(8.161,.601,.148),teal)
        o.box((0,4.026,dz),(8.153,.294,.187),galv)
    for x in (-3.918,-2.442,2.446,3.918):
        o.box((x,2.246,3.194),(.148,4.492,.159),aluminum)
    o.box((0,3.268,3.381),(7.971,.125,.647),web)
    for x in (-1.172,1.172):
        o.box((x,1.291,3.199),(2.041,2.625,.191),bearing)
        o.box((x,1.216,3.307),(1.921,2.433,.037),joint)
        for s in (-1,1):
            o.box((x+s*.455,1.178,3.341),(.897,2.356,.047),alloy)
            o.box((x+s*.971,1.232,3.349),(.11,2.479,.086),inox)
            if not lite:
                o.box((x+s*.464,1.484,3.363),(.296,.627,.025),bearing)
                o.box((x+s*.464,1.484,3.379),(.264,.591,.012),window)
                o.box((x+s*.471,.141,3.379),(.894,.14,.017),web)
                for h in (.311,1.952,2.261):
                    o.box((x+s*.452,h,3.385),(.851,.009,.012),zinc)
        o.box((x,.023,3.393),(2.053,.036,.239),metalStep)
        o.box((x,2.531,3.351),(2.05,.129,.073),inox)
        o.box((x,2.864,3.141),(.577,.278,.062),carbon)
        o.box((x,3.192,3.486),(1.317,.026,.146),white)
    o.box((0,1.151,3.264),(.157,.519,.258),galv)
    for h in (1.014,1.261):
        o.rod((0,h,3.389),(0,h,3.417),.048,carrier,12)
        o.rod((0,h,3.416),(0,h,3.431),.029,jade,12)
    casing(o,25,0,3.612,3.289,2.051,.509,.311,lite)
    casing(o,13,-3.216,2.012,3.17,1.,1.,.278,lite)
    casing(o,22,3.18,2.519,3.197,1.238,.511,.197,lite)
    if not lite:
        for side in (-1,1):
            start=len(o.v)
            for h in (.25,3.466,4.107):
                o.box((0,h,.117),(6.168,.166,.261),galv)
            for i in range(-3,4):
                o.box((i*.859,2.024,.034),(.02,3.624,.086),web)
            casing(o,18,0,2.057,.092,2.507,.964,.516,lite)
            move(o,start,side*3.977,0,0,side*pi*.5)
    return o

metalStep=mat('7f8b8c',.54,.488,166)
carrier=mat('212928',.295,.312,19)

def escape(lite=False):
    # Fourteen risers to each landing. Keep the two inner handrails apart.
    o=Model()
    for s in (-1,1):
        for t in (-1,1):
            o.box((s*3.258,2.356,t*1.593),(.16,4.717,.156),galv)
            o.box((s*3.258,.195,t*1.593),(.217,.394,.229),web)
        y=2.4 if s>0 else 0
        o.box((s*2.637,y-.085,0),(1.451,.17,3.252),metalStep)
        for h in (.531,1.047):o.rod((s*3.263,y+h,-1.554),(s*3.263,y+h,1.554),.036,zinc,7)
        if not lite:
            for z in (-1.554,1.554,0):
                o.rod((s*3.263,y,z),(s*3.263,y+1.041,z),.033,zinc,6)
                o.box((s*2.673,y-.213,z),(1.416,.156,.12),web)
            for z in (-1.555,1.555):
                for h in (.553,1.055):o.rod((s*1.925,y+h,z),(s*3.315,y+h,z),.036,galv,7)
    for half in range(2):
        up=2.4*half
        dz=(1-2*half)*.811
        sign=1-2*half
        pt=lambda t:(-1.912+3.824*t)*sign
        at=lambda t:up+t*2.4
        for i in range(14):
            h=at((i+1)/14)
            x=pt((i+.5)/14)
            o.box((x,h-.044,dz),(.316,.086,1.51),web)
            if not lite:
                o.box((x-.134*sign,h,dz),(.057,.018,1.511),safety if i in [0,13] else steel)
                o.box((x+.132*sign,h-.111,dz),(.036,.163,1.491),lintel)
        for t in (-1,1):
            z=dz+t*.731
            o.box((0,up+1.198,z),(4.542,.245,.089),zinc,(0,0,.561*sign))
            for h in (.532,1.106) if not lite else (1.106,):
                o.rod((pt(0),up+h,z),(pt(1),up+h+2.4,z),.041 if h>1 else .023,ivory if h>1 else galv,8)
            for j in range(5 if not lite else 3):
                f=j/(4 if not lite else 2)
                o.rod((pt(f),at(f),z),(pt(f),at(f)+1.12,z),.034,web,7)
    for dz in (-1.623,1.623):
        o.box((0,4.393,dz),(6.626,.228,.151),steel)
    o.box((0,4.23,1.179),(1.534,.109,.243),shell)
    o.box((0,4.168,1.182),(1.419,.063,.176),white)
    casing(o,32,2.647,2.252,1.646,.574,.355,.891,lite)
    casing(o,12,-2.686,1.892,1.649,.879,.872,.423,lite)
    return o

def heatPump(lite=False):
    o=Model()
    for s in (-1,1):
        o.box((s*.782,.143,0),(.361,.293,2.574),cement)
        for t in (-1,1):
            o.box((s*.817,.332,t*.805),(.291,.111,.4),bearing)
            o.box((s*.817,.423,t*.805),(.338,.067,.363),galv)
    o.box((0,1.433,0),(2.44,2.031,2.242),panelGrey)
    for s in (-1,1):
        o.box((0,1.464,s*1.132),(2.213,1.339,.064),carrier)
        o.box((s*1.237,1.464,0),(.043,1.327,1.966),carrier)
        for t in (-1,1):
            o.box((s*1.212,1.419,t*1.131),(.119,2.065,.092),shell)
        if not lite:
            for i in range(16):
                y=.862+i*.081
                o.box((0,y,s*1.189),(2.199,.032,.073),galv,(-s*.456,0,0))
                o.box((s*1.276,y,0),(.078,.036,1.944),web,(0,0,s*.392))
            for t in (-1,1):
                for y in (.562,2.239):
                    o.rod((1.16*t,y,s*1.13),(1.16*t,y,s*1.192),.031,screw,6)
    o.box((0,2.462,0),(2.56,.112,2.368),steel)
    o.rod((0,2.52,0),(0,2.608,0),1.033,rubber,32)
    if lite:
        o.rod((0,2.6,0),(0,2.637,0),.981,lintel,24)
        return o
    o.profile((0,2.576,0),(0,1,0),[(0,1.04),(.19,1.032),(.207,1.02),(.218,1.006),(.215,.98),(.123,.969),(.018,.991)],alloy,40)
    for i in range(0,9):
        a=i*pi/9
        o.rod((cos(a),2.784,sin(a)),(-cos(a),2.784,-sin(a)),.011,bearing,5)
    for i in range(10):
        r=.14+.089*i
        o.profile((0,2.791,0),(0,1,0),[(-.008,r),(.003,r+.01),(.008,r),(.003,r-.01),(-.008,r)],screw,32)
    for j in range(2):
        x=-.424+.228*j
        o.pipe([(x,.648,1.105),(x,.648,1.352),(x,.555,1.512),(x,.161,1.512),(x,.086,1.598),(x,.086,1.854)],.061,copper if j else zinc,9)
    label(o,34,.659,.606,1.127,.305,.221)
    return o

TAU7=pi*2/7

def models():
    yield 'parkDisplay',floorDisplay()
    yield 'parkRotor',impeller()
    yield 'parkHour',clockHand(False)
    yield 'parkMinute',clockHand(True)
    for name,tool in [('parkLift',elevator),('parkCash',pay),('parkSteps',escape),('parkFans',heatPump)]:
        for light in [False,True]:yield name+('Lite' if light else ''),tool(light)

def floorDisplay():
    o=Model()
    # Seven independent bars plus the direction arrows. The UV tag
    # selects a segment on the same clock at every landing.
    for i,(x,y) in enumerate([(0,.084),(.048,.042),(.048,-.042),(0,-.084),
                               (-.048,-.042),(-.048,.042),(0,0)]):
        k=len(o.f)
        size=(.088,.017,.012) if x==0 else (.016,.066,.012)
        o.box((x,y,0),size,indicator)
        for j in range(k,len(o.f)):o.uv[j]=[(i,0)]*len(o.f[j])
    for j in (-1,1):
        x=.172*j
        k=len(o.f)
        o.panel([(x-.043,-.022*j,.014),(x+.043,-.022*j,.014),(x,.059*j,.014)],jade if j>0 else indicator,(0,0,1))
        o.uv[k]=[(7 if j>0 else 8,0)]*3
    return o

def impeller():
    o=Model()
    for j in range(7):
        idx=len(o.v)
        root=[(.102,2.654,-.116),(.735,2.636,-.175),(.912,2.664,.036),(.853,2.712,.421),
              (.347,2.694,.118),(.102,2.661,.122)]
        o.panel([root[0],root[1],root[2],root[5]],web,(0,1,0))
        o.panel([root[5],root[2],root[3],root[4]],galv,(0,1,0))
        move(o,idx,0,0,0,TAU7*j)
    o.rod((0,2.599,0),(0,2.754,0),.199,zinc,24)
    o.rod((0,2.74,0),(0,2.765,0),.061,screw,8)
    return o

def clockHand(long):
    o=Model()
    m=mat('171d1e',.321,.277,201 if long else 200)
    o.rod((0,-.039,0),(0,.188 if long else .146,0),.009 if long else .012,m,6)
    o.rod((0,0,0),(0,0,.018),.019,m,8)
    return o
