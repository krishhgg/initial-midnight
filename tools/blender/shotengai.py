"""Mizuno's independent shops. Storefronts face +Z and stand on a 15 cm kerb."""
from random import Random
from math import pi,sin,cos,sqrt
from mesh import Model,mat,tau
from sakae import Front,condenser,aerial,roof
from village import cedar,aged,beam,plinth,trim,tin,steel,alum,silver,iron,glass,shadow,plaster

floors=(1,3,1,1,2,1,3,4,1,4,0,2,2,5,2,1)
def eave(i):
    return 3.62+floors[i]*3.115 if i!=10 else 5.34

varnish=mat('7e4826',.479,.056,18)
warm=mat('ffcf74',.276,.04,21,2.212)
frost=mat('e4f7ff',.275,.053,21,2.378)
gold=mat('c69354',.294,.689)
glaze=mat('92a7b1',.147,.366,33)
porcelain=mat('e6e3d7',.448,.07)
charcoal=mat('262827',.457,.372)
clay=mat('635e58',.571,.138,20)
corrugated=mat('c6c6c0',.551,.313,146)
roofTile=mat('484751',.523,.214,144)
mica=mat('243947',.153,.462,110)
wood=mat('765336',.655,.054,145)
stain=mat('4e3229',.589,.078,145)
brick=mat('ac6451',.746,.013,238)
front=(0,0,1)
neons=['ced7ff','4bffff','ffc179','ffc870','d7f046','fed089','fa552c','ff3f77',
       'e8c879','ffd11b','ff6425','fff1bd','ffbe71','4afdb3','b2defe','ff9337']
paint=['242d56','14748c','21455a','202f55','135849','305349','ae2d17','472137',
       '244230','15346b','1e2935','d54323','774830','146c56','214059','a53816']
paints=[mat(v,.454,.29,19) for v in paint]
leds=[mat(v,.19,.13,21,2.4) for v in neons]
walls=[
    mat('e6d7b9',.77,.025,17),mat('d6dbd7',.453,.122,237),mat('c0b6a7',.81,.012,17),
    mat('b67453',.825,.026,238),mat('69796a',.58,.19,19),mat('d4c6aa',.753,.073,17),
    mat('ccad8d',.486,.17,237),mat('443b46',.376,.371,19),mat('e4d5b7',.863,0,17),
    mat('898579',.691,.093,142),mat('85929a',.407,.49,19),mat('ded8ce',.588,.086,237),
    mat('8a5142',.831,.012,238),mat('bbcbc5',.461,.167,237),mat('b6b8b1',.722,.081,142),
    mat('68453a',.76,0,145)
]
field={
    'fascia':(3,2,416,76),'blade':(426,2,42,124),'crest':(474,2,36,36),
    'poster':(474,44,36,82),'notice':(3,85,250,40),'hours':(261,85,157,40)
}
def uv(i,face):
    x,y,w,h=field[face]
    x+=i%2*512
    y+=(i//2)*128
    return [((x+u*w)/1024,(y+v*h)/1024) for u,v in [(0,1),(1,1),(1,0),(0,0)]]

def printwork(o,i,face,x,y,z,w,h,g=.23,side=0):
    art=mat('fffdfa',.403,.07,234,g)
    if side:
        pts=[(x,y+h*v,z-side*w*u) for u,v in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]]
        o.panel(pts,art,(side,0,0),uv(i,face))
    else:
        o.panel([(x+w*u,y+h*v,z) for u,v in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]],art,front,uv(i,face))

def fascia(o,i,x,y,z,w,h,g=.61,face='fascia',rim=charcoal):
    o.box((x,y,z-.101),(w+.079,h+.081,.195),rim)
    printwork(o,i,face,x,y,z,w,h,g)
    if o.tier==0:
        for side in (-1,1):
            o.box((x,y+side*(h*.5+.031),z-.006),(w+.093,.025,.071),gold if i in (3,5,7,12) else silver)
        for dx in (-.48,.48):
            for dy in (-.42,.42):
                o.rod((x+w*dx,y+h*dy,z+.002),(x+w*dx,y+h*dy,z+.011),.0135,iron,7)

def blade(o,i,x,y,z,w,h,g=1.15):
    rim=aged if i in (0,2,8,12,15) else paints[i]
    o.box((x,y,z),(.248,h+.106,w+.117),rim)
    for s in (-1,1):
        printwork(o,i,'blade',x+s*.126,y,z,w,h,g,s)
        if o.tier>1:continue
        o.box((x,y+s*h*.36,(z+4.51)*.5),(.124,.097,z-4.51),steel)
        o.box((x,y+s*h*.36,4.689),(.261,.314,.091),tin)
        o.box((x+s*.121,y,z+w*.5+.03),(.031,h+.097,.039),gold if i in (0,8,12) else leds[i])
    if o.tier==0:
        o.pipe([(x,y+h*.41,z-.214),(x,y+h*.324,z-.37),(x,y+h*.297,4.896),(x,y+h*.377,4.676)],.019,charcoal,5)
        for s in (-1,1):
            o.box((x,y+s*(h*.5+.043),z),(.304,.056,w+.154),silver)

def unit(o,x,y,z,w,d,h):
    o.box((x,y+h*.5,z),(w,h,d),tin)
    if o.tier==2:return
    o.box((x,y+.053,z),(w+.113,.107,d+.132),steel)
    for s in (-1,1):
        o.box((x+w*.5*s,y+h*.544,z),(.027,h*.69,d*.844),charcoal)
        if not o.tier:
            for j in range(6):o.box((x+(w*.5+.025)*s,y+h*(.223+.127*j),z),(.048,h*.061,d*.89),alum)
    for j in (-1,1):
        p=(x,y+h+.024,z+j*d*.226)
        r=min(w*.335,d*.212)
        o.rod((p[0],p[1]-.028,p[2]),p,r,trim,10 if o.tier else 19)
        if not o.tier:
            o.rod(p,(p[0],p[1]+.062,p[2]),r*.23,tin,9)
            for k in range(8):
                a=k*tau/8
                o.rod(p,(p[0]+r*cos(a),p[1]+.061,p[2]+r*sin(a)),.012,alum,5)

def service(o,i):
    height=eave(i)
    west,east=Front(o,3,5.104,o.tier),Front(o,1,5.104,o.tier)
    rear=Front(o,2,4.937,o.tier)
    for f in (west,east,rear):
        for k in range(floors[i]):
            y=3.62+3.115*k
            if o.tier==2 and f is not rear:continue
            n=4 if f is rear else 2
            for j in range(n):
                x=(j-(n-1)*.5)*(2.315 if n==4 else 4.664)
                if o.tier:
                    f.pane(x,y+1.514,.034,1.473,1.289,(j*37+k*51+i*11)%149,(j*5+k+i+f.side)%4==0)
                else:
                    f.window(x,y+1.514,1.473,1.289,j*258+k*11+i*7+f.side*31,False,False)
            if f is rear and o.tier==0:condenser(f,2.886 if k%2 else -3.127,y+.447,i+k)
        if o.tier==0 and f is not rear:
            for x in (-4.25,4.182):
                f.rod((x,.14,.127),(x,height-.071,.127),.053,steel,8)
                for j in range(1,int(height),2):f.box(x,j,.099,.153,.043,.183,tin)
            f.box(1.413,1.402,.146,.81,1.043,.297,steel)
            for y in (1.041,1.247,1.453):
                f.box(1.413,y,.309,.64,.041,.053,iron)
            for x in (.79,1.141,1.639):f.rod((x,.126,.126),(x,1.133,.126),.021,tin)
    if not o.tier:
        rear.box(.454,1.235,.037,1.318,2.266,.086,trim)
        rear.box(.454,1.236,.09,1.207,2.183,.035,tin)
        rear.rod((.877,.921,.172),(.877,1.224,.172),.016,alum)
        for j in range(2):condenser(rear,-2.487,1.031+.93*j,i+j)

def terrace(o,i):
    y=eave(i)
    o.box((0,y,-.116),(10.366,.196,9.761),plinth)
    if o.tier==2:return
    for s in (-1,1):
        o.box((s*5.061,y+.251,-.112),(.17,.45,9.703),walls[i])
        o.box((0,y+.251,-.109+s*4.76),(10.184,.45,.172),walls[i])
        o.box((0,y+.498,-.109+s*4.76),(10.33,.061,.243),tin)
    o.box((3.213,y+1.123,-2.746),(2.773,2.196,3.665),walls[i])
    o.box((3.213,y+2.228,-2.746),(3.143,.144,3.956),iron)
    o.box((2.969,y+1.143,-.886),(1.145,2.081,.088),steel)
    if i%3!=1:unit(o,-2.648,y+.09,-1.123,1.74,3.716,1.122)
    if i%2:
        o.rod((-2.316,y+.088,2.413),(-2.316,y+2.218,2.413),1.059,alum,16)
        o.rod((-2.316,y+2.218,2.413),(-2.316,y+2.622,2.413),1.063,tin,16,.084)
        for h in (.69,1.08,1.866):
            o.rod((-2.316,y+h,2.413),(-2.316,y+h+.054,2.413),1.091,silver,16)
    if o.tier:return
    aerial(o,3.114,y+2.313,-2.725)
    for s in (-1,1):
        o.rod((3.135+s*.221,y+.079,4.33),(3.135+s*.221,y+.81,4.33),.052,steel)
        o.pipe([(3.135+s*.221,y+.826,4.33),(3.135+s*.221,y+.858,3.752),
            (3.135+s*.221,y+1.341,3.113),(3.135+s*.221,y+1.58,2.164)],.041,silver,6)
    o.rod((3.135,y+1.536,2.311),(3.135,y+3.36,2.311),.033,charcoal,9)
    for j in (-1,1):o.rod((3.135,y+3.35,2.311),(3.135+j*.637,y+4.363,2.311),.017,alum,6)

def gallery(o,x,y,w,d,railing,wall):
    o.box((x,y+.144,4.614+d*.5),(w,.176,d+.104),wall)
    o.box((x,y+1.244,4.59+d),(w-.076,.065,.083),railing)
    if o.tier>1:return
    for s in (-1,1):
        o.box((x+(w*.5-.057)*s,y+1.243,4.59+d*.5),(.069,.062,d),railing)
        o.box((x+(w*.5-.057)*s,y+.71,4.59+d),(.076,1.06,.073),railing)
    if o.tier:return
    count=int(w/.236)
    for j in range(1,count):
        u=x+w*(j/count-.5)
        o.box((u,y+.716,4.593+d),(.031,1.051,.034),railing)
    o.box((x,y+.314,4.599+d),(w-.109,.049,.049),railing)
    for s in (-1,1):
        for k in range(1,4):
            o.box((x+(w*.5-.057)*s,y+.716,4.61+d*k*.25),(.029,1.037,.029),railing)

def round_window(o,i,x,y,w,h,arch,frame,seed):
    # A segmental arch with separate masonry voussoirs, stepped sills
    # and radial glazing bars around the fanlight.
    edge=w*.5
    n=[18,10,6][o.tier]
    f=Front(o,0,4.644,o.tier)
    f.pane(x,y+h*.5,.055,w,h,seed,seed%3!=0)
    bright=mat('997347',.294,.198,16,.514)
    def curve(t,d=.0,z=4.701):
        return (x+(edge+d)*cos(t),y+h+(arch+d)*sin(t),z)
    o.panel([curve(pi*j/n) for j in range(n+1)],bright if seed%3 else glass,front)
    for s in (-1,1):
        f.box(x+(edge+.058)*s,y+h*.5,.139,.123,h+.024,.265,frame)
    f.box(x,y-.043,.169,w+.496,.118,.379,frame)
    f.box(x,y+h,.115,w+.193,.085,.139,frame)
    for k in range(n):
        a=k*pi/n
        b=(k+1)*pi/n
        o.panel([curve(a,.149,4.863),curve(a,0,4.863),curve(b,0,4.863),curve(b,.149,4.863)],frame,front)
        if not o.tier:
            o.panel([curve(a,0,4.687),curve(b,0,4.687),curve(b,0,4.863),curve(a,0,4.863)],aged,
                (-cos(a),-sin(a),0))
            o.panel([curve(a,.149,4.65),curve(b,.149,4.65),curve(b,.149,4.863),curve(a,.149,4.863)],
                frame,(cos(a),sin(a),0))
            if k%2==0:o.rod(curve(a,.011,4.867),curve(a,.142,4.867),.009,plinth,4)
    if o.tier>1:return
    f.box(x,y+h*.5,.145,.063,h,.084,frame)
    if not o.tier:
        for m in (-1,1):
            f.box(x+edge*m*.483,y+h*.5,.112,.029,h,.056,steel)
        for j in range(1,6):
            o.rod((x,y+h,4.757),curve(j*pi/6,0,4.757),.022,stain,6)
        f.box(x,y+h*.63,.131,w,.043,.054,frame)
        f.box(x,y+h+arch+.084,.166,.249,.274,.326,frame)

def loft(o,i):
    f=Front(o,0,4.64,o.tier)
    rim=paints[i]
    top=eave(i)
    for k in range(floors[i]):
        y=3.62+k*3.115
        seed=i*47+173*k
        if i in (0,8,15):
            col=stain if i!=15 else varnish
            for side in (-1,1):
                f.box(side*4.836,y+1.546,.076,.237,3.113,.264,col)
            f.box(0,y+2.689,.118,10.13,.223,.304,col)
            f.box(0,y+.292,.129,10.17,.204,.321,col)
            n=3 if i==0 else 4 if i==15 else 2
            for j in range(n):
                x=(j-(n-1)*.5)*9.178/n
                w=8.48/n
                f.pane(x,y+1.512,.081,w,1.951,seed+7*j,(i+j)%4!=1)
                for s in (-1,1):
                    f.box(x+(w*.5+.051)*s,y+1.514,.152,.115,2.18,.178,col)
                    f.box(x,y+1.51+s*1.012,.156,w+.117,.078,.186,col)
                if o.tier==2:continue
                f.box(x,y+1.514,.154,.077,2,.106,col)
                f.box(x,y+1.933,.162,w,.062,.083,col)
                if not o.tier:
                    count=round(w/(.13 if i==0 else .09 if i==8 else .337))
                    for m in range(1,count):
                        f.box(x+(m/count-.5)*w,y+1.505,.247,.031 if i!=15 else .051,2.013,.061,col)
            if i!=0:gallery(o,0,y,9.829,.646 if i==8 else .883,aged,stain)
        elif i in (3,5,12):
            n=3 if i==5 else 4
            for j in range(n):
                round_window(o,i,(j-(n-1)*.5)*9.285/n,y+.426,(9.11/n)*.69,1.476,.679 if i==5 else .435,
                    plaster if i!=3 else porcelain,seed+j)
            for s in (-1,1):
                f.box(s*4.936,y+1.54,.083,.267,3.102,.274,rim if i==5 else plaster)
                if o.tier<2:f.box(s*4.936,y+2.753,.137,.44,.217,.38,plaster)
            f.box(0,y+2.909,.149,10.22,.201,.342,plaster)
            if not o.tier:
                f.box(0,y+2.736,.13,10.207,.054,.274,rim)
                f.box(0,y+.158,.126,10.182,.169,.324,plinth)
        elif i==2:
            f.box(0,y+1.513,.107,9.87,2.78,.134,corrugated)
            for j in (-1,1):
                f.box(2.319*j,y+1.517,.215,3.741,1.671,.147,aged)
                f.pane(2.319*j,y+1.517,.291,3.654,1.524,seed+j,j<0)
                if not o.tier:
                    for a in range(-2,3):f.box(2.319*j+a*.611,y+1.516,.314,.046,1.577,.086,alum)
        elif i==7:
            f.box(0,y+1.59,.111,9.961,3.073,.152,iron)
            f.pane(0,y+1.581,.201,9.769,2.644,seed,k%2==0)
            for j in range(-4,5):
                u=j*1.119
                f.box(u,y+1.59,.32,.147,3.112,.297,charcoal)
                if o.tier<2 and (j+k*2)%3==0:f.box(u,y+1.59,.478,.053,3.112,.019,leds[i])
            f.box(0,y+.216,.308,10.164,.223,.372,rim)
        elif i in (1,6,11,14):
            w=3.767 if i in (1,6) else 2.561
            n=2 if w>3 else 3
            for j in range(n):
                x=(j-(n-1)/2)*(9.533/n)
                if o.tier:f.pane(x,y+1.423,.067,w,2.223,seed+11*j,(j+k+i)%3==0)
                else:f.window(x,y+1.423,w,2.223,seed+11*j,False,False)
                if i==14 or (k+j+i)%2:
                    gallery(o,x,y,w+.413,.748,tin,plinth)
                    if not o.tier and (j+k)%2==0:
                        condenser(f,x+w*.315-.228,y+.691,j+i)
                        # Laundry poles are set back inside the handrail.
                        for d in (-1,1):f.box(x+d*w*.393,y+2.411,.317,.068,.121,.667,alum)
                        f.box(x,y+2.433,.592,w*.918,.035,.035,silver)
                else:
                    f.box(x,y+.308,.169,w+.19,.184,.334,walls[i])
                    if o.tier<2:f.box(x,y+1.446,.113,.066,2.245,.137,alum)
            f.box(0,y+2.951,.094,10.341,.188,.314,tin)
        else:
            n=5 if i in (4,13) else 6
            gap=9.807/n
            f.box(0,y+1.577,.058,9.961,2.138,.109,charcoal)
            for j in range(n):
                x=(j-(n-1)*.5)*gap
                f.pane(x,y+1.577,.119,gap-.084,2.012,seed+j*3,(i+2*j+k)%4==0)
                if o.tier<2:f.box(x+gap*.5,y+1.577,.173,.069,2.139,.139,rim)
            f.box(0,y+.467,.139,10.232,.139,.31,alum)
            if o.tier<2:f.box(0,y+1.911,.177,9.861,.069,.095,tin)
            if i==13:
                for j in range(-2,3):f.box(j*1.96,y+1.551,.244,.093,3.118,.64,porcelain)
            elif i==9 and k<2:
                for j in (-1,1):f.box(4.874*j,y+1.52,.119,.309,3.112,.34,rim)
    if i==5:
        for side in (-1,1):
            f.box(side*4.873,top+.31,.158,.41,.921,.336,plinth)
            if o.tier==0:o.oval((side*4.873,top+.851,4.766),(.186,.224,.188),plaster,16,8)
        o.panel([(-3.779,top,4.786),(3.779,top,4.786),(0,top+1.585,4.786)],plaster,front)
        for s in (-1,1):
            o.box((s*1.864,top+.756,4.812),(4.155,.181,.316),rim,(0,0,-s*.395))
        o.rod((0,top+.539,4.795),(0,top+.539,4.896),.493,rim,24)
        printwork(o,i,'crest',0,top+.539,4.899,.585,.585,.29)
    if i in (0,2,3,8,15):
        pitch={0:2.143,2:1.17,3:2.372,8:1.41,15:2.74}[i]
        roof(o,o.tier,i,0,-.123,10.12,9.544,top,pitch,.258 if i in (3,8) else 0,
            roofTile if i in (0,8) else paints[i],walls[i],swapped=i in (0,15))
    else:terrace(o,i)

doors=(0,-2.52,0,2.694,-2.544,0,-1.852,3.259,-1.437,2.492,3.48,-.674,1.451,0,2.84,-2.664)
def casework(o,i):
    wall=walls[i]
    high=eave(i)
    closed=i not in (2,4,10)
    back=.094 if i!=10 else -3.731
    jamb=paints[i] if i in (3,4,5,6,8,9,14) else aged if i in (0,2,12,15) else charcoal if i==7 else alum
    # The core remains solid behind the shop floor at every viewing range.
    o.box((0,high*.5,(back-4.937)*.5),(10.208,high,back+4.937),wall)
    if i!=10:o.box((0,(high+3.576)/2,(4.64+back)*.5),(10.208,high-3.576,4.64-back),wall)
    o.box((0,.043,(4.877+back)*.5),(10.211,.248,4.877-back),plinth)
    o.box((0,.174,(4.785+back)*.5),(9.83,.027,4.785-back),mat('907c67' if i in (0,3,7,12,15) else 'afada3',.492,.06,237))
    cap=5.278 if i==10 else 3.451
    o.box((0,cap,(4.658+back)*.5),(10.208,.267,4.658-back),wall)
    for s in (-1,1):
        o.box((s*4.94,cap*.5,(4.64+back)*.5),(.328,cap,4.64-back),wall)
        o.box((s*4.909,cap*.5,4.682),(.398,cap,.22),jamb)
        if o.tier<2:
            o.box((s*4.901,.338,4.7),(.467,.346,.226),plinth)
            o.box((s*5.014,cap*.5,4.805),(.062,cap,.048),silver if i not in (0,2,8,15) else cedar)
    if i==10:return
    # The transom ties the curtain wall and the signboard back into the slab.
    o.box((0,3.081,4.596),(9.864,.639,.201),jamb)
    o.box((0,2.824,4.757),(10.167,.113,.395),jamb)
    if not closed:
        for x in (-2.72,2.72):
            o.box((x,1.495,4.482),(.127,2.712,.138),jamb)
        return
    center=doors[i]
    w=1.995 if i in (0,5,11,13) else 1.694
    for s in (-1,1):
        inner=center+s*w*.5
        outer=s*4.793
        width=abs(outer-inner)
        n=max(1,round(width/(1.255 if i in (0,8,12) else 1.844)))
        sill=.433 if i in (3,5,8,12,14,15) else .238
        o.box(((inner+outer)*.5,sill*.5,4.517),(width,sill,.284),wall)
        for j in range(n):
            a=inner+(outer-inner)*j/n
            b=inner+(outer-inner)*(j+1)/n
            x=(a+b)*.5
            o.box((a,1.493,4.526),(.128 if not j else .081,2.661,.187),jamb)
            if o.tier<2:
                o.box((a+.024,1.493,4.621),(.016,2.624,.019),gold if i in (3,5,7,12) else silver)
                o.box((x,sill,4.576),(width/n,.092,.346),jamb)
                o.box((x,2.335 if i in (0,3,8,12,15) else 2.512,4.557),(width/n,.049,.104),jamb)
            if o.tier:
                Front(o,0,4.48,o.tier).pane(x,(2.831+sill)*.5,0,width/n,2.831-sill,i*13+j+31*s,True)
            else:
                Front(o,0,4.494,0).panel(x,(2.818+sill)*.5,0,width/n,2.818-sill,glaze)
                if i in (0,8):
                    for k in range(7):
                        o.box((x+(k-3)*.142,1.561,4.676),(.036,2.291,.066),cedar)
                if i in (3,5,12,15):
                    for k in (-1,1):o.box((x+k*width/n/6,1.558,4.565),(.028,2.396,.039),jamb)
        # The two sliding leaves are on separate rails.
        x=center+s*w*.25
        z=4.451+.052*s
        rail=plinth if i in (1,9,11,13) else jamb
        if not o.tier:
            for y,h in ((.252,.131),(.956,.063),(2.376,.087)):
                o.box((x,y,z),(w*.5,h,.083),rail)
            for a in (-1,1):o.box((x+(w*.25-.033)*a,1.323,z),(.067,2.229,.084),rail)
            for y in (.933,1.434):
                o.rod((center+s*.129,y,z+.023),(center+s*.129,y,z+.144),.018,gold if i in (5,12) else silver,8)
            o.rod((center+s*.129,.918,z+.144),(center+s*.129,1.449,z+.144),.024,gold if i in (5,12) else silver,9)
            Front(o,0,z,0).panel(x,1.487,0,w*.5,2.598,glaze)
            printwork(o,i,'crest',x,1.621,z+.01,.234,.234,.131)
        else:
            Front(o,0,z,o.tier).pane(x,1.492,0,w*.5,2.615,76+i,True)
            if s>0:o.box((center,1.467,4.514),(.052,2.541,.083),rail)
    o.box((center,2.492,4.509),(w,.141,.237),jamb)
    if o.tier==0:
        printwork(o,i,'hours',center,2.662,4.549,w*.633,.211,.216)
        o.box((center,.212,4.596),(w+.076,.044,.475),iron)
        for b in range(7):o.box((center,.236,4.483+.046*b),(w,.009,.016),alum)
        if i in (1,9,11,13):
            o.box((center,2.473,4.658),(.189,.073,.061),trim)
            o.oval((center,2.474,4.696),(.056,.018,.018),mica,10,4)

def canopy(o,i,y,reach=1.43):
    w=9.728
    color=paints[i]
    accent=mat('b54135' if i==3 else 'ede0bb' if i!=6 else 'f9cb76',.755,.019,239)
    base=mat('f1e8cf' if i==3 else paint[i],.757,.026,239)
    rib=aged if i==12 else steel
    cuts=[12,6,4][o.tier]
    n=27 if i==3 else 19 if i==12 else 21
    def curve(x,t):
        a=t*pi*.5
        return (x,y-.633*(1-cos(a)),4.595+reach*sin(a))
    def surface(a,b):
        return [[curve(x,j/cuts) for x in (a,b)] for j in range(cuts+1)]
    for k in range(n):
        x=(k/n-.5)*w
        right=x+w/n
        m=accent if ((k%2==0) if i==3 else (k%6 in (2,3))) else base
        o.patch(surface(x,right),m,normal=lambda a,b:(0,cos(pi*(a+.5)/(2*cuts)),sin(pi*(a+.5)/(2*cuts))))
        if o.tier==2:continue
        top=y-.63
        z=4.601+reach
        hem=[(x+(right-x)*k/6,top-.127-.064*sin(k*pi/6),z) for k in range(7)]
        o.panel([(x,top,z),*hem,(right,top,z)],m,front)
        if o.tier==0:
            o.pipe(hem,.012,porcelain,4)
            o.pipe([curve(x,j/cuts) for j in range(cuts+1)],.007,base,4)
    if o.tier<2:
        o.box((0,y-.648,4.526+reach),(w+.047,.059,.069),rib)
        for side in (-1,1):
            x=(w*.5-.082)*side
            o.rod((x,y-.634,4.57+reach),(x,y-.626,4.551),.034,rib,7)
            o.rod((x,y-.634,4.497+reach),(x,y-.896,4.55),.032,rib,7)

def noren(o,i,x,y,z,w,h,count):
    dye=mat('1f3555' if i==2 else paint[i],.781,.04,239)
    for k in range(count):
        center=x+((k+.5)/count-.5)*w
        width=w/count-.027
        n=9 if not o.tier else 3
        def point(u,v):
            return (center+width*(u-.5),y-h*v+.026*sin((u+.23*k)*tau)*v,z+v*(.05+.043*cos((2.1*u+.32*k)*tau)))
        o.patch([[point(j/n,r/3) for j in range(n+1)] for r in range(4)],dye,front)
        if o.tier==0:
            for dx in (-.328,.328):o.box((center+dx*width,y+.037,z),(.113,.102,.042),dye)
        if k%2==0 or count==2:
            printwork(o,i,'crest',center,y-.534*h,z+.092,min(width,h)*.635,min(width,h)*.635,.151)
    o.rod((x-w*.5-.186,y+.073,z),(x+w*.5+.186,y+.073,z),.029,varnish,7)
    for s in (-1,1):
        o.rod((x+s*(w*.5+.119),y+.087,z),(x+s*(w*.5+.119),y+.218,4.524),.025,charcoal,6)

def bath(o):
    # A stepped profile on the ridge cap, flared eaves and a brick flue.
    x,z=-3.047,-2.633
    o.profile((x,0,z),(0,1,0),[(.54,.771),(8.52,.56),(14.92,.451),(15.13,.493),(15.23,.493),(15.24,.374)],brick,24 if not o.tier else 12)
    for y in (9.06,11.447,13.281,15.195):
        r=.464+(15-y)*.017
        o.rod((x,y-.048,z),(x,y+.048,z),r+.039,iron,18)
    o.rod((x,15.199,z),(x,15.212,z),.371,shadow,18)
    if not o.tier:
        for j in range(15):
            y=9.353+j*.402
            u=x-.564-(15-y)*.017
            o.pipe([(u+.153,y,z-.176),(u,y,z-.176),(u,y,z+.176),(u+.153,y,z+.176)],.019,steel)
    # The lower roof has a shallow curving karahafu over the entrance.
    steps=(36,20,10)[o.tier]
    def at(t,z):
        return (t*5.274,3.554+1.13*(.5+.5*cos(abs(t)**.748*tau*.907))**3-.247*abs(t)+.136*t**4-.256*z,4.21+1.731*z)
    o.patch([[at(j*2/steps-1,k*.5) for j in range(steps+1)] for k in range(3)],clay,(0,1,0))
    outer=[at(j*2/steps-1,1) for j in range(steps+1)]
    for s in (0,-.174):
        points=[(x,y+s,z) for x,y,z in outer]
        o.pipe(points,.119 if not s else .089,stain if not s else wood,6)
    if not o.tier:
        for j in range(steps+1):
            x,y,z=outer[j]
            o.rod(at(j*2/steps-1,0),(x,y,z),.054,clay,8)
            o.rod((x,y,z),(x,y,z+.056),.092,clay,14)
            o.rod((x,y,z+.056),(x,y,z+.069),.049,tin,10)
        for s in (-1,1):
            o.box((s*3.92,1.678,4.982),(.212,3.191,.23),stain)
            o.rod((s*3.92,2.392,4.98),(s*3.92,3.129,5.748),.092,wood,7)
    o.box((0,3.246,5.716),(3.816,.173,.621),wood)
    for side in (-1,1):
        o.box((side*1.594,3.217,5.24),(.101,.184,1.251),stain)
    fascia(o,0,0,3.266,6.063,3.592,.697,.413,rim=stain)
    noren(o,0,0,2.649,5.006,3.419,1.082,4)
    blade(o,0,4.382,5.086,5.695,.903,2.257,.858)

def industrial(o):
    # The work bay is open from pavement to lift. Clerestory windows along
    # the three north-light ridges face the road.
    i=10
    blue=paints[i]
    o.box((3.543,2.767,.451),(.158,5.08,8.382),walls[i])
    o.box((3.29,2.379,4.624),(3.316,4.443,.201),corrugated)
    o.box((3.202,1.373,4.767),(1.518,2.493,.126),blue)
    o.box((3.204,1.788,4.845),(1.329,1.413,.043),glass)
    o.box((3.202,1.055,4.882),(1.419,.067,.058),tin)
    for k in range(3):
        z=-3.202+k*3.096
        o.box((0,5.992,z), (10.41,.165,3.54),blue,(-.373,0,0))
        o.box((0,5.927,z+1.534),(10.247,1.186,.121),iron)
        for j in range(-3,4):
            Front(o,0,z+1.608,o.tier).pane(j*1.418,5.917,.007,1.359,.984,j*7+32,False)
        for s in (-1,1):
            o.panel([(s*5.098,5.289,z-1.648),(s*5.098,5.289,z+1.602),(s*5.098,6.635,z+1.602)],walls[i],(s,0,0))
    o.box((0,4.638,4.821),(10.365,1.295,.526),blue)
    fascia(o,i,-1.388,4.621,5.204,6.754,1.137,.664)
    fascia(o,i,3.489,4.667,5.202,2.343,.663,.511,'hours')
    for s in (-1,1):
        o.box((0,4.624+s*.629,5.096),(10.348,.049,.072),leds[i])
    blade(o,i,4.632,5.24,5.918,.778,2.263,1.06)
    o.box((-1.497,3.689,4.571),(6.575,.611,.213),corrugated)
    for x in (-4.667,1.614):
        o.box((x,2.131,4.636),(.292,3.896,.421),blue)
        for j in range(6):o.box((x,.392+j*.223,4.854),(.279,.127,.034),mat('f4b327',.486,.21),(0,0,.242))
    if not o.tier:
        o.rod((3.675,1.372,4.909),(3.675,.97,4.909),.019,silver)
        for x in (-2.993,.152):
            o.box((x,3.798,4.973),(2.731,.138,.184),alum)
            o.box((x,3.725,4.974),(2.611,.041,.127),frost)
        for x in (-4.47,1.404):
            o.box((x,1.812,4.573),(.059,3.279,.149),tin)
        printwork(o,i,'notice',3.181,2.971,4.745,2.376,.434,.231)

def record(o):
    # A vinyl record hangs in front of the fins above the stair.
    x,y,z=-1.223,7.436,5.414
    n=(64,36,22)[o.tier]
    o.rod((x,y,4.731),(x,y,z),2.374,mat('161522',.239,.38),n)
    for r,m,off in [(2.364,leds[7],.018),(2.297,shadow,.031),(.853,paints[7],.044),(.699,leds[7],.057),(.136,shadow,.07)]:
        o.rod((x,y,z+off-.014),(x,y,z+off),r,m,n)
    if o.tier==2:return
    for edge in (.46,3.501):
        for k in range(3):
            r=1.483+k*.238
            o.pipe([(x+cos(a)*r,y+sin(a)*r,z+.067) for a in [edge+j*.055 for j in range(19)]],.032,
                warm if k==2 else leds[7],5)
    if o.tier:return
    for j in range(8):
        r=.981+.149*j
        o.pipe([(x+cos(j*tau/71)*r,y+sin(j*tau/71)*r,z+.038) for j in range(72)],.008,tin,3)
    o.pipe([(x+1.286,y+2.247,z+.173),(x+1.778,y+1.876,z+.173),(x+1.624,y+.324,z+.173),
        (x+.986,y-.262,z+.173)],.058,gold,9)
    o.box((x+1.002,y-.264,z+.17),(.424,.241,.229),gold,(0,0,.743))

def barber(o):
    x,y,z=-4.156,1.879,5.091
    for sign in (-1,1):
        o.box((x,y+sign*.739,4.753),(.077,.071,.736),iron)
        o.rod((x,y+sign*.794,z),(x,y+sign*.626,z),.206,silver,18)
        o.oval((x,y+sign*.794,z),(.183,.163,.183),frost,12,5)
    o.rod((x,y-.65,z),(x,y+.65,z),.166,mat('fffffd',.181,.097,236,1.031),20)

def street(o,i):
    if i==0:
        bath(o)
        return
    if i==10:
        industrial(o)
        return
    rim=paints[i]
    x,y,z,w,h,g={
        1:(-.424,3.197,5.102,8.326,1.086,.832),2:(.493,3.246,4.965,6.992,.93,.342),
        3:(0,3.917,5.193,5.881,.911,.432),4:(-.827,3.187,5.023,7.911,1.133,.655),
        5:(0,3.291,4.963,7.211,1.044,.367),6:(.137,4.136,5.602,8.791,1.142,.784),
        7:(.287,3.557,5.382,8.489,1.331,.897),8:(-.735,2.996,5.146,5.386,.848,.449),
        9:(-.426,3.407,5.087,8.862,1.489,.913),11:(0,3.164,4.986,7.091,1.121,.826),
        12:(0,3.859,5.169,6.547,1.004,.377),13:(0,3.306,5.383,7.218,1.149,.805),
        14:(.195,3.201,5.073,6.224,.93,.528),15:(.211,3.243,5.271,6.438,1.043,.516)
    }[i]
    if i in (1,4,6,9,11,13):
        span=10.233
        o.box((0,y,z-.375),(span,h+.192,.36),porcelain if i in (11,13) else rim)
        for s in (-1,1):
            o.box((0,y+s*(h*.5+.096),z-.217),(span,.088,.13),leds[i])
    if i==6:
        for dx in (-3.978,-1.421,1.421,3.978):
            o.box((dx,4.086,5.017),(.094,.259,.818),steel)
    if i in (3,6,12):canopy(o,i,3.339,1.339 if i==3 else 1.205)
    if i==2:noren(o,i,.007,2.774,4.934,9.369,.69,9)
    if i==7:record(o)
    if i==8:
        noren(o,i,doors[i],2.467,4.859,2.389,.693,3)
        o.box((0,3.76,4.975),(10.522,.18,1.815),clay,(.308,0,0))
        for side in (-1,1):o.box((side*4.71,1.842,4.933),(.151,3.443,.221),stain)
    if i==14:barber(o)
    if i==15:
        for s in (-1,1):
            o.box((s*4.286,1.825,5.026),(.277,3.337,.291),stain)
            o.rod((s*4.286,2.147,5.074),(s*3.412,3.484,5.163),.086,wood,6)
    fascia(o,i,x,y,z,w,h,g,rim=gold if i==5 else stain if i in (8,12,15) else rim)
    if i not in (3,5,11,14):
        index=[0,1,-1,0,1,0,-1,1,1,1,0,0,1,-1,0,-1][i]
        blade(o,i,index*4.511,[0,5.808,4.395,0,5.568,0,6.493,7.329,4.837,6.632,0,0,5.956,5.763,0,5.034][i],
            5.721,1.147 if i in (7,9,13) else .971,4.514 if i==7 else 3.458 if i in (6,9,13) else 2.531,
            .848 if i in (2,8,12,15) else 1.164)
    if i==11:
        for s in (-1,1):
            x=4.31*s
            printwork(o,i,'crest',x,3.163,4.818,.881,.881,.86)
            for j in range(3):o.box((s*3.05,2.563+.057*j,4.605),(3.201,.029,.259),warm if j==1 else leds[i])
    if i in (3,5,14):
        x=4.441 if i==14 else -4.196
        o.rod((x,4.514,4.606),(x,4.514,5.958),.047,iron)
        for s in (-1,1):
            o.rod((x,3.96,5.471+.314*s),(x,4.611,5.471+.314*s),.021,iron)
        o.rod((x-.09,4.065,5.458),(x+.09,4.065,5.458),.544,rim,24)
        for s in (-1,1):printwork(o,i,'crest',x+s*.094,4.065,5.458,.713,.713,.883,s)
    if o.tier:return
    col=warm if i in (2,3,5,7,8,12,14,15) else frost
    for j in range(4):
        dx=(j-1.5)*w*.215+x
        o.rod((dx,y+h*.39,z-.144),(dx,y+h*.711,z+.342),.028,iron,6)
        o.rod((dx,y+h*.714,z+.341),(dx,y+h*.512,z+.256),.058,steel,10,.127)
        o.rod((dx,y+h*.513,z+.257),(dx,y+h*.491,z+.248),.104,col,10)
    u=-4.451 if doors[i]>0 else 4.507
    if i not in (2,4,8):
        fascia(o,i,u,1.776,4.817,.433,.959,.261,'poster',tin)
    if i in (4,9,13,15):fascia(o,i,-u,1.981,4.868,.57,1.231,.338,'poster',rim)
    if i in (2,3,5,8,12):
        for s in (-1,1):
            x=s*3.719
            o.rod((x,2.842,4.636),(x,2.677,4.963),.029,gold,8)
            o.rod((x,2.643,4.978),(x,2.494,4.978),.143,stain,10,.118)
            o.oval((x,2.398,4.978),(.124,.179,.124),warm,11,8)

def building(i,tier):
    o=Model()
    o.tier=tier
    casework(o,i)
    service(o,i)
    if i!=10:loft(o,i)
    street(o,i)
    return o

def models():
    for i in range(16):
        for t,suffix in enumerate(('', '_lite','_far')):
            yield 'shopMizu'+str(i)+suffix,building(i,t)

def signboard(i):
    o=Model()
    case=stain if i in (0,2,3,5,8,12,15) else paints[i]
    for side in (-1,1):
        for edge in (-1,1):
            o.rod((edge*.369,.036,side*.305),(edge*.369,1.316,0),.03,case,7)
            o.rod((edge*.361,.027,side*.303),(edge*.361,.097,side*.289),.036,iron,7)
        o.box((0,.746,side*.131),(.695,1.112,.054),case,(-side*.234,0,0))
        # Centre the business symbol on both sides, with a separate offer below it.
        def pane(y,height,w,face):
            def pos(u,v):
                yy=y+v*height
                return (side*u*w,yy,side*(.174+(.746-yy)*.238))
            o.panel([pos(-.5,-.5),pos(.5,-.5),pos(.5,.5),pos(-.5,.5)],mat('ffffff',.478,.018,234,.166),
                (0,.237,side),uv(i,face))
        pane(.936,.582,.598,'crest')
        pane(.497,.183,.633,'hours')
        pane(.307,.107,.636,'notice')
        if side==1:o.box((0,1.321,0),(.802,.057,.102),case)
        o.rod((side*.36,1.301,0),(side*.416,1.301,0),.039,gold)
        o.rod((side*.339,.508,-.19),(side*.339,.508,.19),.012,iron,6)
    return o

def banner(i):
    o=Model()
    o.rod((0,-.118,0),(0,2.976,0),.022,alum,9)
    o.rod((0,2.959,0),(.796,2.959,0),.017,porcelain,7)
    o.oval((0,2.966,0),(.047,.047,.047),paints[i],9,4)
    o.box((0,.079,0),(.413,.138,.429),plinth)
    for k in range(4):
        o.box((.048,.926+.58*k,0),(.094,.074,.032),porcelain)
        o.box((.171*k+.13,2.887,0),(.095,.154,.032),porcelain)
    for s in (-1,1):
        origin,corner,top,_=uv(i,'blade')
        def point(u,v):
            return (.083+.651*u,.731+2.11*v,s*.009+.033*sin(8*u-4*v)*u)
        def ink(u,v):
            return (origin[0]+(corner[0]-origin[0])*(u if s==1 else 1-u),origin[1]+v*(top[1]-origin[1]))
        def grid(fn):return [[fn(j/5,k/8) for j in range(6)] for k in range(9)]
        o.patch(grid(point),mat('fff6ee',.697,.006,234,.072),(0,0,s),uv=grid(ink))
    return o

def pavement():
    for i in range(16):
        yield 'tradeFlag'+str(i),banner(i)
        yield 'tradeBoard'+str(i),signboard(i)
