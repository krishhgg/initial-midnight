"""Timber boathouses. The downhill floor opens directly onto the lake.
Both the building and the boat use +Z for the water and -Z for the street.
"""
from math import ceil
from mesh import *
from kawara import kawara,move,timber,old,new,slats,panel,ridge,tile,iron,brass,soot,lightbox
from katsura import sign
from village import condenser
from random import Random

clay=mat('d1c1a4',.842,0,196)
white=mat('e0dcce',.826,0,196)
straw=mat('b69970',.801,0,196)
sandstone=mat('a6a197',.842,0,195)
granite=mat('79777a',.811,0,195)
foundation=mat('5a5652',.844,0,195)
creosote=mat('2f2621',.635,0,192)
slate=mat('51585c',.468,.182,20)
grey=mat('555f62',.524,.394,166)
ironwood=mat('58443a',.718,0,192)
timber2=mat('645342',.726,0,192)
bleached=mat('89745d',.747,0,192)
walnut=mat('4d392b',.721,0,192)
charred=mat('332a25',.713,0,192)
blue=mat('3a565b',.489,.341,67)
green=mat('3a5651',.523,.27,166)
red=mat('b03220',.427,.361,166)
night=mat('8f8171',.169,.171,16,.416)
clear=mat('59696e',.188,.154,16,.214)
glass=mat('686358',.211,.163,16,.128)
cold=mat('465154',.274,.32,16,.031)
warm=mat('ffdd99',.33,.086,169,1.68)
lit=mat('fff1d8',.366,.061,169,1.512)
dark=mat('181a19',.765)
rubber=mat('191b1a',.763)
rope=mat('b1a88f',.866,0,163)
copper=mat('a88053',.319,.587,19)
pewter=mat('9b9d96',.32,.633,19)
ali=mat('c3c7c3',.359,.662,19)
cotton=mat('e1d9bd',.782,0,163)
notice=mat('fffcf2',.478,.095,193,.116)
shopfront=mat('fff5df',.459,.083,193,.204)
cloth=mat('fffff4',.742,0,194,.061)
mail=mat('c83721',.442,.37,166)
orange=mat('ef6924',.412,.087)
float=mat('efe9d9',.51,.102)
label=mat('d6d0b8',.344,.087)

# Fixtures share a joinery kit with the main houses across the street.
def lantern(o,x,y,z,s=1):
    o.box((x,y+.161*s,z),(.171*s,.104*s,.253*s),iron)
    o.profile((x,y,z+.106*s),(0,1,0),[(-.166*s,.061*s),(-.079*s,.097*s),(.079*s,.097*s),(.135*s,.065*s)],warm,11,True)
    for h in [-.141,.094]:
        o.rod((x,y+h*s,z+.106*s),(x,y+(h+.037)*s,z+.106*s),.098*s,iron,11)
    for k in range(5):
        u=x+s*.099*sin(k*tau/5);v=z+s*(.106+.096*cos(k*tau/5))
        o.rod((u,y-.137*s,v),(u,y+.094*s,v),.009*s,iron,5)

def power(o,x,z,side):
    o.box((x,1.491,z),(.386,.459,.184),grey)
    o.box((x,1.571,z+.089),(.357,.172,.083),dark)
    o.box((x,1.601,z+.138),(.271,.074,.033),label)
    for i in range(4):o.box((x+.041*i-.065,1.61,z+.156),(.018,.041,.006),iron)
    o.box((x,1.342,z+.093),(.311,.076,.039),pewter)
    o.box((x,1.747,z+.038),(.465,.061,.283),iron,(.067,0,0))
    for j in [0,1]:
        u=x+(.239+j*.053)*side
        o.pipe([(x,1.43-j*.063,z+.012),(u,1.327-j*.086,z+.043),(u,.281,z+.065),(u+.04*side,.075,z+.086)],.016,iron,6)
        o.pipe([(x+j*.061,1.738,z+.028),(x+j*.061,1.957,z+.03),(u,2.126,z+.046),(u,2.814,z+.052)],.011,grey,6)
    for h in [.492,1.052,2.291]:
        o.box((x+.265*side,h,z+.026),(.127,.039,.107),pewter)

def letterbox(o,x,z,index):
    o.box((x,1.025,z),(.399,.271,.168),mail,bevel=.021)
    o.box((x,1.16,z+.026),(.436,.048,.212),mail,(-.079,0,0))
    o.box((x,1.092,z+.084),(.326,.026,.026),dark)
    o.box((x,1.117,z+.105),(.366,.041,.084),mail,(.142,0,0))
    sign(o,x,.985,z+.086,.116,.097,(928,948,1024,1024),notice)
    o.box((x+.201,1.546,z-.041),(.224,.165,.062),pewter)
    u=640+(index%3)*96
    sign(o,x+.201,1.546,z-.007,.219,.161,(u,948,u+96,1024),notice)

def awning(o,x,y,z,w,d,tone,lite,short=False):
    a=.259 if short else .328
    h=y-sin(a)*d*.5
    q=z+d*.5
    m=old if tone.kind==20 else iron
    o.box((x,h,q),(w,.127,d*1.118),tone,(a,0,0))
    o.box((x,h-sin(a)*d*.5-.062,z+d),(w+.041,.147,.116),m)
    for s in [-1,1]:
        u=x+s*(w*.5-.071)
        o.box((u,h-.084,q),(.116,.122,d*1.116),m,(a,0,0))
        o.rod((u,y-.736*d,z),(u,y-.372*d,z+.756*d),.059,m,6)
    if lite:return
    n=round(w/(.242 if tone.kind==20 else .434))
    for i in range(n+1):
        u=x+w*(i/n-.5)
        if tone.kind==20:
            o.rod((u,y+.064,z),(u,y-.325*d+.061,z+d+.056),.063,tone,8)
            o.rod((u,y-.325*d+.061,z+d+.056),(u,y-.325*d+.054,z+d+.077),.041,slate,8)
        else:
            o.box((u,h+.056,q),(.039,.094,d*1.127),tone,(a,0,0))
        if i%2==0:o.box((u,h-.133,q),(.069,.136,d*.973),m,(a,0,0))
    o.rod((x-w*.5,y-.325*d-.093,z+d+.059),(x+w*.5,y-.325*d-.093,z+d+.059),.041,grey,8)

def rainpipe(o,x,z,h,d,metal=iron):
    o.pipe([(x,h,z+d),(x,h-.214,z+d),(x,h-.403,z+.016),(x,h-.592,z),(x,.271,z),(x,.114,z+.138)],.051,metal,9)
    for t in [.387,.731]:
        o.rod((x,h*t,z),(x,h*t+.069,z),.066,pewter,9)
        o.box((x,h*t+.034,z-.078),(.032,.054,.122),iron)

def blind(o,x,y,z,w,h,lite):
    o.box((x,y,z),(w,h,.041),straw)
    o.rod((x-w*.513,y-.497*h,z),(x+w*.513,y-.497*h,z),.041,new,9)
    o.rod((x-w*.513,y+.497*h,z),(x+w*.513,y+.497*h,z),.056,old,9)
    if not lite:
        n=round(h/.052)
        for j in range(n):
            o.box((x,y+h*((j+.5)/n-.5),z+.028),(w,.023,.021),new if j%2 else bleached)
        for t in [-.418,-.206,.206,.418]:
            o.box((x+w*t,y,z+.036),(.021,h,.016),soot)
        o.pipe([(x+.388*w,y+h*.524,z+.076),(x+.389*w,y-h*.672,z+.083),
            (x+.414*w,y-h*.771,z+.071),(x+.428*w,y-h*.675,z+.046),(x+.428*w,y+h*.514,z+.074)],.009,rope,5)

def fence(o,x,y,z,w,h,m,lite):
    for t in [.116,h-.031]:o.box((x,y+t,z),(w+.069,.064,.081),m)
    n=round(w/(.554 if lite else .139))
    for j in range(n+1):
        u=x+w*(j/n-.5)
        heavy=j%6==0 or j==n
        a=.067 if heavy else .032
        o.box((u,y+.5*h,z),(a,h,a),m)

def gable(o,width,depth,h,rise,m):
    # Low-detail neighbouring roofs only need the principal silhouette.
    u=width*.5;v=depth*.5
    for s in [-1,1]:
        o.panel([(s*u,h,-v),(s*u,h,v),(0,h+rise,v),(0,h+rise,-v)],m,(s*.427,1,0))
        o.panel([(-u,h,v*s),(u,h,v*s),(0,h+rise,v*s)],clay,(0,0,s))
    o.box((0,h+rise+.071,0),(.198,.137,depth+.132),ridge)

def lower(o,k,lod,x,z):
    # A cradle below the second storey. The two heavy beams transfer the
    # load over the opening, leaving the centre clear for a hauled boat.
    bottom=-3.196
    o.box((0,-.064,.111),(x*2+.138,.297,2*z+.056),old)
    o.box((0,-1.637,-3.472),(2*x,3.471,4.412),foundation)
    o.box((0,-1.86,-.898),(2*x,3.521,.392),creosote)
    for s in [-1,1]:
        u=s*(x-.267)
        o.box((u,-2.934,2.467),(.719,2.102,6.712),foundation)
        o.box((u,-1.056,2.497),(.273,1.907,6.411),ironwood if k%2 else timber2)
        o.box((u,-1.861,2.581),(.751,.18,6.521),granite)
        o.box((s*(x-.178),-1.039,z-.11),(.286,1.98,.377),old)
        o.box((s*(x-.492),-1.021,z-.155),(.139,1.907,.234),timber)
        if lod==2:continue
        o.box((u,-1.463,z+.18),(.296,.795,.207),foundation)
        o.rod((u,-1.847,z+.207),(u,-1.142,z+.207),.073,grey,8)
        for v in [-.374,1.667,3.651,5.342]:
            o.box((u,-.181,v),(.249,.312,.302),ironwood)
            o.box((s*(x-.516),-1.081,v),(.193,1.817,.23),timber)
            o.box((s*(x-.552),-1.696,v),(.239,.316,.287),old)
        if lod:continue
        for j in range(15):
            v=-.377+.394*j
            o.box((u,-.187,v),(.226,.272,.136),old)
            o.box((s*(x-.456),-1.071,v),(.103,1.823,.35),[timber2,walnut,creosote][(j+k)%3])
        for h in [-.586,-1.179,-1.682]:
            o.box((s*(x-.683),h,2.476),(.128,.113,6.474),timber)
        # Old tyres protect the outer posts and the lacquer from waves.
        u=s*(x-.707)
        for y in [-2.662,-1.991]:
            row=[]
            for j in range(17):
                a=j*tau/16
                row.append([(u+.253*cos(a)+.063*cos(a)*cos(b*tau/7),y+(.253+.063*cos(b*tau/7))*sin(a),z+.132+.117*sin(b*tau/7)) for b in range(7)])
            o.patch(row,rubber,wrap=True)
            o.rod((u,y+.198,z+.211),(u,-1.312,z+.124),.012,rope,5)
        for i in range(3):
            # Round painted floats stored on a hanging line.
            f=z-.387-.572*i
            o.rod((u,-.611,f),(u,-1.41,f),.016,rope,5)
            o.oval((u,-1.254,f),(.121,.176,.121),float if i%2 else orange,9,5)
        for h in [-.711,-.916]:
            o.rod((s*(x-.789),h,.129),(s*(x-.789),h+.163,4.643),.043,new,8)
    o.box((0,-.224,z-.152),(2*x,.299,.337),soot)
    if k in (1,4):
        s=1 if k==1 else -1
        u=s*x*.261
        o.box((u,-1.198,z-.16),(.215,2.48,.247),timber)
        o.box((u,-2.651,z-.211),(.442,2.648,.462),granite)
        if not lod:
            o.box((u,-1.543,z-.231),(.367,.138,.397),old)
            o.rod((u,-1.747,z-.159),(u,-.946,z+.031),.031,grey,9)
    if lod==2:return
    for v in [1.831,3.821,z-.265]:
        o.box((0,-.238,v),(2*x-.221,.289,.235),timber)
        for s in [-1,1]:
            o.box((s*(x-1.017),-.739,v),(.178,1.312,.196),old,(0,0,-s*.748))
        if not lod:
            for j in range(5):
                x1=(j-2)*.987
                o.box((x1,-.136,2.491),(.149,.125,6.399),timber)
            o.box((0,-.387,v),(1.161,.056,.143),lit if k%3!=1 else grey)
    if not lod:
        for s in [-1,1]:
            u=s*2.253
            for j in range(3):
                v=1.031+2.128*j
                o.rod((u,-.308,v),(u,-.551,v),.023,iron,7)
                o.rod((u-.076,-.596,v),(u+.076,-.596,v),.126,pewter,11)
                o.rod((u,-.632,v),(u,-1.48,v+.038),.014,rope,5)
        o.box((0,bottom-.293,.614),(5.545,.291,2.297),granite,(-.268,0,0))
        for i in range(7):
            o.box(((i-3)*.851,-2.456,-.609),(.791,1.324,.119),ironwood)

def balcony(o,k,lite,x,z):
    if k not in (0,2,4,6):return
    at=0 if k!=2 else -.861
    w=[5.437,0,3.732,0,5.929,0,4.138][k]
    rail=old if k in (0,4) else iron
    o.box((at,.186,z+.594),(w,.191,1.268),timber)
    o.box((at,.139,z+1.211),(w+.124,.211,.122),rail)
    fence(o,at,.257,z+1.104,w-.013,.893,rail,lite)
    for s in [-1,1]:
        u=at+s*w*.5
        for y in [.39,1.107]:
            o.box((u,y,z+.693),(.069,.074,.886),rail)
        o.box((u-.092*s,-.264,z+.577),(.116,1.289,.164),old,(.841,0,0))
        o.box((u,.054,z+.461),(.184,.218,1.591),old)
        if not lite:
            for i in range(5):
                o.box((u,.678,z+.266+.174*i),(.031,.832,.037),rail)
    if not lite:
        for j in range(round(w/.153)):
            o.box((at-w*.5+.081+.153*j,.283,z+.619),(.143,.044,1.135),[new,ironwood,walnut][j%3])
    if k==4:
        for i in range(3):
            o.box((at+(.728*i-2.178),1.071,z+1.151),(.64,.432,.042),[cotton,green,red][i],(.069,0,.014*(i-1)))

def waterfront(o,k,lod,x,z,h):
    lite=lod!=0
    shade=[timber2,bleached,creosote,charred,ironwood,bleached,walnut][k]
    pane=[night,glass,cold,clear,glass,night,cold][k]
    if k in [1,3]:
        o.box((0,h*.5,z),(2*x,h,.119),white if k==1 else clay)
    else:
        slats(o,0,h*.5,z,2*x,h,lite,98+k,34 if k==5 else 14)
    o.box((0,.153,z+.081),(2*x,.251,.182),shade)
    for s in [-1,1]:o.box((s*(x-.159),h*.5,z+.087),(.213,h,.203),old)
    if k==2:
        panel(o,-1.086,1.454,z+.126,3.541,2.145,lite,pane,old)
        panel(o,2.028,1.613,z+.104,1.286,1.287,lite,night,timber,False)
        if lod!=2:blind(o,2.028,1.917,z+.366,1.431,.941,lite)
    elif k==5:
        panel(o,.145,1.694,z+.107,3.65,1.361,lite,pane,old)
        for s in [-1,1]:o.box((s*2.555,1.692,z+.188),(1.077,1.542,.103),shade)
    else:
        size=2.556 if k in [1,4,6] else 2.277
        deep=2.291 if k in (0,4,6) else 1.734
        for s in [-1,1]:
            panel(o,s*(size*.5+.083),1.489,z+.093,size,deep,lite,pane,
                old if k in (0,3,6) else timber,k!=1 and k!=4)
    if k==3:
        o.box((0,2.976,z+.079),(2*x,.272,.213),old)
        for j in [-1,0,1]:
            panel(o,1.923*j,3.731,z+.114,1.669,.863,lite,glass,walnut,False)
    if lod==2:return
    if k not in (1,3):balcony(o,k,lite,x,z)
    if k in (0,1,4,5):
        awning(o,0,h-.214,z+.043,6.671,1.067,slate if k!=4 else blue,lite,True)
    if k in [0,3,4]:
        blind(o,1.28,2.07,z+.407,2.138,1.153,lite)
    if k in [1,3,5]:fence(o,0,.817,z+.334,5.342,.478,old,lite)
    if k in [2,4,6]:
        u=-2.866 if k==6 else 2.82
        o.box((u,1.689,z+.241),(.104,2.742,.127),old)
        if not lite:lantern(o,u,1.948,z+.434)
    if not lite:
        rainpipe(o,-x+.182,z+.342,h-.364,.862,iron)
        name=1+(k%3)
        sign(o,-2.947,.801,z+.324,.403,.147,(640+192*(name%2),480+64*(name//2),832+192*(name%2),544+64*(name//2)),notice)
        o.box((-2.947,.807,z+.191),(.438,.188,.263),walnut)

def streetwall(o,k,lod,x,z,h):
    lite=lod!=0
    wall=[charred,ironwood,timber2,clay,white,bleached,ironwood][k]
    sash=[old,timber,iron,iron,old,old,ironwood][k]
    pane=[glass,cold,night,clear,glass,cold,night][k]
    if k in [3,4]:
        o.box((0,h*.5,z),(2*x,h,.139),wall)
        slats(o,0,.583,z+.083,2*x,1.031,lite,k+9,17)
    else:
        slats(o,0,h*.5,z,2*x,h,lite,914+k,43 if k==5 else -13 if k==0 else 13)
    o.box((0,.134,z+.08),(2*x,.178,.242),granite)
    o.box((0,h-.234,z+.126),(2*x,.184,.237),old)
    for s in [-1,1]:
        o.box((s*(x-.133),.5*h,z+.069),(.196,h,.177),sash)
    left=k in (0,3,6)
    shift=-1 if left else 1
    center=1.497*shift
    w=[2.849,2.136,2.737,2.249,1.987,2.234,2.023][k]
    o.box((center,.038,z+.392),(w+.348,.131,.935),granite)
    if k==5:
        slats(o,center,1.243,z+.184,w,2.197,lite,32,37)
        o.box((center,1.095,z+.32),(.086,2.136,.122),old)
        for s in [-1,1]:
            o.box((center+s*.114,1.167,z+.339),(.041,.357,.107),iron)
    else:panel(o,center,1.304,z+.149,w,2.212,lite,pane,sash,k not in (1,3))
    if k in [1,3,5]:
        if k==1:
            panel(o,-1.584,1.617,z+.088,2.461,1.322,lite,cold,ironwood,False)
            if lod<2:blind(o,-1.58,1.823,z+.359,2.672,1.16,lite)
        elif k==3:
            panel(o,1.604,1.781,z+.133,1.883,.873,lite,night,old)
        else:
            panel(o,-1.594,1.698,z+.066,1.938,.911,lite,glass,timber,False)
            if not lite:
                for a in [-1,1]:
                    slats(o,-1.591+a*1.318,1.668,z+.186,.616,1.052,False,914,38)
    elif k!=6:
        panel(o,-1.537*shift,1.589,z+.163,2.596,1.433,lite,pane,sash,k!=2)
        if k in (0,4) and lod<2:
            fence(o,-1.539*shift,.716,z+.389,2.778,.721,sash,lite)
    if k==3:
        o.box((0,2.926,z+.091),(2*x,.257,.252),old)
        for s in [-1,1]:
            panel(o,s*1.539,3.724,z+.142,2.85,.977,lite,cold,ironwood,False)
            if lod<2:
                for i in range(12):
                    o.box((s*1.539+.231*(i-5.5),3.727,z+.319),(.042,1.034,.059),old)
                o.box((s*1.54,3.185,z+.252),(2.916,.107,.359),old)
        if lod<2:awning(o,0,3.052,z+.097,6.794,.626,ridge,lite,True)
    if lod==2:return
    if k in (0,2,4):
        awning(o,0,2.829,z+.142,6.766,1.073,tile if k!=2 else blue,lite)
    elif k not in [3,5]:
        awning(o,center,2.697,z+.214,w+.448,.889,slate if k!=1 else blue,lite,True)
    if k==5 or k==6:
        o.box((0,.423,z+.082),(.154,.746,.233),old)
        o.box((0,1.919,z+.146),(.181,2.481,.148),sash)
    if k in (4,6):lightbox(o,-.208 if k==4 else .106,1.883,z+.491,lite)
    if k==3 or k==4:
        o.box((1.286,2.668,z+.079),(2.422,.196,.192),sash)
    if lite:return
    for s in [-1,1]:
        if k==5 or s*shift<0:
            rainpipe(o,s*(x-.195),z+.243,2.809 if k in (0,2,4) else h-.208,1.026 if k in (0,2,4) else .312,grey)
        o.box((s*(x-.182),.283,z+.151),(.249,.356,.197),iron)
    # Low concrete lip and dark drainage slots. The delivery van draws
    # up under the outermost tiles on the street side.
    o.box((center,.069,z+.922),(w+.562,.091,.241),sandstone)
    for j in range(max(2,round(w/.119))):
        o.box((center-w*.5+.071+j*.119,.121,z+.941),(.064,.018,.091),iron)
    if k in (1,3,5):
        letterbox(o,center-shift*(w*.5+.254),z+.314,k)
    if k in (2,4,6):power(o,-shift*(x-.664),z+.196,-shift)
    if k in (0,2,6):
        condenser(o,-shift*1.747,.487,z+.394)
        for u in [-.33,.33]:
            o.box((-shift*1.747+u,.139,z+.379),(.132,.139,.492),sandstone)
    if k!=4 and k!=6:
        lantern(o,center-shift*(w*.5+.148),2.029,z+.367,.873)
    # Side clips and cap screws break up the strips under the eaves.
    for j in range(11):
        u=(j-5)*.601
        o.box((u,h-.167,z+.186),(.113,.133,.522),old)
        o.rod((u,h-.174,z+.441),(u,h-.174,z+.459),.027,pewter,6)

def boathouse(k,lod):
    o=Model()
    w=6.977
    z=5.692;x=w*.5
    h=[3.159,3.807,3.323,4.744,3.537,3.091,3.665][k]
    rise=[1.832,1.934,1.891,1.719,2.107,1.437,2.113][k]
    roof=[tile,slate,mat('486172',.442,.128,20),ridge,tile,
          mat('674c3b',.525,.137,20),mat('324645',.521,.214,20)][k]
    lite=lod!=0
    # The central volume stops just inside the sill. Offset each layer
    # of fascia and siding to avoid coplanar seams in rear-view mirrors.
    o.box((0,h*.5,-.061),(w-.174,h-.11,2*z-.239),dark)
    lower(o,k,lod,x,z)
    waterfront(o,k,lod,x,z,h)
    start=len(o.v)
    streetwall(o,k,lod,x,z,h)
    move(o,start,a=pi)
    for s in [-1,1]:
        a=len(o.v)
        if not lite:
            slats(o,0,h*.5,0,2*z,h,False,k*41+s,19 if k!=2 else -9)
            for j in [-1,0,1]:
                u=j*3.663
                o.box((u,h*.5,.074),(.137,h,.083),old)
            for j in [-1,1]:
                panel(o,j*1.774,1.831,.077,1.704,1.081,True,cold,old,False)
        else:o.box((0,h*.5,0),(2*z,h,.119),[walnut,timber2,charred,ironwood][k%4])
        move(o,a,s*x,0,0,s*pi*.5)
    if lod==2:gable(o,8.012,12.672,h,rise,roof)
    else:
        kawara(o,8.012,12.672,h,rise,roof,lite,1)
        if not lite:
            for side in [1,-1]:
                o.box((0,h+.133,z*side),(7.036,.163,.232),timber)
                for j in [-1,1]:
                    o.box((j*2.426,h+.066,(z+.278)*side),(.224,.219,1.024),old)
            # Roof access walkboard, ridge vent and TV antenna.
            if k in (1,3,4,5):
                side=1 if k%2 else -1
                y=h+rise
                o.box((.691*side,y-.238,.316),(.619,.271,.82),granite)
                o.rod((.681*side,y-.371,.351),(.681*side,y+1.946,.351),.034,pewter,8)
                o.rod((.681*side,y+1.739,-.369),(.681*side,y+1.739,1.37),.025,ali,7)
                for j in range(9):
                    width=.374+j*.026
                    v=-.309+j*.201
                    o.rod((.681*side-width,y+1.747,v),(.681*side+width,y+1.747,v),.012,ali,5)
                for t in [-1,1]:
                    o.rod((.681*side,y+.728,.351),(.24*side,y+.026,.354+t*1.607),.008,iron,5)
            if k in (0,3,6):
                for j in range(5):
                    o.box((.394,h+rise-.271,2.736+j*.587),(1.847,.063,.517),iron,(0,0,-.394))
    return o

def models():
    for lod,end in enumerate(['','_lite','_far']):
        for i in range(7):yield 'funaya'+str(i)+end,boathouse(i,lod)
