"""Lake overlook, excursion boat office and landing on the village quay."""
from seaside import *
from engawa import planter,earthen,glazeBlue,paint,bolts,seal

silver=mat('b1bdc1',.36,.671,19)
darkTin=mat('465650',.411,.493,166)
mint=mat('629185',.528,.263,166)
powder=mat('c0c6ad',.548,.171,166)
reflect=mat('faeeba',.382,.057,169,.616)
arrow=mat('1d475f',.42,.131)
hour=mat('202724',.368,.347,200)
minute=mat('982414',.426,.374,201)
sealBlue=mat('175388',.452,.123,166)
flash=mat('fff1cd',.279,.25,169,1.873)
ropeShade=mat('98795d',.868,0,163)
shiso=mat('537541',.72,0,188)

def timepiece(lite=False):
    o=Model()
    n=24 if lite else 56
    o.rod((0,-3.815,-.073),(0,-.312,-.073),.088,darkTin,14,.061)
    o.rod((0,-3.622,-.073),(0,-2.743,-.073),.137,darkTin,13,.113)
    for y,r in [(-3.69,.193),(-3.519,.139),(-2.787,.123),(-1.496,.097),(-.989,.091),(-.632,.122)]:
        o.rod((0,y,-.073),(0,y+.049,-.073),r,brass,12)
    o.rod((0,0,-.183),(0,0,.028),.553,enamel,n)
    hoop(o,0,0,.026,.522,.031,brass,n)
    o.rod((0,0,.011),(0,0,.049),.492,reflect,n)
    o.rod((0,0,.041),(0,0,.135),.033,copper,12)
    for j in range(12 if lite else 60):
        a=j*tau/(12 if lite else 60)
        k=j%5==0 or lite
        r=.369 if k else .424
        o.rod((sin(a)*r,cos(a)*r,.053),(sin(a)*.457,cos(a)*.457,.053),.016 if k else .006,iron,6)
    for j in range(4):
        a=j*pi*.5
        o.rod((sin(a)*.329,cos(a)*.329,.047),(sin(a)*.329,cos(a)*.329,.061),.021,enamel,10)
    o.box((0,.118,.082),(.041,.404,.017),hour)
    o.box((0,.161,.115),(.023,.533,.014),minute)
    o.rod((0,0,.118),(0,0,.153),.027,brass,10)
    o.rod((0,0,.149),(0,0,.16),.016,iron,7)
    # Circular ribs and cast-in lugs on the back of the clock.
    if not lite:
        hoop(o,0,0,-.187,.469,.017,darkTin,24)
        for j in range(4):
            q=j*pi*.5+.726
            o.rod((0,0,-.174),(.463*sin(q),.463*cos(q),-.179),.011,darkTin,6)
        o.rod((0,0,-.219),(0,0,-.164),.151,enamel,14)
        for t in [-1,1]:
            o.pipe([(0,-1.108,-.078),(t*.299,-.716,-.078),(t*.356,-.409,-.078)],.024,darkTin,7)
    return o

def parking(o,x,y,z,lite):
    o.box((x,y,z),(.935,.935,.131),rice,bevel=.027 if not lite else 0)
    o.box((x,y,z+.069),(.862,.866,.044),sealBlue,bevel=.015 if not lite else 0)
    o.box((x-.174,y-.014,z+.097),(.114,.619,.011),reflect)
    for t in [0,1]:
        o.box((x-.036,y+.239*t+.001,z+.097),(.323,.106,.012),reflect)
    path=[(x+.062+.13*sin(pi*i/14),y+.124+.119*cos(pi*i/14),z+.102) for i in range(15)]
    o.pipe(path,.052,reflect,7)

def pylon(lite):
    o=Model()
    for u in [-.514,.514]:
        o.rod((u,-.021,0),(u,3.044,0),.046,darkTin,8)
        o.rod((u,-.011,0),(u,.136,0),.083,silver,9)
        if not lite:
            o.rod((u,.116,0),(u,.159,0),.099,iron,9)
            o.rod((u,2.851,0),(u,3.137,0),.069,silver,9)
            o.rod((u,3.119,0),(u,3.198,0),.054,darkTin,9,.028)
    for v in [-1,1]:
        a=len(o.v)
        parking(o,0,2.504,.094,lite)
        o.box((0,1.848,.076),(1.411,.286,.064),darkTin)
        sign(o,0,1.856,.114,1.37,.248,legend(4),printLit)
        o.box((0,1.411,.073),(1.271,.389,.122),sealBlue)
        o.box((0,1.414,.144),(.63,.091,.014),rice)
        o.panel([(.206,1.567,.152),(.453,1.414,.152),(.206,1.257,.152)],rice,(0,0,1))
        move(o,a,a=0 if v>0 else pi)
    return o

def guide(lite):
    o=Model()
    for f in [-1,1]:
        u=1.496*f
        o.box((u,1.324,0),(.147,2.709,.163),timber)
        o.box((u,.205,0),(.226,.469,.238),granite)
        o.box((u,2.517,.118),(.231,.159,.791),chestnut)
        o.rod((u,1.943,.113),(u,2.452,.463),.049,timber,7)
    o.box((0,1.457,0),(2.974,1.753,.211),board)
    plaque(o,0,1.437,.211,2.683,1.357,(512,512,1024,768),lite,chestnut,printInk)
    o.box((0,2.649,0),(3.541,.211,.873),bleached)
    for f in [-1,1]:
        o.box((0,2.841,f*.265),(3.664,.119,.759),slate,(f*.425,0,0))
        if not lite:
            for j in range(-10,11):
                o.rod((j*.171,3.041,0),(j*.171,2.764,f*.612),.078,ridge,9)
        o.rod((-1.811,2.711,f*.591),(1.811,2.711,f*.591),.029,zincTin,8)
    o.rod((-1.868,3.065,0),(1.868,3.065,0),.098,tile,11)
    o.box((0,2.495,.283),(1.962,.083,.187),pearl)
    o.box((0,2.438,.288),(1.769,.042,.127),warm)
    a=len(o.v)
    for i in range(4):flyer(o,(i-1.5)*.668,1.432,.118,.584,[3,2,1,0][i],lite)
    move(o,a,a=pi)
    return o

def office(lite):
    o=Model()
    w=4.018;d=2.381
    o.box((0,.066,0),(2*w+.42,.138,2*d+.374),stained)
    o.box((0,.111,d+.519),(7.697,.237,1.084),riverstone)
    o.box((0,1.681,-.939),(2*w-.142,3.179,2.839),charred)
    o.box((0,1.562,-d),(2*w,3.079,.174),white)
    for t in [-1,1]:
        a=len(o.v)
        o.box((0,1.689,0),(2*d,3.219,.188),clay)
        slats(o,0,.712,.112,2*d,1.214,lite,4+t)
        panel(o,-.14,1.927,.135,3.176,1.094,lite,glass,board,False)
        for x in [-d+.066,d-.066]:o.box((x,1.587,.127),(.157,3.165,.193),ironwood)
        o.box((0,2.896,.114),(2*d,.18,.154),old)
        o.box((0,3.108,.128),(2*d,.171,.223),new)
        plaque(o,0,3.716,.228,3.231,.517,legend(4),lite,old,printLit)
        if not lite:
            rainpipe(o,-d+.242,.276,3.034,.334)
            for x in [-1.788,1.763]:lantern(o,x,2.211,.284,1.369)
        move(o,a,t*w,0,0,t*pi/2)
    kawara(o,9.417,6.434,3.273,1.812,blueTile,lite)
    o.box((0,2.974,d),(2*w,.589,.309),walnut)
    o.box((0,3.112,d),(2*w+.287,.206,.347),old)
    for u in [-3.937,-1.783,1.862,3.967]:
        o.box((u,1.538,d+.085),(.196,3.084,.261),old)
        o.box((u,1.404,d-.913),(.167,2.652,1.996),walnut)
        o.box((u,.294,d+.107),(.276,.241,.311),sandstone)
        o.box((u,2.636,d+.302),(.213,.191,.717),bleached)
    panel(o,-2.877,1.376,d-.116,1.94,2.427,lite,clear,ironwood)
    o.box((-2.837,1.263,d-.766),(2.171,2.892,1.101),dark)
    o.box((2.911,1.446,d-.116),(2.017,2.671,.262),clay)
    slats(o,2.914,.593,d+.036,2.036,1.06,lite,263,15)
    flyer(o,2.441,1.647,d+.13,.712,1,lite)
    flyer(o,3.39,1.682,d+.153,.725,2,lite)
    # The centre bay is open. A full-height backdrop, returns and shelves
    # give the counter enough depth for a view from either end of the lot.
    o.box((0,1.522,.427),(3.632,2.749,.228),clay)
    o.box((0,2.771,1.611),(3.677,.194,2.982),timber)
    o.box((0,.539,2.041),(3.476,.879,.762),walnut)
    slats(o,.016,.567,d+.027,3.445,.962,lite,284,16)
    o.box((0,1.041,d-.118),(3.596,.188,.72),fir)
    for h in [1.149,1.78]:
        o.box((0,h,.796),(3.176,.071,.443),chestnut)
        if not lite:
            for j in range(13):
                bottle(o,-1.318+.221*j,h+.038,.834,j,False,1.02 if j%3 else 1.194)
    if not lite:
        for u in [-1.41,-.772,.647,1.271]:
            o.box((u,1.177,d-.087),(.412,.079,.287),rice)
            sign(o,u,1.168,d+.066,.383,.061,legend(5),printInk)
        o.box((-1.384,1.297,d-.026),(.184,.271,.137),indigo,bevel=.013)
        flyer(o,-1.386,1.295,d+.056,.159,1)
    o.box((0,2.608,d-.674),(2.244,.104,.28),warm)
    awning(o,0,3.101,d+.048,8.541,1.287,tile,lite,True)
    for f in [-1,1]:
        lightbox(o,f*3.89,2.021,d+.492,lite)
        o.box((2.781*f,2.684,d+.471),(.166,.154,1.058),old)
    plaque(o,0,2.667,d+1.487,3.603,.586,legend(5),lite,ironwood,printLit)
    o.box((.02,2.837,-d-.118),(7.978,.291,.169),walnut)
    panel(o,0,1.822,-d-.491,4.781,1.173,lite,cold,timber)
    if not lite:
        for u in [-2.713,2.773]:
            a=len(o.v)
            condenser(o,0,.48,.433)
            move(o,a,u,.026,-d,pi)
        for x in [-3.469,-1.871,1.897,3.458]:o.box((x,1.634,-d-.11),(.153,3.197,.186),timber)
    return o
zincTin=mat('717879',.461,.487,166)
def models():
    for lite in [False,True]:
        suffix='_lite' if lite else ''
        for name,fn in [('umiOffice',office),('umiPlan',guide),('umiPark',pylon),('umiClock',timepiece)]:
            yield name+suffix,fn(lite)
    from isaribi import boats
    yield from boats()
