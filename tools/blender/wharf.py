"""Mio's bonded freight depot. +Z faces the loading lanes or the water."""
from mesh import *
from random import Random
from traffic import decal
from harbor import container,hoist,frame,hull,paint,plate,amberLED,led,lead,soot,canopy,rust,tire,carmine,dim,skylight

roofing=mat('b9bfc2',.596,.448,67)
cast=mat('828689',.827,.026,108)
aggregate=mat('b9b5a7',.725,.013,108)
oxide=mat('6f4d3e',.714,.339,67)
siding=mat('d5d2c6',.683,.194,67)
chalk=mat('f3efdc',.695,.143,67)
marine=mat('225689',.531,.246,67)
deep=mat('0a3547',.497,.288,67)
cyan=mat('449c9e',.465,.331,67)
safety=mat('eaa533',.401,.308,67)
rubber=mat('2b2b28',.854,.107)
tint=mat('253745',.191,.473)
chrome=mat('c9ced2',.271,.863)
slate=mat('475c62',.421,.473,67)
lamp=mat('fbefc9',.19,.068,21,2.93)
greenLed=mat('37facf',.21,.078,21,1.67)
fog=mat('ced1ae',.29,.19,21,.211)
bands=[marine,cyan,carmine,safety]
sides=(-1,1)
def box(o,x,y,z,w,h,d,matr):
    o.box((x,y,z),(w,h,d),matr)
def label(o,x,y,z,w,h,tile,power=.16,facing=1):
    decal(o,[(x+u*w*.5*facing,y+v*h*.5,z) for u,v in ((-1,1),(1,1),(1,-1),(-1,-1))],tile,(0,0,facing),power)
def brick(o,a,b,width,depth,m):
    # The long rectangular edges of a diagonal must catch the sun, too.
    mid=blend(a,b,.5)
    v=Vector(b)-Vector(a)
    if v.length<.0001:return
    r=Vector((0,1,0)).rotation_difference(v.normalized()).to_euler()
    o.box(mid,(width,v.length,depth),m,r)
def van(t,lod):
    # Tractor and four-axle trailer. Nose points towards the street (+Z).
    o=Model()
    far=lod==2;near=lod==0
    enamel=[chalk,marine,carmine,safety][t%4]
    box(o,0,.89,0,2.239,.363,12.96,frame)
    box(o,0,1.279,-1.267,2.483,.332,10.829,slate)
    for s in sides:
        for z in [-5.663,-4.324,2.406,5.493]:
            n=15 if near else 9 if not far else 6
            o.rod((s*.901,.456,z),(s*1.233,.456,z),.456,tire,n)
            o.rod((s*1.226,.456,z),(s*1.241,.456,z),.289,lead,n)
            if near:
                o.rod((s*1.239,.456,z),(s*1.277,.456,z),.175,plate,n)
                for j in range(8):
                    a=j*tau/8
                    o.rod((s*1.241,.456+.213*cos(a),z+.213*sin(a)),(s*1.244,.456+.213*cos(a),z+.213*sin(a)),.043,soot,6)
        if not far:
            box(o,s*1.181,.534,-1.248,.122,.481,4.228,plate)
            for y in (.317,.539,.746):box(o,s*1.251,y,-1.25,.039,.069,4.36,lead)
            box(o,s*1.18,.799,5.429,.371,.311,1.372,frame)
            if near:
                for j in range(11):
                    box(o,s*1.257,1.141,-6.19+j*.942,.032,.069,.119,amberLED)
                    box(o,s*1.249,1.359,-6.186+j*.941,.033,.104,.442,chalk if j%2 else carmine)
    # A cab with a raked screen and a raised sleeping compartment.
    box(o,0,1.498,5.416,2.452,1.361,2.495,enamel)
    box(o,0,1.263,6.683,2.421,.683,.173,frame)
    box(o,0,.679,6.693,2.434,.467,.317,lead)
    box(o,0,2.528,5.353,2.322,.925,2.298,tint)
    box(o,0,2.894,4.543,2.405,1.197,.693,enamel)
    box(o,0,3.011,5.373,2.447,.189,2.369,enamel)
    o.box((0,3.353,5.085),(2.3,.336,1.553),enamel,(.219,0,0),.138 if near else 0)
    o.box((0,2.484,6.496),(2.26,.957,.029),tint,(.177,0,0))
    for s in sides:
        o.box((s*1.152,2.524,6.497),(.108,.969,.152),enamel,(.172,0,0))
        box(o,s*.991,.727,6.853,.369,.158,.041,dim)
        if far:continue
        box(o,s*1.183,2.548,5.329,.101,.913,.078,slate)
        o.pipe([(s*1.051,2.949,6.532),(s*1.471,2.931,6.859),(s*1.471,1.947,6.931),(s*1.106,1.884,6.741)],.022,lead,6)
        box(o,s*1.458,2.475,6.926,.246,.558,.174,slate)
        box(o,s*1.458,2.483,6.83,.21,.512,.018,chrome)
        box(o,s*1.225,1.833,4.976,.044,.071,.279,chrome)
        for j in range(2):box(o,s*1.197,.387+.215*j,6.292,.161,.063,.489,lead)
        if near:
            box(o,s*1.229,1.693,5.521,.013,.043,2.168,lead)
            box(o,s*1.214,1.372,6.637,.161,.157,.199,amberLED)
            for j in range(3):
                box(o,s*(.211+.322*j),3.041,6.553,.119,.074,.041,lamp)
    if not far:
        for j in range(7):
            box(o,0,1.031+.092*j,6.775,2.027,.029,.037,lead)
        box(o,0,2.937,6.613,2.287,.081,.244,slate)
        label(o,0,.684,6.863,.437,.203,2,.092)
    if near:
        box(o,0,1.331,6.805,.206,.179,.056,chrome)
        for s in sides:
            box(o,s*.941,1.873,6.669,.378,.064,.072,chrome)
            o.pipe([(s*.526,2.061,6.613),(s*.171,2.168,6.593),(s*.066,2.221,6.591)],.013,soot,5)
    if t%2==0:
        # Reflective top rail, double rear doors and side roll-up shutters.
        box(o,0,2.701,-1.302,2.467,2.798,10.355,roofing)
        for s in sides:
            box(o,s*1.235,2.84,-1.302,.045,.479,10.367,enamel if t else cyan)
            box(o,s*1.236,1.561,-1.302,.048,.091,10.377,slate)
            box(o,s*1.235,4.136,-1.302,.044,.096,10.377,slate)
            if far:continue
            for z in [-6.43,-2.042,1.803,3.85]:
                box(o,s*1.253,2.853,z,.084,2.504,.088,chrome)
            box(o,s*.594,2.789,-6.506,1.153,2.547,.059,chalk)
            box(o,s*1.097,1.349,-6.631,.283,.143,.079,carmine)
            if near:
                for j in range(21):
                    y=1.68+j*.113
                    box(o,s*1.233,y,-1.302,.018,.029,10.327,lead)
                for x in [.183,.908]:
                    o.rod((s*x,1.621,-6.551),(s*x,4.006,-6.551),.027,slate,6)
                    box(o,s*x,2.117,-6.598,.111,.135,.068,lead)
                label(o,s*.559,2.863,-6.549,.724,.396,11,.014,-1)
    else:
        box(o,0,2.624,-1.362,2.439,2.454,10.482,carmine if t==1 else deep)
        for s in sides:
            box(o,s*1.194,2.649,-1.386,.082,2.573,10.575,marine if t==3 else oxide)
            if far:continue
            for j in range(34 if near else 13):
                z=-6.44+(10.147*j/(33 if near else 12))
                box(o,s*1.237,2.607,z,.077,2.287,.081,marine if t==3 else oxide)
            decal(o,[(s*1.281,2.783+.424*v,-1.37-s*u*1.859) for u,v in [(-1,1),(1,1),(1,-1),(-1,-1)]],15+t,(s,0,0),.032)
    return o

def depot(i,lod):
    """Five units on the transverse grid. Live loading edge is at Z=17."""
    o=Model()
    near=lod==0;far=lod==2
    length=64.0;depth=31.2
    roof=[19.7,12.76,24.1,14.36][i]
    band=bands[i]
    wall=[chalk,roofing,siding,paint][i]
    glass=mat('4f7486',.181,.593,16,.132)
    box(o,0,.49,0,length+.4,1.183,depth+.66,cast)
    box(o,0,roof*.5+.176,0,length,roof-.273,depth,wall)
    box(o,0,roof+.057,0,length+.49,.268,depth+.52,lead if i%2 else roofing)
    for s in sides:
        for y,hue,thick in [(1.12,slate,.27),(6.369,band,.841),(roof-2.26,band,.628),(roof-.13,slate,.157)]:
            box(o,0,y,s*15.684,length+.26,thick,.196,hue)
            box(o,s*32.072,y,0,.194,thick,depth+.26,hue)
        if not far:
            box(o,0,roof+.385,s*15.561,length+.406,.827,.263,siding)
            box(o,s*31.963,roof+.372,0,.271,.841,depth+.087,siding)
            box(o,0,roof+.803,s*15.561,length+.406,.053,.293,lead)
        for z in [-12.8,-6.4,0,6.4,12.8]:
            for y in [roof-4.5]+([9.2] if roof>15 else []):
                box(o,s*32.104,y,z,.263,1.688,4.444,slate)
                box(o,s*32.25,y,z,.045,1.349,4.217,glass)
                if near:
                    for u in [-1.036,.0,1.036]:
                        box(o,s*32.29,y,z+u,.088,1.364,.071,roofing)
        if far:continue
        for j in range(13):
            x=(j-6)*5.11
            box(o,x,roof*.5,s*15.756,.287,roof,.308,wall)
            if j%4==0:
                o.rod((x+.209,.265,s*15.907),(x+.209,roof-.12,s*15.907),.081,plate,6)
            if near:
                for k in range(5):
                    u=x+(k-2)*.925
                    box(o,u,roof*.5+3.4,s*15.616,.029,roof-7.3,.044,roofing)
                for y in [1.835,3.473,5.63,8.36,roof-.95]:
                    box(o,x,y,s*15.921,.324,.092,.041,lead)
    # The office bar looks down onto the forklifts from a floor above
    # the canopy. The backs of both warehouse blocks have a continuous
    # clerestory. Windows follow the same grid as the dock doors.
    for u in [-1,1]:
        for y in [roof-4.608]+([9.586] if roof>16 else []):
            for j in range(12 if not far else 1):
                x=(j-5.5)*5.11 if not far else 0
                w=4.683 if not far else 58
                box(o,x,y,u*15.738,w,1.842,.294,slate)
                box(o,x,y,u*15.913,w-.157,1.511,.126,glass)
                if near:
                    for k in [-1,0,1]:box(o,x+1.133*k,y,u*16.017,.065,1.594,.091,lead)
                    box(o,x,y+.256,u*16.053,w-.121,.069,.083,lead)
    for j in range(10):
        x=(j-5)*5.11+2.555
        openBay=(j+i)%4==0
        box(o,x,3.483,15.671,4.213,4.66,.318,frame)
        box(o,x,3.44,15.852,3.987,4.371,.069,soot if openBay else lead)
        box(o,x,1.08,16.478,4.81,.316,1.016,cast)
        box(o,x,3.63,15.918,3.757,.466,.073,slate)
        box(o,x,5.874,16.266,1.311,.072,.151,lamp)
        if far:continue
        label(o,x,5.438,15.94,.716,.344,25+(j%6),.131)
        for s in sides:
            box(o,x+s*2.024,3.413,15.938,.164,4.343,.208,rubber)
            box(o,x+s*2.062,1.24,17,.52,.543,.18,rubber)
            box(o,x+s*2.045,1.587,16.94,.426,.187,.217,safety)
        if near:
            if not openBay:
                for k in range(17):
                    box(o,x,1.481+k*.226,15.916,3.809,.018,.017,plate)
            else:
                for k in range(6):
                    box(o,x+.486*(k-2.5),2.312,15.997,.452,2.147,.19,oxide if k%3==0 else mat('af9263',.927,.01))
                box(o,x,3.322,16.161,3.518,.176,.137,safety)
        if j in [0,3,6,9]:
            box(o,x-2.243,3.098,16.238,.315,.712,.407,plate)
            o.rod((x-2.243,3.241,16.412),(x-2.243,3.241,16.51),.089,greenLed if openBay else amberLED,8)
    box(o,0,6.066,18.491,61.72,.413,5.766,lead)
    box(o,0,6.063,21.38,61.882,.451,.149,band)
    box(o,0,5.952,21.465,61.891,.062,.027,chalk)
    if not far:
        for j in range(13):
            x=(j-6)*5.11
            brick(o,(x,5.8,21.018),(x,4.523,15.764),.149,.127,slate)
            if j%4==0:box(o,x,.097,20.597,1.651,.186,1.982,aggregate)
            if j%3==0:
                box(o,x,3.126,20.561,.201,5.996,.209,plate)
                for k in range(4):box(o,x,.382+k*.332,20.561,.215,.176,.227,safety)
            if j<12:box(o,x+2.556,5.825,20.973,2.836,.089,.237,led)
    # Recessed office entrance on the right with a stair to the loading floor.
    box(o,26.15,3.47,15.962,8.731,4.772,.512,band)
    box(o,26.15,2.657,16.256,6.973,2.881,.286,glass)
    for s in sides:box(o,26.15+s*1.55,2.597,16.552,.101,2.794,.118,chrome)
    box(o,26.15,.571,17.273,8.651,1.171,1.983,cast)
    for j in range(7):box(o,26.15,.081*j,20.366-.288*j,3.21,.163*j+.17,.309,aggregate)
    for s in sides:
        box(o,18.816,roof-1.259,s*15.935,21.746,2.319,.399,band)
        label(o,18.816,roof-1.226,s*16.156,20.631,2.153,14+i,.227,s)
        if not far:
            label(o,26.15,roof*.256,s*16.292,7.527,1.393,14+i,.183,s)
    # Roof vents, northlights and corner stair towers.
    for x in [-27.41,-12.41,1.74,16.37,26.09]:
        box(o,x,roof+.359,-3.13,4.853,.714,17.615,slate)
        o.box((x,roof+.979,-3.134),(4.946,.143,17.621),skylight,(0,0,.121))
        if near:
            for j in range(8):
                o.box((x,roof+1.051,-11.545+j*2.38),(5.062,.083,.066),lead,(0,0,.121))
    for x in [-27.397,24.21]:
        box(o,x,roof+1.331,11.224,7.783,2.703,6.843,wall)
        box(o,x,roof+2.766,11.224,8.113,.227,6.985,band)
        if far:continue
        box(o,x,roof+1.414,14.692,4.083,1.812,.13,plate)
        for j in range(6):box(o,x,roof+.746+j*.264,14.787,4.243,.079,.127,lead)
        box(o,x+3.706,roof+3.014,13.48,.137,.263,.119,amberLED)
        if near:
            for l in [-1,1]:
                o.rod((x+3.919*l,roof+1.148,11.22),(x+3.966*l,roof+1.148,11.22),.964,plate,16)
                o.rod((x+3.956*l,roof+1.148,11.22),(x+3.99*l,roof+1.148,11.22),.825,frame,16)
    return o

def carrier(lod):
    """A roll-on, roll-off car carrier with a waterline datum."""
    o=Model()
    near=lod==0;far=lod==2
    # Longitudinal frame, half beam at water, half beam at gunwale.
    frames=[(-89,7.9,11.042),(-87,10.634,13.732),(-82,12.279,14.879),
            (-71,14.727,15.446),(-58,15.256,15.534),(40,15.276,15.496),
            (57,14.044,15.075),(66,12.454,14.937),(73,10.348,14.206),
            (79,7.351,12.197),(84,4.001,9.613),(88,1.479,6.162),(91,.307,1.829),(91.7,.02,.03)]
    levels=[(-4,.0),(0,.072),(.851,.104),(1.068,.139),(7.37,.94),(8.69,1)]
    brickRed=mat('9f3226',.571,.323,67)
    for s in sides:
        def endpoint(x,b,d,y,t):
            u=remap(x,51,92)
            p=(1-t)*b+t*d
            return (x-u*u*(1-t)*5.17,y+max(0,y-4)*.291*u**3,p*s)
        rows=[[endpoint(x,b,d,y,t) for y,t in levels] for x,b,d in frames]
        o.patch(rows,lambda a,b:brickRed if b<2 else chalk if b==2 else marine,(0,0,s))
        o.patch([[row[-1],(row[-1][0],row[-1][1],0)] for row in rows],lead,(0,1,0))
        for j in [0,-1]:
            o.patch([[p,(p[0],p[1],0)] for p in rows[j]],marine,(-1 if j==0 else 1,0,0))
        if not far:
            o.pipe([p[-1] for p in rows],.166,chalk,6)
            for j in range(-6,7):
                x=j*9.691
                box(o,x,6.34,15.474*s,3.59,.939,.168,deep)
                box(o,x,5.99,15.579*s,3.763,.139,.182,lead)
                for k in [-1,0,1]:
                    box(o,x+.857*k,6.29,15.59*s,.121,.844,.192,siding)
            for j in range(-4,5):
                box(o,13.978*j,7.448,15.677*s,.317,.192,.296,lamp)
            for j in range(6):
                o.rod((76.4+j*1.83,9.33,6.522*s),(76.4+j*1.83,10.41,6.522*s),.101,lead,6)
            box(o,80.752,10.259,6.522*s,9.227,.146,.19,chalk)
        # Tall enclosed car decks. Flaring ends form the stern loading
        # door and the partly enclosed forecastle below the bridge.
        levels2=[(-85,12.277),(-81,14.172),(-75,15.072),(59,15.072),(65.04,14.671),(69.82,12.492),(72.327,10.066)]
        columns=[(8.601,0.),(9.58,.0),(10,.0),(12.11,.0),(13.679,0),(14.16,0),(24.292,-.167),(24.806,-.215)]
        deck=[[(x,y,s*(z+dw)) for y,dw in columns] for x,z in levels2]
        o.patch(deck,lambda j,k:([marine,cyan,marine,cyan,siding,chalk,slate][k]),(0,.035,s))
        o.patch([[r[-1],(r[-1][0],r[-1][1],0)] for r in deck],roofing,(0,1,0))
        for j in [0,-1]:o.patch([[p,(p[0],p[1],0)] for p in deck[j]],siding,(-1 if j==0 else 1,0,0))
        label(o,-6,18.968,s*15.131,44.149,7.113,18,.053,s)
        if not far:
            box(o,-1.39,23.551,s*15.144,127.453,.486,.101,marine)
            for j in range(17):
                x=-72+7.958*j
                box(o,x,22.596,s*15.061,3.163,.661,.154,deep)
                box(o,x+.757,22.626,s*15.138,.131,.65,.064,dim)
                box(o,x,24.59,s*15.167,.272,.395,.215,lamp)
                if near:
                    for k in [-3,0,3]:
                        box(o,x+k*.296,22.589,s*15.164,.064,.64,.087,chalk)
                    for y in [14.63,21.866]:
                        box(o,x,y,s*15.24,7.998,.075,.112,siding)
            # Abandonment station, two rigid lifeboats, davits and rail.
            for anchor in [-56.822,-33.561]:
                o.oval((anchor,24.19,15.226*s),(5.472,1.298,1.818),mat('e95e1e',.568,.049,67),16,7)
                box(o,anchor,24.817,15.164*s,4.291,.693,2.977,carmine)
                for e in sides:
                    x=anchor+3.17*e
                    o.pipe([(x,24.31,13.116*s),(x,27.18,13.877*s),(x,27.54,15.833*s)],.157,chalk,7)
                    o.rod((x,27.52,15.5*s),(x,24.749,15.403*s),.051,lead,5)
        if near:
            for j in range(34):
                x=-72.77+3.96*j
                box(o,x,25.34,14.625*s,.064,1.136,.071,lead)
            for y in [25.301,25.902]:box(o,-7.56,y,14.625*s,130.671,.066,.076,chalk)
    # Bridge and wing decks, side navigation lights, signal and radar masts.
    box(o,48.224,27.073,0,26.413,4.734,24.808,chalk)
    box(o,48.224,29.528,0,28.094,.573,30.622,lead)
    box(o,50.17,31.099,0,21.379,3.224,27.847,siding)
    box(o,50.409,32.779,0,22.817,.518,30.247,chalk)
    box(o,61.019,31.446,0,.541,1.723,27.991,tint)
    for s in sides:
        for y,x,w,z in [(27.632,48.1,21.47,12.441),(31.573,50.481,20.458,14.07)]:
            box(o,x,y,s*z,w,1.091,.432,tint)
            if far:continue
            for j in range(11):
                box(o,x+(j-5)*w/11,y,z*s+s*.231,.193,1.163,.108,lead)
                if j in [1,5,8]:box(o,x+(j-4.5)*w/11,y,z*s+s*.222,1.243,.798,.021,fog)
        box(o,60.742,30.681,15.157*s,.261,.26,.336,greenLed if s>0 else amberLED)
    box(o,49.489,37.385,0,.671,8.896,1.14,lead)
    for j,y in enumerate([35.662,38.41,40.316]):
        box(o,49.246,y,0,1.293,.234,14.084-j*4.74,chalk)
    for j in range(10 if not far else 4):
        x=-65+j*(9.426 if not far else 27.42)
        for s in sides:
            z=8.652*s
            box(o,x,25.711,z,5.771,1.92,4.119,chalk)
            box(o,x,26.668,z,5.774,.213,4.176,lead)
            box(o,x,25.934,z+s*2.166,4.813,1.169,.242,frame)
            if near:
                for n in range(6):box(o,x,25.458+n*.186,z+s*2.332,4.845,.061,.117,lead)
    for x in [38.62,53.33]:
        o.rod((x,32.802,7.17),(x,34.969,7.17),1.097,plate,12)
        o.oval((x,36,7.17),(1.717,1.922,1.81),chalk,12,6)
    box(o,-59.37,29.727,1.51,9.424,10.66,7.139,marine)
    box(o,-59.37,33.021,1.51,9.504,.874,7.249,cyan)
    box(o,-59.37,34.987,1.51,9.614,2.804,7.281,soot)
    for x in [-62.19,-59.117,-56.431]:o.rod((x,35.963,1.51),(x,37.581,1.51),.918,plate,12)
    for j in range(15):
        if far:break
        box(o,61.345,31.431,(j-7)*1.819,.113,1.781,.146,chalk)
    # Side ramp lowered onto the hardstanding. It clears the water by
    # 7.6 metres at the hinge and at the outer end.
    box(o,-52.222,10.768,-15.082,15.332,6.987,.393,slate)
    box(o,-52.222,10.62,-15.357,13.526,6.12,.283,soot)
    box(o,-52.222,7.353,-24.081,12.78,.476,18.269,lead)
    for s in sides:
        box(o,-52.222+s*6.129,7.849,-24,.419,.661,18.089,safety)
        box(o,-52.222+s*3.6,7.601,-24,.142,.022,18.089,chalk)
        brick(o,(-52.222+s*6.21,14.157,-15.92),(-52.222+s*6.21,7.805,-31.523),.092,.112,slate)
    return o

def gantry(lod):
    # Twin plate girders with the rails 18.4 m apart. The tip faces +Z.
    o=Model()
    near=lod==0;far=lod==2
    orange=mat('d94725',.463,.317,67)
    for k in sides:
        z=k*9.2
        box(o,0,.337,z,33.533,.213,.197,plate)
        box(o,0,2.614,z,22.94,1.712,2.237,orange)
        box(o,0,15.673,z,15.347,1.433,1.747,orange)
        box(o,0,49.43,z,13.779,2.366,1.816,chalk)
        for s in sides:
            x=s*9.26
            foot=(x,2.583,z)
            ankle=(s*6.72,15.937,z)
            top=(s*4.91,49.955,z)
            brick(o,foot,ankle,1.936,2.3,orange)
            brick(o,ankle,top,1.85,2.273,chalk)
            for q in [0,.4,.8]:
                brick(o,blend(ankle,top,q),blend(ankle,top,q+.2),1.886,2.301,orange)
            box(o,x,1.488,z,6.23,1.706,1.865,frame)
            if not far:
                for j in range(5):
                    a=x+(j-2)*1.178
                    o.rod((a,.935,z-.966),(a,.935,z+.966),.599,plate,9)
                o.rod((x,4.332,z),(x,-.642,z),.184,lead,8)
                brick(o,(6.569*s,16.543,z),(4.935*-s,48.997,z),.46,.514,carmine)
        box(o,0,51.117,z,8.836,.211,3.663,lead)
        box(o,0,51.777,z,.417,1.334,.396,slate)
        box(o,0,52.46,z,.427,.613,.425,amberLED)
    for s in sides:
        x=3.413*s
        for y in [32.284,36.332]:
            box(o,x,y,6.673,.896,.891,91.532,orange)
            for j in [-3,-1,1,3,5]:
                box(o,x,y,6.525+j*7.39,.916,.916,7.418,chalk)
        box(o,x,33.832,6.377,.219,.214,91.196,siding)
        for j in range(22):
            z=-38.701+4.141*j
            if not far:
                box(o,x,34.384,z,.303,4.066,.326,orange if j%4<2 else chalk)
                brick(o,(x,32.407,z),(x,36.177,z+4.149),.294,.317,orange if j%4<2 else chalk)
        for a,b,c in [(9.198,52.28,32.89),(9.198,34.23,32.89),(-9.198,-38.89,32.89),(-9.198,-27.68,32.89)]:
            o.rod((x,49.922,a),(x,c,b),.118,lead,5)
        for h,k in [(32.714,3.77),(48.394,4.794)]:
            box(o,k*s,h,0,.829,.438,18.958,orange)
        brick(o,(s*6.722,15.76,-9.212),(s*5.388,32.672,9.216),.573,.54,orange)
        brick(o,(s*6.722,15.76,9.212),(s*5.388,32.672,-9.216),.573,.54,orange)
        if near:
            for z in [-38.225,-29.337,-17.182,-8.927,0,8.927,17.182,29.337,38.225,49.967]:
                box(o,x,31.799,z,.648,.274,.782,led)
            for j in range(33):box(o,x+s*.453,37.44,-38.91+j*2.83,.087,1.382,.098,lead)
            box(o,x+s*.453,38.01,6.673,.093,.087,91.56,lead)
            for j in range(78):box(o,x+s*1.661,2.755+j*.536,-7.946,.748,.069,.121,frame)
    for z in [51.99,-38.777]:
        box(o,0,34.31,z,7.311,4.762,.446,siding)
        box(o,0,36.983,z,.532,.312,.561,amberLED)
    box(o,0,37.27,-27.236,9.92,7.446,15.83,siding)
    box(o,0,40.816,-27.236,10.466,.632,16.23,orange)
    box(o,0,37.49,-35.213,6.771,3.514,.256,marine)
    label(o,0,37.498,-35.369,6.472,3.167,21,.442,-1)
    box(o,0,30.374,11.642,3.661,3.019,4.512,orange)
    box(o,0,30.132,11.733,3.734,1.947,4.582,tint)
    box(o,0,29.067,13.779,2.316,.159,.581,led)
    # Local vertices on the trolley follow the hoist drum at runtime.
    start=len(o.f)
    box(o,0,31.394,33.592,7.622,1.073,5.869,lead)
    for x in sides:
        for z in sides:
            o.rod((x*2.48,31.217,33.59+1.74*z),(x*4.85,12.618,33.59+z*.88),.068,slate,5)
    box(o,0,12.345,33.59,11.89,.617,2.607,safety)
    for i in range(start,len(o.m)):o.m[i]=o.m[i]._replace(kind=152)
    return o

def cylinder(lod):
    o=Model()
    n=[64,28,14][lod]
    o.rod((0,-.107,0),(0,1.202,0),9.323,cast,n)
    o.rod((0,1.169,0),(0,14.714,0),9.142,siding,n)
    o.rod((0,14.709,0),(0,15.947,0),9.352,chalk,n,1.617)
    for y,m in [(1.4,lead),(11.68,cyan),(12.21,deep),(14.628,lead)]:
        o.rod((0,y-.143,0),(0,y+.149,0),9.203,m,n)
    o.rod((0,15.89,0),(0,16.646,0),1.267,lead,13)
    if lod==2:return o
    for s in sides:
        for z in [-3.217,3.217]:
            x=9.369*s
            o.pipe([(x,.313,z),(x,15.831,z),(x*.72,16.274,z),(0,16.194,z*.167)],.177,roofing,9)
    for y in [3.91,6.314,8.963,14.351,15.763]:
        o.pipe([(9.206*cos(j*tau/n),y,9.206*sin(j*tau/n)) for j in range(n+1)],.057,lead,5)
    if lod==0:
        for j in range(48):
            t=j*tau/48
            o.rod((9.147*cos(t),14.605,9.147*sin(t)),(9.21*cos(t),15.814,9.21*sin(t)),.046,lead,6)
        for s in sides:o.rod((.442*s,0,9.377),(.442*s,16.643,9.377),.057,slate,6)
        for j in range(45):box(o,0,.712+j*.354,9.382,.947,.055,.049,lead)
    return o

def distantBox(i,far=False):
    o=Model()
    enamel=mat(['9e3822','185675','d3cfaf','633549','26786f','c9a342'][i],.543,.38,67)
    box(o,0,1.292,0,12.14,2.538,2.401,enamel)
    if far:return o
    for s in sides:
        for y in (.143,2.466):
            box(o,0,y,s*1.216,12.174,.113,.128,enamel)
        o.label([(-s*4.974,1.971,s*1.219),(-s*.667,1.971,s*1.219),(-s*.667,.716,s*1.219),(-s*4.974,.716,s*1.219)],128+i,(0,0,s))
        for j in sides:
            box(o,6.105*s,1.292,j*.695,.055,2.338,.071,lead)
    return o

def models():
    for i in range(4):
        for lod,suffix in enumerate(['','_lite','_far']):
            yield 'mioShed'+str(i)+suffix,depot(i,lod)
            yield 'tractor'+str(i)+suffix,van(i,lod)
    for lod,suffix in enumerate(['','_lite','_far']):
        yield 'carrier'+suffix,carrier(lod)
        yield 'portCrane'+suffix,gantry(lod)
        yield 'mioTank'+suffix,cylinder(lod)
    for j in range(6):
        yield 'freight'+str(j)+'_lite',distantBox(j)
        yield 'freight'+str(j)+'_far',distantBox(j,True)
    for lod,suffix in enumerate(['','_lite','_far']):
        yield 'feeder'+suffix,feeder(lod)
        for i in [3,4,5,6]:
            yield 'consignment'+str(i)+suffix,consignment(i,lod)

def feeder(lod):
    """Container feeder. Longitudinal stations abeam the seven cargo bays."""
    o=Model()
    near=lod==0;far=lod==2
    oxblood=mat('923829',.626,.284,67)
    black=mat('29303a',.488,.38,67)
    cream=mat('e6ddc9',.561,.256,67)
    sea=mat('386660',.643,.104,67)
    gold=mat('d9b047',.471,.183,67)
    stations=[(-81,5.4,8.4),(-80,6.7,9.42),(-74,8.95,11.02),(-61,10.51,11.528),
              (-49,11.358,11.586),(44,11.27,11.58),(57,10.785,11.565),(64,9.57,11.256),
              (70,7.54,10.52),(75,5.54,9.105),(80,2.831,6.13),(85,.711,2.412),(88,.021,.041)]
    water=[(-5.71,-.348),(-3.6,-.148),(.56,.012),(1.173,.151),(1.532,.247),(5.85,.951),(6.123,1)]
    for s in sides:
        def shell(x,w,b,y,t):
            bow=max(0,(x-50)/38)
            return (x-8.47*(1-t)**1.72*bow**3,y+2.884*max(0,t)**2*bow**3,s*lerp(w,b,t))
        rows=[[shell(x,w,b,y,t) for y,t in water] for x,w,b in stations]
        o.patch(rows,lambda j,k:[oxblood,oxblood,black,cream,black,oxblood][k],(0,0,s))
        for i in [0,-1]:
            o.patch([[p,(p[0],p[1],0)] for p in rows[i]],black,(-1 if i==0 else 1,0,0))
        o.patch([[row[-1],(row[-1][0],row[-1][1],0)] for row in rows],sea,(0,1,0))
        o.pipe([row[-1] for row in rows],.142,frame,5)
        label(o,-4,3.795,11.663*s,22.661,3.852,19,.083,s)
        if not far:
            # A low continuous bulwark rises into the forecastle.
            o.patch([[p[-1],(p[-1][0],p[-1][1]+.673+.824*remap(p[-1][0],54,79),p[-1][2])] for p in rows],oxblood,(0,0,s))
            o.pipe([(p[-1][0],p[-1][1]+.71+.824*remap(p[-1][0],54,79),p[-1][2]) for p in rows],.094,chalk,5)
            for j in range(21):
                x=-49.124+j*5.16
                box(o,x,6.751,11.37*s,.116,1.263,.078,lead)
                if j%2==0:box(o,x,6.948,11.44*s,.448,.291,.237,lamp)
                if near:
                    for y in [4.86,5.74,6.562,7.33]:
                        box(o,x+2.531,y,s*(11.647 if y<6 else 11.37),5.184,.038,.042,plate)
            box(o,71.822,6.529,4.52*s,11.52,.636,6.226,sea)
            o.profile((73.612,7.095,3.346*s),(0,1,0),[(0,.706),(.264,.918),(1.184,.782),(1.237,.961)],lead,9,True)
            for j in range(4):
                x=77.491+j*.489
                box(o,x,5.613,7.283*s,.177,.316,.32,plate)
            box(o,69.817,8.801,s*3.61,3.74,4.42,1.929,siding)
            # The anchor chain drops through a white-painted hawse pipe.
            o.rod((76.74,6.643,s*6.474),(76.94,4.394,s*7.181),.35,cream,12)
            o.rod((76.94,4.421,s*7.184),(76.923,2.871,6.273*s),.246,frame,8)
        # Catwalks and inter-bay cell guides.
        for j in range(8):
            x=-42.74+j*12.827
            box(o,x,6.841,s*5.312,.283,1.585,10.658,slate)
            if far:continue
            box(o,x,7.589,s*5.443,.433,.131,10.538,lead)
            box(o,x,8.606,s*10.765,.76,4.837,.249,oxide)
            brick(o,(x-1.961,6.647,s*10.765),(x,10.229,10.765*s),.346,.217,oxide)
    for j in range(7):
        x=-36.3265+j*12.827
        box(o,x,6.826,0,12.285,1.363,21.351,oxide)
        box(o,x,7.482,0,12.424,.204,21.484,lead)
    # The aft superstructure steps out at every deck, ending in the
    # two projecting bridge wings and a navigation platform.
    for j in range(6):
        y=7.682+j*3.217
        x=-55.35+.129*j
        w=19.75-min(j,3)*1.765
        d=17.31-j*.723
        box(o,x,y,0,w,3.189,d,cream if j<5 else chalk)
        box(o,x,y+1.586,0,w+.862,.317,d+1.158,lead)
        if j==5:
            box(o,x,y,0,w+.249,1.696,d+.18,tint)
            box(o,x,y+1.606,0,w+.916,.349,d+3.482,chalk)
            box(o,x,y-1.411,0,w+1.263,.479,22.865,cream)
            box(o,x+w*.5+.335,y+.192,0,.652,1.647,21.395,tint)
            box(o,x+w*.5+.397,y+1.579,0,2.164,.422,22.672,cream)
        for s in sides:
            z=s*(d*.5+.031)
            if j==5:
                box(o,x+w*.5,y-.311,s*11.245,.31,.291,.362,greenLed if s>0 else amberLED)
            if far:
                box(o,x+1,y+.16,z,w*.833,.93,.138,tint)
                continue
            for k in range(6):
                u=x+(k-2.5)*w/7
                box(o,u,y+.102,z,1.396,1.193,.146,tint if (j+k)%5 else fog)
                box(o,u,y+.272,z+.094*s,1.617,.073,.063,cream)
                if near:
                    box(o,u-.822,y+.072,z+.286*s,.053,2.996,.107,plate)
                    for h in [1.573,1.146,.641]:
                        box(o,u,y+h,s*(d*.5+.412),w*.167,.048,.051,lead)
            for k in range(4):
                box(o,x+s*(w*.5+.086),y+.226,d*(k-1.5)/5,.199,1.114,1.861,dim if (k+j)%3 else tint)
    # Funnel, life raft, davit, radar and foremast rigging.
    box(o,-72.3,13.936,0,7.824,16.22,7.821,oxblood)
    box(o,-72.3,18.687,0,8.116,1.318,7.95,gold)
    box(o,-72.3,22.204,0,8.253,1.886,8.017,frame)
    for z in [-2.43,0,2.43]:o.rod((-72,22,z),(-72.431,24.119,z),.969,plate,9)
    for s in sides:
        o.oval((-66.918,12.611,s*8.911),(4.391,1.426,1.597),safety,14,6)
        box(o,-66.31,13.338,s*8.921,5.031,.913,3.073,carmine)
        for j in [-1,1]:
            x=-66.812+3.483*j
            o.pipe([(x,6.18,s*6.604),(x,15.743,s*6.68),(x,16.132,s*9.223)],.228,cream,6)
            o.rod((x,16.005,s*8.999),(x,13.648,s*8.936),.081,lead,5)
        o.rod((-56.658,25.264,s*3.849),(-56.658,27.56,s*3.849),1.062,plate,11)
        o.oval((-56.658,28.371,s*3.849),(1.431,1.674,1.431),chalk,12,6)
    for x,y,h in [(-51.043,24.869,10.429),(78.71,7.38,8.924)]:
        o.rod((x,y,0),(x,y+h,0),.397,lead,9,.208)
        for j in range(3):
            box(o,x,y+h*(.411+.256*j),0,.573,.216,10.783-j*4.049,chalk)
        box(o,x,y+h,0,.413,.472,.513,lamp)
        for s in sides:
            o.rod((x,y+h,0),(x-3,y,s*4.18),.043,lead,5)
    return o

def consignment(i,lod):
    """Single instanced mesh per finished car. No steering or moving parts."""
    from traffic import fleet,fleetWheel,types,config,paint as enamel,mid,liner,smoke
    spec=types[i]
    w=spec['width']*.5;d=spec['length']*.5;h=spec['height']
    r=spec['radius'];a=spec['wheelbase']*.5
    if lod<2:
        o=fleet(i,lod+1)
        wheel=fleetWheel(lod+1)
        for sign in sides:
            for k in sides:
                base=len(o.v)
                o.v.extend([(sign*(w-.0945+x),y*r+r-.007,z*r*sign+k*a) for x,y,z in wheel.v])
                o.f.extend([[base+j for j in face] for face in wheel.f])
                o.m+=wheel.m;o.s+=wheel.s;o.uv+=wheel.uv
        return o
    o=Model()
    nose,wind,back,tail,ratio,crown,heights,bow,stern=config[i]
    # Replace subpixel trim with a low-frequency model of the body. Keep
    # the actual wheelbase, cowl, highlights, glass rake and end tapers.
    ring=[(0,.014,heights[0]),(.04,.062,heights[1]),(nose,0,heights[2]),
          (wind,0,heights[3]),(lerp(wind,back,.45),0,heights[4]),(back,0,heights[5]),(tail,0,heights[6]),(.978,.03,heights[7]),(1,.14,heights[8])]
    roof=[(.444,heights[0]-.035),(.623,heights[1]-.018),(.894,heights[2]+.015),(ratio,h-.023),
          (ratio,h),(ratio,h-.034),(.851,heights[6]+.015),(.826,heights[7]),(.765,heights[8]-.031)]
    pane=lambda j,k:smoke if 2<=j<=5 and (k==2 or k==3 and j in [2,5]) else enamel
    for s in sides:
        rows=[]
        for j,(u,b,y) in enumerate(ring):
            z=2*d*u-d
            edge=w*(1-b)
            f,top=roof[j]
            rows.append([(s*edge*.921,.163,z),(s*edge,y*.823,z),(s*edge*.942,y,z),
                         (s*f*w,top,z),(0,top+.022,z)])
        o.patch(rows,pane,(s,.214,0))
        for j in [0,-1]:
            o.patch([[p,(0,p[1],p[2])] for p in rows[j]],enamel,(0,0,-1 if j==0 else 1))
        for k in sides:
            x=s*(w-.0945)
            o.profile((x,r-.01,k*a),(s,0,0),[(-.101,.976*r),(.091,.976*r),(.095,.592*r)],
                      tire,7)
            o.panel([(x+s*.096,r-.01+.592*r*cos(t*tau/7),k*a+.592*r*sin(t*tau/7)) for t in range(7)],lead,(s,0,0))
            z=k*(d+.01);y=heights[0 if k<0 else -1]-.155
            o.panel([(s*w*u,y+v,z) for u,v in [(.397,-.086),(.82,-.086),(.82,.055),(.397,.057)]],
                    carmine if k>0 else chrome,(0,0,k))
        o.panel([(s*w*u,.116,z) for u,z in [(0,-d*.976),(.894,-d*.976),(.894,d*.951),(0,d*.951)]],liner,(0,-1,0))
    return o
