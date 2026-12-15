"""Shinmachi streets. A family shop occupies a single 7.8 m frontage."""
from nanko import *
from sakae import Front, aerial, condenser
from kado import tile, lantern

shop=mat("758b94",.171,.423,33)
steel=mat("37434c",.411,.575,19)
ash=mat("564237",.682,0,18)
pine=mat("986339",.618,0,18)
oxidised=mat("786351",.614,.361,19)
canvas=mat("e9dec0",.689,.031)
facings=[mat(v,.712,.047,145) for v in ("ad9885","c3b39e","e0d9cd","c2c4bf","696064","706459","d7cfae","848581","abc0c6")]
rolled=mat("878a86",.587,.477,146)
vellum=mat("f8d498",.55,.12,21,.74)
lamp=mat("ffb362",.195,.161,21,1.952)
ice=mat("d7faff",.186,.171,21,2.641)
redpaper=mat("f43918",.529,0,21,1.243)
silk=mat("f9cca6",.441,0,21,.906)
dark=mat("211f21",.627,.07)
zinc=mat("a9a397",.389,.671,19)
window=mat("475562",.243,.261,110)
globe=mat("fff1cd",.211,.15,21,1.341)
storm=mat("475957",.382,.366,19)
lotwall=mat("62707a",.674,.123,145)
tints=["ac2015","d8af21","1b2846","742432","242f32","b32016","2b1d40","9a3644",
       "006398","e7b713","891459","0a707d","273143","194b7c","ac2136","225846",
       "e15323","109359","965557","7d123e","154c77","4277b7","243a71","6e3527"]
fluors=["ff693e","fff194","ffc584","ff767f","e0d2a7","ff3817","ff6424","ff679c",
        "65dfff","ffe165","ff59b9","11fbd2","ffcea4","ddeaff","ff5b65","a8ff96",
        "ff7236","64ffae","ff8498","ff5286","6596ff","aac8ff","fff279","ffa468"]
paint=[mat(v,.54,.196,19) for v in tints]
led=[mat(v,.237,.118,21,1.886) for v in fluors]
floors=[2,3,3,4,2,2,1,3,5,6,7,5,8,4,5,3,3,4,4,9,3,2,5,2]
def letter(f,x,y,z,w,h,sheet,i,g=.54):
    if sheet==0:tex=tile(4+i%2*512,3+i//2*80,504,74)
    elif sheet==1:tex=tile(3+i%8*128,4+i//8*336,122,328)
    elif sheet==2 and i<24:tex=tile(4+i%6*170,4+i//6*224,162,216)
    elif sheet==2:tex=tile(3+i%4*256,898+(i-24)//4*64,250,60)
    else:tex=tile(4+i%4*256,4+i//4*512,248,504)
    f.panel(x,y,z,w,h,mat("fffffd",.317,.084,sheet+155,g),tex)

def sidework(f,kind,w,h,wall,trim,legacy=False):
    high=f.tier==0
    half=w*.5
    k=kind%24
    # Utility alleys remain visible from the junctions. Service doors are
    # recessed between the shutter housings and conduits to the upper floors.
    f.box(0,2.237,-.028,w-.118,4.72,.104,wall)
    f.box(0,.354,.043,w-.141,.499,.07,basalt)
    f.box(0,3.486,.047,w-.131,.158,.088,trim)
    if f.side==2:
        f.box(-half*.321,1.612,.036,w*.453,2.975,.159,steel)
        f.box(-half*.321,1.579,.124,w*.411,2.786,.039,rolled)
        f.box(-half*.321,2.997,.141,w*.46,.281,.324,trim)
        f.box(-half*.321,.223,.137,w*.434,.119,.081,iron)
        f.box(half*.548,1.311,.054,1.327,2.411,.177,steel)
        f.box(half*.548,1.311,.148,1.186,2.272,.068,zinc)
        if high:
            f.pane(half*.548,1.883,.186,.672,.686,kind+8,False)
            f.box(half*.548-.425,1.025,.242,.162,.041,.096,alloy)
            for a in (-1,1):
                f.box(half*.548+a*.412,2.72,.179,.137,.111,.401,steel)
            f.box(half*.548,2.681,.397,1.262,.132,.146,iron)
            f.box(half*.548,2.652,.482,1.112,.061,.035,stripLight)
    else:
        f.window(-half*.613,1.817,w*.235,1.512,kind+f.side,True,k%2==0)
        door=half*.014
        f.box(door,1.328,.064,1.41,2.441,.145,trim)
        f.box(door,1.294,.137,1.232,2.327,.052,steel)
        f.pane(door,1.679,.169,.914,1.142,k+7,k%4!=1)
        f.box(door,2.711,.214,1.911,.135,.436,trim)
        f.box(door,2.623,.252,1.119,.044,.105,globe)
        f.box(half*.642,1.592,.051,w*.288,1.911,.137,steel)
        sign=k if not legacy else (kind+f.side*5)%24
        if k%3:
            for n in (-1,1):letter(f,half*.642+w*.067*n,1.594,.121,w*.126,1.706,2,(sign+int(n>0))%24,.082)
        else:
            for n in (-1,1):letter(f,half*.642+w*.067*n,1.598,.121,w*.126,1.716,3,(kind+int(n>0))%8,.188)
        if high:
            f.box(door+.427,1.056,.241,.041,.414,.093,silver)
            f.box(door-.83,1.421,.157,.183,.327,.085,iron)
            for j in range(4):f.box(door-.83,1.53-.029*j,.205,.131,.012,.018,zinc)
            if k%3:
                f.box(-half*.308,1.85,.081,.391,.754,.186,zinc)
                f.rod((-half*.308,1.748,.156),(-half*.308,1.748,.212),.104,steel,10)
                for v in (-.09,.09):
                    f.rod((-half*.308+v,.045,.116),(-half*.308+v,1.49,.116),.026,iron)
        f.box(0,3.756,.096,w-.151,.492,.242,trim)
        f.box(half*.647,3.784,.229,w*.261,.118,.059,paint[k])
    if not high:return
    for s in (-1,1):
        u=s*(half-.273)
        f.rod((u,.08,.137),(u,h+.049,.137),.065,zinc,7)
        for i in range(1,round(h),3):
            f.rod((u,i,.137),(u,i+.049,.137),.081,steel,7)
    if f.side!=2 and k%2==1:
        condenser(f,half*.406,2.912,kind)
    if f.side==2:
        u=half*.88
        f.box(u,h*.5,.094,.234,h+.066,.194,steel)
        for j in range(1,int(h/.389)):
            f.box(u,.35+j*.389,.196,.453,.047,.134,alloy)
        for side in (-1,1):
            f.rod((u+.222*side,.729,.248),(u+.222*side,h+.581,.248),.043,tin)
    if h>9 and f.side!=2:
        u=half*.437*(1 if k%2 else -1)
        f.box(u,6.299,.084,1.439,2.946,.205,iron)
        letter(f,u,6.302,.192,1.386,2.84,3,(k+f.side)%8,.273)
        f.box(u,7.843,.217,1.532,.113,.488,trim)

def backlot(o,i,H,facade,trim,detail):
    for side in (1,2,3):
        sidework(Front(o,side,6.059 if side==2 else 5.662,int(not detail)),
                 i,11.212 if side==2 else 11.806,H,facings[(i+side)%len(facings)],trim,True)

def kitchen(o,i,rng):
    # Open serving counter, ceramic crocks, stacks of tableware, chairs.
    o.box((-.624,.553,2.077),(5.704,.879,.634),ash)
    o.box((-.625,1.064,2.112),(5.907,.133,1.034),pine)
    o.box((-.625,1.005,2.691),(5.908,.059,.121),bronze)
    o.box((-.624,.677,2.419),(5.616,.51,.149),dark)
    o.box((-.49,.615,.084),(5.361,.89,.857),steel)
    o.box((-.463,1.061,.094),(5.671,.053,.979),zinc)
    for x in (-2.67,-.815,1.02):
        for j in range(2):
            h=1.169+j*.106
            o.rod((x,h-.084,.256),(x,h+.063,.256),.184,iron,9,.204)
            o.rod((x,h+.063,.256),(x,h+.077,.256),.215,silver,10)
        o.box((x,1.989,-.187),(1.67,.657,.092),pine)
        for j in range(10):
            a=x-.705+.152*j
            c=rng.choice((red,glass,ceramic,copper,pine,bronze))
            y=1.657+rng.uniform(.104,.327)
            o.rod((a,1.674,-.012),(a,y,-.012),.067,c,7)
            o.rod((a,y,-.012),(a,y+.094,-.012),.028,c,6)
        o.box((x,1.641,-.087),(1.823,.071,.465),pine)
        o.rod((x,2.723,2.084),(x,3.046,2.084),.018,iron)
        o.rod((x,2.602,2.084),(x,2.788,2.084),.25,red if i%3 else dark,10,.053)
        o.rod((x,2.588,2.084),(x,2.609,2.084),.209,lamp,10)
    for j in range(6):
        x=-2.94+.92*j
        o.rod((x,.173,3.011),(x,.72,3.011),.052,iron,7)
        o.rod((x,.183,3.011),(x,.226,3.011),.219,tin,9)
        o.rod((x,.72,3.011),(x,.811,3.011),.234,paint[i],12)
        for h in (.844,.41):o.rod((x,h,2.649),(x,h,2.285),.021,bronze,6)
        o.box((x,1.143,2.398),(.54,.014,.348),canvas)
        o.rod((x,1.152,2.381),(x,1.311,2.381),.086,ceramic,10,.171)
        o.rod((x,1.311,2.381),(x,1.315,2.381),.162,mat('733f23',.199),10)
        for d in (-.017,.017):
            o.rod((x-.201,1.324,2.303+d),(x+.227,1.326,2.463+d),.009,ash,4)
        o.rod((x+.326,1.134,2.21),(x+.326,1.318,2.21),.049,ceramic,8,.067)
    if i in (1,2,4,6):
        # Small illuminated display case with sample dishes and handwritten card.
        o.box((2.861,.452,3.616),(1.153,.537,.851),steel)
        for j in range(3):
            h=.769+.444*j
            o.box((2.869,h,3.616),(1.127,.064,.868),pine)
            for u in (2.604,3.093):
                o.rod((u,h+.044,3.681),(u,h+.104,3.681),.141,ceramic,10,.196)
                for k in range(4):
                    o.oval((u+.072*sin(k*1.57),h+.126,3.681+.067*cos(k*1.57)),(.071,.063,.087),rng.choice((gold,red,leaf,vermilion)),6,4)
        for s in (-1,1):
            o.box((2.857+.536*s,1.402,3.996),(.036,1.558,.059),alloy)
        o.box((2.855,2.189,3.657),(1.163,.087,.799),lamp)

def showroom(o,i,rng):
    stock=[mat(v,.528,.112,21,.291) for v in ("d72a17","30384f","e5ebe4","efc55e","bb4947","1c8b7b","24568e","8f4238","353335")]
    if i in (10,11):
        # Sit-down arcade cabinets with lit screens and control decks.
        for k in range(4):
            x=(k-1.5)*1.559
            o.box((x,.821,2.481),(1.355,1.372,1.237),dark)
            o.box((x,1.877,2.19),(1.386,1.277,.793),paint[i],(-.102,0,0))
            o.box((x,1.906,2.621),(1.243,.852,.084),steel,(-.102,0,0))
            o.box((x,1.912,2.672),(1.107,.72,.096),led[(i+k*5)%24],(-.102,0,0))
            o.box((x,1.419,2.997),(1.397,.145,.666),paint[i])
            o.box((x,2.503,2.36),(1.432,.223,.742),led[i])
            for a in (-1,1):
                u=x+a*.314
                o.rod((u,1.472,3.051),(u,1.599,3.049),.019,zinc)
                o.oval((u,1.628,3.051),(.043,.053,.043),red,7,4)
                for j in range(3):
                    t=u+.078*j+.107
                    o.rod((t,1.473,3.032),(t,1.51,3.032),.032,stock[j])
        return
    if i in (16,18,19,22):
        for d in (-1,1):
            for j in range(2):
                x=d*(1.119+1.692*j)
                o.box((x,.661,2.453),(1.554,.946,.925),ash)
                o.box((x,1.184,2.453),(1.686,.111,.996),ceramic)
                o.box((x,1.483,2.266),(.655,.485,.12),dark)
                o.box((x,1.52,2.344),(.538,.287,.039),led[i])
                o.box((x,.541,3.449),(.569,.14,.456),paint[i])
                for side in (-1,1):
                    o.box((x+.225*side,.492,3.623),(.046,.706,.057),steel)
                    o.box((x+.225*side,.313,3.276),(.046,.361,.057),steel)
                o.box((x,.89,3.681),(.574,.421,.151),paint[i])
        return
    for s in (-1,1):
        x=s*2.097
        if i==20:
            o.box((x,.367,2.619),(2.53,.397,1.076),paint[i])
            for j in range(3):
                for l in range(2):
                    h=.984+.786*l
                    a=x+(j-1)*.807
                    o.rod((a,h,2.497),(a,h,2.862),.363,dark,18)
                    o.rod((a,h,2.865),(a,h,2.901),.266,silver,16)
                    o.rod((a,h,2.904),(a,h,2.912),.217,steel,16)
                    for n in range(3):o.box((a,h,2.931),(.367,.041,.043),zinc,(0,0,n*pi/3))
            continue
        for j in range(4):
            y=.478+j*.501
            o.box((x,y,3.296),(2.488,.066,.714),alloy)
            o.box((x,y-.044,3.636),(2.484,.091,.035),globe)
            for k in range(5):
                u=x+(k-2)*.474
                tint=rng.choice(stock)
                if i==8:
                    o.box((u,y+.25,3.364),(.421,.405,.108),tint)
                    o.rod((u,y+.25,3.427),(u,y+.25,3.449),.178,dark,12)
                    o.rod((u,y+.25,3.451),(u,y+.25,3.473),.063,rng.choice(stock),9)
                elif i==13:
                    o.oval((u,y+.102,3.372),(.198,.074,.098),tint,8,4)
                    o.oval((u+.079,y+.144,3.391),(.116,.096,.089),tint,7,4)
                    o.box((u,y+.068,3.36),(.392,.051,.184),ceramic)
                elif i in (12,14):
                    for d in (-1,1):
                        a=u+d*.074
                        o.rod((a,y+.211,3.407),(a,y+.211,3.474),.072,bronze,9)
                        o.rod((a,y+.211,3.474),(a,y+.211,3.485),.059,glass,9)
                    o.box((u,y+.237,3.45),(.055,.014,.021),zinc)
                    o.rod((u,y+.032,3.407),(u,y+.229,3.401),.012,silver)
                elif i==23:
                    o.rod((u,y+.026,3.413),(u,y+.173,3.413),.138,pine,8,.163)
                    o.rod((u,y+.164,3.413),(u,y+.193,3.413),.16,ceramic,9)
                    o.oval((u+.045,y+.22,3.431),(.071,.082,.073),red,7,4)
                else:
                    a=rng.uniform(.195,.345)
                    o.box((u,y+a*.5+.05,3.382),(.367,a,.291),tint)
                    o.box((u,y+a*.664,3.539),(.291,.057,.023),rng.choice(stock))

def interior(o,i):
    warm=i<8 or i in (12,15,19,23)
    material=mat("be8955" if warm else "829294",.461,.129,21,.327)
    o.box((0,.136,2.301),(7.41,.074,4.286),material)
    o.box((0,3.041,2.309),(7.563,.13,4.661),material)
    o.box((0,1.62,-.516),(7.71,3.23,.463),material)
    for s in (-1,1):
        o.box((s*3.609,1.531,2.023),(.138,2.949,4.62),material)
        f=Front(o,0,-.274,0)
        letter(f,s*1.893,2.396,.014,2.956,.835,0,i,.402)
        for n in (1,3.591):o.box((s*1.881,2.936,n),(2.88,.085,.238),lamp if warm else ice)
        f=Front(o,1 if s<0 else 3,-3.516,0)
        for k in range(3):letter(f,s*(.423+k*1.297),1.653,.008,1.039,1.977,3,(k+i+s)%8,.452)
    rng=Random(661+i*29)
    if i<8:kitchen(o,i,rng)
    else:showroom(o,i,rng)

def marquee(o,i,front,tier,top):
    f=front
    warm=i<8 or i in (12,18,19,23)
    h=3.797
    f.box(0,h,.041,7.752,1.292,.681,steel)
    f.box(0,h,.39,7.548,1.152,.094,dark)
    letter(f,0,h,.449,7.459,1.11,0,i,.791 if i in (9,10,11,17) else .582 if warm else .687)
    if tier<2:
        for s in (-1,1):
            f.box(0,h+s*.619,.443,7.729,.054,.122,zinc)
            f.box(s*3.829,h,.443,.114,1.281,.129,steel)
        f.box(0,h-.56,.106,7.617,.061,.33,led[i])
    # Long signs cast only a narrow shadow. The printed face is visible
    # from both lanes, including the return trip after a U-turn.
    s=-1 if i in (0,2,3,7,11,14,17,21) else 1
    x=3.531*s
    board=3.742 if i<8 else 5.841 if i in (15,17,20,21,23) else 8.651 if i%3 else 10.245
    height=min(top-3.381,board)
    y=3.748+height*.5
    z=5.404
    width=.912 if i<8 else 1.27 if i%2 else 1.422
    o.box((x,y,z),(.299,height,width),iron)
    o.box((x,y,z+width*.502),(.294,height-.064,.06),led[i])
    for d in (-1,1):
        blade=Front(o,1 if d>0 else 3,d*x+.154,tier)
        letter(blade,-d*z,y,.001,width-.068,height-.121,1,i,.836 if warm else 1.151)
        if tier<2:
            for t in (-1,1):
                o.box((x+d*.154,y+t*(height-.075)/2,z),(.032,.044,width+.051),silver)
            o.box((x,y+d*height*.382,4.664),(.144,.141,.941),zinc)
    if i in (8,9,10,11,12,13,15,17,18,19,21,22):
        x=-s*3.031
        size=4.938 if i in (8,10,11,19,22) else 3.638
        h0=5.164+size*.5
        f.box(x,h0,.308,1.35,size+.169,.226,trim)
        letter(f,x,h0,.425,1.252,size,1,(i+11)%24,.753)
        if i in (8,9,10,11,14,15,17,19):
            # Another tenant rents an upper floor of the same narrow building.
            f.box(.056,10.309,.307,4.234,.926,.341,iron)
            letter(f,.056,10.309,.483,4.123,.803,0,(i+11)%24,.763)
    if tier:return
    for x in (-2.672,0,2.672):
        o.pipe([(x,4.341,4.878),(x,4.728,4.978),(x,4.812,5.1),(x,4.659,5.484)],.037,tin)
        o.box((x,4.614,5.491),(.326,.097,.201),iron,(-.53,0,0))
        o.box((x,4.558,5.441),(.247,.061,.165),silk,(-.53,0,0))

def streetlevel(o,i,tier,top):
    warm=i<8 or i in (15,23)
    slatted=i in (0,2,4,5,6,23)
    railing=pine if warm else alloy
    f=Front(o,0,4.65,tier)
    marquee(o,i,f,tier,top)
    # Two display bays flank a sliding or pull-open door.
    for s in (-1,1):
        for x,w in [(.497,.898),(2.267,2.437)]:
            if not tier:
                f.panel(x*s,1.563,-.165,w,2.748,shop)
            else:f.pane(x*s,1.563,-.165,w,2.748,i+s,True)
        f.box(s*2.329,.327,-.097,2.549,.354,.243,ash if warm else steel)
        for u in (0,.984,3.556,3.784):
            if u==0 and s>0:continue
            f.box(s*u,1.67,-.13,.08 if u<3.5 else .253,3.149,.343 if u>3 else .129,railing)
        if tier<2:
            f.box(s*2.284,2.546,-.074,2.498,.062,.142,railing)
            f.box(s*2.308,1.571,-.074,.074,2.188,.142,railing)
            f.box(s*2.248,.551,-.087,2.471,.063,.071,led[i])
            if slatted:
                for n in range(9):
                    f.box(s*(1.134+n*.296),1.421,.063,.036,1.931,.062,pine)
        if tier:continue
        for y in (.817,1.232):
            f.box(.162*s,y,-.072,.042,.051,.138,silver)
        f.box(s*.157,1.031,-.002,.044,.486,.057,alloy)
        letter(f,s*2.877,1.668,.018,.791,1.089,2,i if s>0 else (i+4)%24,.332)
        f.box(s*3.593,.285,.04,.343,.259,.122,iron)
        if i in (9,12,14,17,18,22):
            f.box(s*1.307,1.69,.019,.471,1.484,.075,iron)
            letter(f,s*1.307,1.69,.067,.433,1.391,1,i,.74)
    if not tier:interior(o,i)
    if slatted:
        # Split cotton noren. Each flap has a small rolled lower hem.
        o.rod((-1.182,2.59,4.916),(1.182,2.59,4.916),.045,ash)
        for j in range(4):
            x=(j-1.5)*.564
            o.box((x,2.291,4.933),(.531,.599,.042),paint[i],(-.084,0,0))
            o.box((x,2.012,4.969),(.522,.041,.021),canvas)
            if not tier:
                letter(Front(o,0,4.99,tier),x,2.287,.01,.328,.392,2,i,.212)
    if warm or i in (8,9,11,17,21):
        w=7.456
        stripes=12 if i in (1,3,5,7,21,23) and tier<2 else 1
        for j in range(stripes):
            x=w*((j+.5)/stripes-.5)
            m=paint[i] if j%2==0 else canvas
            o.box((x,3.032,5.239),(w/stripes,.053,1.44),m,(.284,0,0))
            o.box((x,2.727,5.918),(w/stripes,.232,.071),m)
        if tier<2:
            for s in (-1,1):
                o.rod((3.628*s,2.746,5.93),(3.628*s,2.423,4.61),.026,tin,6)
        if not tier and warm:
            n=5 if i in (0,2,5) else 2
            for j in range(n):
                x=(j/(n-1)-.5)*6.199
                lantern(o,x,2.133,5.689,redpaper if (j+i)%4!=1 else silk)
    if not tier:
        x=2.731 if i%2==0 else -2.731
        for s in (-1,1):
            o.box((x,.796,5.557+.174*s),(.72,1.324,.056),ash if warm else iron,(.238*s,0,0))
        tex=tile(i%6*170+3,i//6*224+4,164,216)
        o.panel([(x+dx*.331,.83+dy*.533,5.765-dy*.131) for dx,dy in ((-1,-1),(1,-1),(1,1),(-1,1))],mat("fffaf2",.491,.083,157,.396),(0,.231,.97),tex)
        if i in (4,8,17,19,21):
            f.box(-x,.781,.381,.822,1.318,.714,steel)
            f.box(-x,1.518,.381,.846,.171,.739,paint[i])
            letter(f,-x,.981,.763,.706,.877,2,(i+11)%24,.319)

def building(i,tier):
    o=Model()
    count=floors[i]
    story=3.068 if count<5 else 3.341
    H=4.561+story*count
    f=Front(o,0,4.65,tier)
    old=i in (0,2,4,5,6,7,23)
    trim=ash if old else paint[i] if i%4==0 else tin if i%3 else bronze
    wall=facings[(i*5+i//4)%len(facings)]
    edge=paint[i] if i>7 and i%2==1 else ash if old else steel
    o.box((0,-.551,0),(7.847,1.42,9.623),basalt)
    o.box((0,1.569,-2.579),(7.694,3.086,4.741),wall)
    o.box((0,3.747,-.19),(7.753,1.326,9.455),trim)
    for s in (-1,1):
        o.box((s*3.673,1.681,2.172),(.324,3.232,4.642),wall)
    streetlevel(o,i,tier,H)
    if tier<2:
        for side in (1,2,3):
            sidework(Front(o,side,4.958 if side==2 else 3.836,tier),i,7.536 if side==2 else 9.44,H,wall,trim)
    o.box((0,H+.026,-.183),(7.89,.236,9.707),trim)
    # Continuous glass and two punched-wall styles share a corner alignment
    # so the side facade remains visible behind the entrance marquee.
    b=4.25
    exterior(o,ring(0,-.181,7.624,9.412,.126),b,H,window,count,i%4 if not old else 2)
    if old or i in (13,15,16,18,21,22):
        f.box(0,(b+H)*.5,-.072,7.624,H-b,.166,wall if not old else ash)
        for j in range(count):
            y=4.562+(j+.456)*story
            if not tier:
                for d in (-1,1):
                    f.window(d*1.692,y,2.75,1.754,i*29+j*13+d*7+5,True,i%2==0,i==22)
            else:
                for d in (-1,1):f.pane(1.691*d,y,.091,2.746,1.808,i*29+j*13+d*7+5,j!=1 or i%3==0)
            if old:
                f.box(0,y-1.073,.1,7.587,.157,.323,pine)
                if tier<2:
                    f.box(0,y-.023,.392,7.569,.095,.12,ash)
                    for k in range(-15,16):f.box(k*.231,y-.506,.37,.053,.971,.062,ash)
                    o.box((0,y+1.287,5.027),(7.715,.145,.954),tileRoof,(.248,0,0))
        if old:
            for d in (-1,1):
                o.box((0,H+.597,-.21+d*2.453),(7.891,.139,5.27),tileRoof,(d*.198,0,0))
            o.rod((-3.966,H+1.161,-.207),(3.966,H+1.161,-.207),.148,steel,8)
    elif tier<2:
        for j in range(count):
            y=4.492+j*story
            f.box(0,y,-.013,7.573,.336,.361,trim)
            for s in (-1,1):
                side=Front(o,1 if s==1 else 3,3.872,tier)
                side.box(.154*s,y,-.054,9.271,.241,.142,trim)
                if s==1 and i in (12,19):
                    f.box(0,y+.882,.492,7.281,.659,.073,window)
                    f.box(0,y+1.22,.499,7.372,.086,.087,zinc)
                    f.box(0,y+.056,.278,7.583,.21,.682,silver)
                if i in (9,11,14):
                    f.box(2.64*s,y+1.678,.144,.069,3.362,.141,led[i])
                if not tier and j%3==0:
                    side.box(-2.679*s,y+1.183,.011,1.412,2.315,.191,wall)
    for s in (-1,1):
        f.box(s*3.632,(b+H)*.5,.044,.377,H-b+.262,.313,edge)
        if tier<2:
            for j in (0,1):
                x=(.338+3.31*j)*s
                f.box(x,(b+H)*.5,.017,.115,H-b,.148,trim)
            if i in (10,11,12,17,19,22):
                f.box(s*3.742,(b+H)*.5,.208,.091,H-b,.074,led[i])
    if not old:
        o.box((-1.816,H+1.174,-2.278),(3.383,2.176,3.667),wall)
        o.box((-1.816,H+2.324,-2.278),(3.563,.154,3.854),edge)
        if tier<2:
            o.box((0,H+.367,4.527),(7.826,.531,.141),wall)
            for s in (-1,1):
                o.box((s*3.848,H+.388,-.186),(.129,.558,9.501),wall)
            cooling(o,1.731,H+.163,-1.114,2.213,2.482,not tier)
        if i in (8,9,10,11,17,20,22):
            o.box((0,H+1.523,3.889),(7.662,2.118,.387),steel)
            letter(f,0,H+1.518,-.559,7.542,1.976,0,i,.767)
            if not tier:
                for x in (-3.212,0,3.212):o.rod((x,H+.145,.681),(x,H+1.971,3.728),.067,iron,5)
        if i%4==2 or i in (12,17):
            card=(i+3)%8
            side=Front(o,3 if i%2 else 1,3.917,tier)
            side.box(.27,H-5.026,.064,4.626,8.539,.297,steel)
            letter(side,.27,H-5.026,.22,4.51,8.409,3,card,.81)
    if not tier:
        z=-2.404 if not old else .01
        aerial(o,-1.69,H+(2.469 if not old else 1.031),z)
    return o

tileRoof=mat("414242",.473,.313,20)

def models():
    for i in range(24):
        for t,suffix in enumerate(("", "_lite", "_far")):
            yield "shopShin"+str(i)+suffix,building(i,t)
    for i,width in enumerate([8.1,8.45,8.66,9.64,7.22,8.85,9.18,9.08]):
        yield 'arcadePlate'+str(i),cityplate(i)
        if i not in (0,3,4,7):continue
        yield 'arcadeFrame'+str(i),arcadegate(i,width,0)
        yield 'arcadeFrame'+str(i)+'_lite',arcadegate(i,width,1)
    for j in (0,1):
        for tier in range(2):
            yield 'lanterns'+str(j)+('_lite' if tier else ''),festoon(j,tier)
    yield 'busPoster',showcase(0)
    yield 'busPoster_lite',showcase(1)

def arcadegate(i,w,tier):
    o=Model()
    radius=w*.5+1.872
    line=led[[8,18,20,11,0,1,15,23][i]]
    ink=paint[[8,18,20,11,4,1,15,23][i]]
    old=i in (4,7)
    center=6.15 if old else 6.656
    for t in (-1,1):
        x=t*radius
        o.rod((x,-.303,0),(x,.552,0),.285,basalt,8)
        o.rod((x,.218,0),(x,center+.427,0),.147,ink,8,.119)
        o.rod((x,center+.38,0),(x,center+.646,0),.184,zinc,9,.143)
        o.oval((x,center+.739,0),(.198,.201,.198),globe,9,5)
        if not tier:
            for u in (1.25,2.16,3.631,4.537,center-.367):
                o.rod((x,u,0),(x,u+.084,0),.166,bronze,9)
            o.box((x,2.167,0),(.327,.813,.371),ink)
            o.box((x,2.49,.21),(.228,.037,.074),globe)
            o.rod((x,center-1.754,0),(x*.745,center-.117,0),.068,ink,7)
            o.rod((x,center-1.271,0),(x*.842,center-.146,0),.035,bronze,6)
        for d in (-1,1):
            at=center+.428*d
            o.box((x*.5,at,0),(radius+.467,.167,.226),ink)
            if not tier:
                for n in range(8):
                    u=(3.168+n*(radius-3.287)/7)*t
                    if u*t<3.218:continue
                    o.box((u,center,0),(.041,.903,.077),bronze if n%2 else ink)
                o.box((x*.5,at,.127*d),(radius+.419,.046,.064),line)
        if old:
            for k in range(3):
                u=3.522+k*(radius-3.99)/2
                h=center-.897-.032*k
                if not tier:lantern(o,t*u,h,.063,redpaper if k%2==0 else silk)
                else:o.oval((t*u,h,.063),(.208,.31,.207),redpaper if k%2==0 else silk,8,4)
        else:
            o.box((t*4.319,center,.176),(2.477,.338,.366),ink)
            o.box((t*4.319,center,.379),(2.4,.226,.126),line)
    o.box((0,center+.127,0),(6.641,1.651,.584),steel)
    o.box((0,center+.989,0),(6.784,.187,.723),ink)
    o.box((0,center-.741,0),(6.697,.111,.65),ink)
    for side in (0,2):
        f=Front(o,side,.301,tier)
        letter(f,0,center+.129,.01,6.468,1.514,2,24+i,.199)
        if not tier:
            for x in (-1.89,-.714,.714,1.89):
                f.box(x,center-.757,-.307,.129,.063,.209,ice)
            for t in (-1,1):
                f.box(t*3.303,center+.111,.021,.064,1.679,.073,silver)
    return o

def festoon(i,tier):
    o=Model()
    n=11 if i==0 else 13
    cord=lambda x:7.902+.908*(x/7.862)**2
    o.pipe([(j*.4921,cord(j*.4921),0) for j in range(-16,17)],.023,dark,4)
    for k in range(n):
        x=(k-n//2)*13.592/n
        y=cord(x)-.484
        color=[redpaper,silk,redpaper] if i==0 else [silk,led[7],globe,led[7]]
        lum=color[k%len(color)]._replace(kind=159)
        if tier:
            o.oval((x,y,0),(.208,.285,.208),lum,7,4)
            continue
        # Each cap and rib shares the same pivot and the same material code
        # for wind animation. A small white panel occupies the centre band.
        cap=dark._replace(kind=159)
        o.profile((x,y,0),(0,1,0),[(-.29,.106),(-.22,.182),(-.131,.216),(.12,.214),(.206,.185),(.29,.098)],lum,13,True)
        o.rod((x,y+.31,0),(x,y+.481,0),.016,cap,5)
        for d in (-1,1):
            o.rod((x,y+.26*d,0),(x,y+.323*d,0),.136,cap,11)
        for j in range(-3,4):
            v=y+j*.056
            o.rod((x,v,0),(x,v+.008,0),.221-.0023*j*j,cap,10,caps=False)
    return o

def cityplate(i):
    o=Model()
    for side in (0,2):
        f=Front(o,side,.042,0)
        letter(f,0,2.377,.016,1.679,.407,2,24+i,.291)
    o.rod((0,-.1,0),(0,2.091,0),.041,dark,8)
    o.box((0,2.38,0),(1.738,.468,.107),iron)
    o.box((0,2.621,0),(1.82,.076,.263),copper)
    o.box((0,2.121,0),(1.777,.06,.139),steel)
    o.box((0,2.08,0),(.117,.22,.155),steel)
    o.rod((0,.019,0),(0,.397,0),.094,tin,8,.078)
    return o

def showcase(tier):
    o=Model()
    f=Front(o,0,0,0)
    o.box((0,.168,0),(1.541,.286,.597),basalt)
    o.box((0,1.698,0),(1.432,2.98,.339),storm)
    o.box((0,3.191,0),(1.621,.166,.527),steel)
    for s in (-1,1):
        f=Front(o,0 if s>0 else 2,.176,tier)
        letter(f,0,1.709,.006,1.328,2.698,3,0,.741)
        if not tier:
            f.box(0,3.113,.018,1.387,.053,.047,globe)
            f.box(-.677,1.716,.01,.038,2.758,.028,silver)
            f.box(.677,1.716,.01,.038,2.758,.028,silver)
    return o
