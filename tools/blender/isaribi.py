"""The Tsubaki quay, passenger landing and open-sided lake launch.
+Z runs out from the quay on the pier, and points to the bow of the launch.
"""
from landing import *
from fishery import (gelcoat,underside,well,deep,cobalt,chartreuse,feldspar,
    deck,engine,alum,window,tarp,fender,gasket,marker,star,motor)
from random import Random
from math import hypot,ceil

oak=[mat(c,.771,0,172) for c in ('876e55','947a62','8d7462','917e70','836f5b','89735f','7c6c5f')]
piles=mat('413e37',.686,.01,195)
flange=mat('596262',.557,.443,166)
worn=mat('c58c3c',.551,.174,166)
grip=mat('353739',.823,0,11)
lip=mat('f4d74b',.593,.09,166)
tannin=mat('46372b',.76,0,172)
lakeBlue=mat('234c68',.371,.235,166)
canvasBlue=mat('1d5767',.792,.022,163)
redOxide=mat('9f3422',.43,.173,166)
impeller=mat('433630',.72,.263,166)
tyre=mat('22201c',.71,.014,195)
jet=mat('392b25',.287,.509,19)

# Heights relative to the pavement. Centre of the boarding step is 0.89 m
# above still water. The inclined gangway has a flatter apron at either end.
height=-2.302
gate=11.624
end=27.157
outer=33.557
start=.093

def rail(o,left,right,lite,paint=flange,n=3):
    x,y,z=left;u,h,v=right
    count=max(1,ceil(hypot(x-u,z-v)/1.87))
    for i in range(count+1):
        a=i/count
        p=x+(u-x)*a;b=y+(h-y)*a;q=z+(v-z)*a
        o.rod((p,b-.027,q),(p,b+1.093,q),.043,paint,7)
        if not lite:
            o.rod((p,b-.051,q),(p,b+.098,q),.084,darkTin,9)
            o.rod((p,b+1.018,q),(p,b+1.069,q),.052,ali,8)
    for i in range(n):
        if lite and i==0:continue
        h0=.277+.801*i/(n-1)
        o.rod((x,y+h0,z),(u,h+h0,v),.019 if i<n-1 else .047,pewter if i<n-1 else silver,8)

def capstan(o,x,y,z,lite):
    o.box((x,y+.042,z),(.47,.084,.424),iron,bevel=.021 if not lite else 0)
    o.profile((x,y,z),(0,1,0),[(.062,.183),(.133,.136),(.31,.109),(.351,.169),(.394,.177),(.418,.143)],flange,11 if lite else 22,True)
    if not lite:
        for u in [-1,1]:
            for v in [-1,1]:
                p=x+u*.168;q=z+v*.127
                o.rod((p,y+.077,q),(p,y+.103,q),.029,copper,6)
        o.rod((x,y+.243,z-.25),(x,y+.243,z+.249),.047,pewter,11)

def beacons(o,x,y,z,lite):
    o.rod((x,y-.18,z),(x,y+.228,z),.354,darkTin,12)
    o.rod((x,y+.219,z),(x,y+3.671,z),.139,powder,11,.084)
    for h in [.659,1.332,2.861,3.457]:
        o.rod((x,y+h,z),(x,y+h+.183,z),.149 if h<2 else .11,red,12)
    o.rod((x,y+3.583,z),(x,y+3.778,z),.241,iron,12)
    o.rod((x,y+3.775,z),(x,y+4.036,z),.166,flash,14)
    o.rod((x,y+4.022,z),(x,y+4.116,z),.242,iron,14,.113)
    o.rod((x,y+4.119,z),(x,y+4.446,z),.021,brass,6)
    if lite:return
    for j in range(8):
        u=x+.181*sin(tau*j/8);v=z+.181*cos(tau*j/8)
        o.rod((u,y+3.752,v),(u,y+4.062,v),.012,pewter,5)
    for i in range(3):
        hoop(o,x,y+3.793+i*.106,z,.166,.011,ali,16,pi/2)
    o.rod((x-.43,y+1.176,z),(x+.423,y+1.176,z),.025,alum,9)
    preserver(o,x,y+.884,z-.184,.346,False)

def pilesAlong(o,arr,lite):
    for u,v,h in arr:
        o.rod((u,-6.109,v),(u,h-.106,v),.224,piles,10 if lite else 17,.207)
        o.rod((u,h-.544,v),(u,h-.147,v),.275,darkTin,11)
        if not lite:
            o.rod((u,-3.341,v),(u,-2.991,v),.229,foundation,13)
            for y in [h-.514,h-.211]:
                o.rod((u,y,v),(u,y+.047,v),.286,pewter,11)
 
def pier(lite):
    o=Model()
    rng=Random(31823)
    a=gate;b=end;h=height
    w=2.662
    rise=h-start
    inc=-atan2(rise,b-a)
    length=hypot(b-a,rise)
    cy=(h+start)*.5;cz=(a+b)*.5
    o.box((0,cy-.164,cz),(2*w+.09,.227,length+.142),tannin,(inc,0,0))
    if lite:o.box((0,cy-.058,cz),(2*w,.119,length),oak[2],(inc,0,0))
    else:
        for i in range(76):
            f=(i+.5)/76
            y=start+rise*f
            z=a+f*(b-a)
            o.box((0,y-.036,z),(2*w,.087,length/76-.008),rng.choice(oak),(inc,0,0))
            if i%3==2:
                o.box((0,y+.009,z-.031),(2*w-.146,.011,.036),grip,(inc,0,0))
    for sign0 in [-1,1]:
        x=sign0*(w-.066)
        rail(o,(x,start,a),(x,h,b),lite)
        o.box((x,cy-.004,cz),(.181,.148,length+.026),powder,(inc,0,0))
        o.box((x-.181*sign0,cy+.013,cz),(.087,.017,length),lip,(inc,0,0))
        for u in [x,.412*x]:
            o.box((u,cy-.301,cz),(.182,.482,length),flange,(inc,0,0))
            o.box((u,cy-.554,cz),(.353,.051,length),pewter,(inc,0,0))
        pilesAlong(o,[(x,a+(b-a)*t,start+rise*t) for t in [.105,.402,.699,.991]],lite)
        if not lite:
            for j in range(3):
                z=a+.105*(b-a)+(b-a)*.297*j
                y=start+.105*rise+rise*.297*j
                for f in [-1,1]:
                    o.rod((x,-3.577 if f<0 else y-.67,z),(x,y-.717 if f<0 else -3.62,z+4.61),.084,iron,8)
        rail(o,(x,start,a),(sign0*4.246,0,a),lite)
    # Oak planks over a steel headstock, staggered joints at the cross beams.
    o.box((0,h-.286,30.357),(25.432,.414,6.4),tannin)
    if lite:o.box((0,h-.027,30.357),(25.437,.118,6.4),oak[3])
    else:
        for j in range(32):
            z=b+.1+j*.2
            seams=[-12.717]+([-9.498,-3.207,3.201,9.548] if j%3 else [-6.374,0,6.371])+[12.717]
            for u,v in zip(seams,seams[1:]):
                o.box(((u+v)*.5,h-.037,z),(v-u-.017,.083,.194),rng.choice(oak))
        for i in range(-2,3):
            x=i*3.175
            for j in [-1,1]:
                o.box((x+j*1.131,h+.005,32.916),(.057,.009,.859),powder)
    for i in range(-4,5):
        x=i*3.09
        o.box((x,h-.509,30.357),(.21,.24,6.427),pewter)
        pilesAlong(o,[(x,27.621,h-.343),(x,33.071,h-.343)],lite)
    for z in [27.38,30.313,33.361]:
        o.box((0,h-.532,z),(25.714,.273,.255),flange)
    for side in [-1,1]:
        x=side*12.654
        rail(o,(side*w,h,b+.103),(x,h,b+.103),lite)
        rail(o,(x,h,b+.123),(x,h,outer-.213),lite)
        rail(o,(x,h,outer-.228),(side*9.744,h,outer-.228),lite)
        beacons(o,11.436*side,h,32.424,lite)
        o.box((side*3.843,h+.023,33.369),(7.636,.036,.117),lip)
        for i in range(3):
            v=side*(1.987+i*3.054)
            capstan(o,v,h,33.124,lite)
            if not lite and i:coil(o,v-.692,h+.008,32.954,.367,5)
        for j in range(4):
            x=side*(1.468+j*2.806)
            o.box((x,h-.527,33.631),(.269,1.312,.193),rubber,bevel=.027 if not lite else 0)
            if not lite:
                for d in [-.106,.106]:
                    o.rod((x+d,h-.144,33.739),(x+d,h-.144,33.634),.036,pewter,8)
        if not lite:
            a=len(o.v)
            for i in range(3):
                hoop(o,(i-1)*2.274,h-.597,0,.423,.124,tyre,22)
                for j in [-.253,.253]:
                    u=(i-1)*2.274+j
                    o.rod((u,h-.273,.019),(u,h-.071,-.213),.025,rope,7)
            move(o,a,x=12.876*side,z=30.337,a=side*pi/2)
    # A single short hinged plate bridges the gap over the rubber fenders.
    o.box((0,h+.047,33.34),(1.474,.083,.386),darkTin)
    o.rod((-.792,h+.101,33.538),(.792,h+.101,33.538),.051,pewter,11)
    return o

def ticketOffice(o,lite):
    # Narrow booth on the upper walk. Facing the road, +Z points inland.
    o.box((0,.122,0),(6.733,.267,3.479),stained)
    o.box((0,1.461,-1.433),(6.447,2.692,.201),clay)
    o.box((0,2.773,0),(6.489,.163,3.003),old)
    for f in [-1,1]:
        o.box((2.278*f,1.384,1.316),(1.789,2.536,.201),white)
    o.box((0,.555,1.316),(3.384,.834,.223),walnut)
    for side in [-1,1]:
        a=len(o.v)
        for z in [-1.375,1.363]:
            o.box((z,1.479,.029),(.127,2.76,.116),walnut)
        o.box((0,1.479,-.111),(2.813,2.721,.19),clay)
        slats(o,0,.698,.013,2.598,1.13,lite,532+side)
        panel(o,0,1.863,.019,2.41,1.146,lite,glass,walnut,False)
        move(o,a,3.203*side,0,0,side*pi/2)
    for x in [-3.146,-1.434,1.387,3.146]:
        o.box((x,1.472,1.533),(.159,2.691,.167),walnut)
        lantern(o,x,2.347,1.678,1.095)
        o.box((x,.322,1.533),(.208,.291,.228),granite)
    slats(o,0,.601,1.531,6.182,.841,lite,333)
    o.box((0,1.689,.191),(2.883,2.132,.16),clay)
    for x in [-1.433,1.387]:
        o.box((x,1.581,.818),(.117,2.596,1.349),board)
    o.box((0,1.011,1.326),(2.711,.124,1.073),fir)
    o.box((0,1.035,1.842),(2.741,.058,.037),new)
    o.box((0,2.557,1.318),(2.689,.167,.99),old)
    o.box((0,2.442,1.373),(1.738,.093,.231),lit)
    for x in [-1.862,2.011]:
        flyer(o,x,1.673,1.513,.612,3 if x>0 else 2,lite)
        flyer(o,x+(.694 if x>0 else -.811),1.745,1.524,.699,1,lite)
    o.box((0,2.641,1.605),(6.471,.269,.299),chestnut)
    if not lite:
        plaque(o,.602,1.826,.31,1.137,.546,(0,512,512,768),lite,walnut,printInk)
        for i in range(3):
            o.box((.574+.179*i,1.108,1.684),(.142,.064,.256),rice)
            sign(o,.585+.172*i,1.11,1.815,.14,.032,legend(3),printInk)
        o.box((-.776,1.163,1.519),(.278,.172,.316),darkTin,bevel=.014)
        o.box((-.776,1.305,1.673),(.334,.147,.066),pewter,(-.162,0,0),.02)
        o.box((-.776,1.31,1.706),(.297,.093,.016),night,(-.162,0,0))
        o.box((-.752,1.109,1.782),(.374,.061,.149),copper,bevel=.012)
    kawara(o,7.57,4.443,2.927,1.296,lite=lite)
    awning(o,0,2.925,1.481,6.659,1.059,green,lite,True)
    plaque(o,0,2.632,2.679,3.695,.529,legend(3),lite,timber,printLit)
    a=len(o.v)
    slats(o,0,.81,.037,6.42,1.357,lite,37)
    panel(o,0,1.964,.061,5.336,.938,lite,glass,timber,False)
    move(o,a,z=-1.542,a=pi)
    if not lite:
        rainpipe(o,-2.936,-1.614,2.777,.351)
        a=len(o.v)
        condenser(o,0,.559,.079)
        move(o,a,x=-3.319,a=-pi/2)

def seat(o,x,y,z,n,lite,front=1):
    for u in [-n*.372,n*.372]:
        o.box((x+u,y+.173,z),(.122,.411,.418),darkTin)
        o.box((x+u,y+.636,z-front*.216),(.083,.477,.094),flange,(-front*.169,0,0))
    if lite:
        o.box((x,y+.468,z),(n,.122,.511),new)
        o.box((x,y+.793,z-front*.209),(n,.242,.092),new,(-front*.169,0,0))
    else:
        for i in range(-2,3):
            o.box((x,y+.432,z+i*.111),(n,.078,.1),new,bevel=.011)
        for i in [0,1]:
            o.box((x,y+.687+i*.144,z-front*(.174+i*.026)),(n,.126,.082),fir,(-front*.169,0,0),.013)
            for s in [-1,1]:
                q=x+s*n*.372;h=y+.687+i*.144;v=z-front*(.174+i*.026)
                o.rod((q,h,v),(q,h,v+.05*front),.011,brass,6)

def wait(o,lite):
    for x in [-3.77,0,3.77]:
        for z in [-1.418,1.408]:
            o.box((x,1.438,z),(.168,2.881,.211),walnut)
            o.box((x,.174,z),(.243,.387,.341),riverstone)
            o.rod((x,1.94,z),(x,2.482,z*.611),.063,timber,7)
            for u in [-.661,.661]:
                if abs(x+u)<4:o.rod((x,1.979,z),(x+u,2.663,z),.051,bleached,7)
        o.box((x,2.596,0),(.18,.224,4.012),old)
        lantern(o,x,2.126,1.563,1.394)
    for v in [-1.421,1.418]:
        o.box((0,2.796,v),(8.167,.194,.282),timber)
    for u in [-1.92,1.875]:
        seat(o,u,-.028,-.471,3.12,lite)
        o.box((u,2.787,.103),(1.486,.112,.362),pewter)
        o.box((u,2.724,.103),(1.311,.061,.238),warm)
    o.box((0,.531,-1.394),(7.547,.972,.119),old)
    slats(o,0,.715,-1.276,7.464,1.349,lite,41)
    for j in range(9):
        x=(j-4)*.817
        o.box((x,1.932,-1.387),(.109,1.269,.137),walnut)
    o.box((0,2.494,-1.386),(7.488,.138,.146),fir)
    kawara(o,8.839,4.086,2.967,1.236,lite=lite)
    plaque(o,0,2.615,1.772,4.01,.517,legend(0),lite,old,printLit)

def bell(o,x,y,z):
    o.profile((x,y,z),(0,1,0),[(-.221,.277),(-.207,.292),(-.184,.282),
        (-.129,.232),(-.048,.183),(.139,.147),(.21,.112),(.248,.038)],brass,26,True)
    for h,r in [(-.187,.282),(-.168,.267),(.121,.149)]:hoop(o,x,y+h,z,r,.009,copper,24,pi/2)
    o.rod((x,y+.219,z),(x,y+.402,z),.049,jet,9)
    o.rod((x,y-.241,z),(x,y+.073,z),.024,iron,9)
    o.oval((x,y-.244,z),(.061,.068,.061),jet,12,7)
    o.pipe([(x,y-.239,z),(x+.009,y-.413,z-.015),(x+.059,y-.706,z-.046)],.017,rope,6)
    o.oval((x+.059,y-.713,z-.046),(.042,.112,.042),worn,8,5)

def kiosk(lite):
    o=Model()
    a=len(o.v)
    ticketOffice(o,lite)
    move(o,a,9.727,0,9.881,pi)
    a=len(o.v)
    wait(o,lite)
    move(o,a,-10.588,0,9.654,pi)
    for u in [-3.173,3.173]:
        o.rod((u,-.058,9.381),(u,3.661,9.381),.107,powder,14)
        o.rod((u,-.041,9.381),(u,.369,9.381),.151,darkTin,11)
        o.rod((u,3.548,9.381),(u,3.794,9.381),.143,lampCream,14)
        o.rod((u,3.784,9.381),(u,3.89,9.381),.172,flange,11,.074)
        if not lite:
            for h in [.511,.996,2.612,3.398]:
                o.rod((u,h,9.381),(u,h+.103,9.381),.121,redOxide,11)
    for h in [2.671,3.337]:o.rod((-3.274,h,9.383),(3.274,h,9.383),.065,pewter,8)
    for f in [-1,1]:
        a=len(o.v)
        plaque(o,0,3.02,.177,5.376,.728,legend(0 if f<0 else 6),lite,lakeBlue,printLit)
        move(o,a,z=9.381,a=pi if f<0 else 0)
    o.box((-3.868,2.574,9.367),(1.454,.123,.186),darkTin)
    bell(o,-4.361,2.171,9.367)
    for u in [3.878,5.93]:
        o.box((u,1.038,8.571),(.127,2.076,.153),walnut)
        o.box((u,.116,8.564),(.191,.263,.199),granite)
    a=len(o.v)
    plaque(o,0,1.48,.178,2.014,1.12,(0,512,512,768),lite,walnut,printInk)
    o.box((0,2.162,.124),(2.469,.118,.678),tile,(.224,0,0))
    o.box((0,2.061,.338),(.993,.047,.138),lit)
    move(o,a,4.904,0,8.571,pi)
    return o

def bridge(lite):
    o=Model()
    o.box((0,0,.527),(1.439,.064,1.073),ali)
    for s in [-1,1]:
        o.box((.699*s,.044,.524),(.047,.113,1.057),lip)
    if not lite:
        for j in range(7):
            o.box((0,.037,.099+j*.141),(1.284,.011,.048),grip)
    return o

def boats():
    from tsubakimaru import cruiser,gateChain
    for lite in [False,True]:
        for name,fn in [('umiPier',pier),('umiKiosk',kiosk),('umiFootbridge',bridge),('umiTour',cruiser),('umiChain',gateChain)]:
            yield name+('_lite' if lite else ''),fn(lite)
