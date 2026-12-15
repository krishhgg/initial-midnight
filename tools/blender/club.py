"""Mio Parking Area. South-facing dining hall, shop and club stand."""
from mesh import *
from mio import face,salt,seat,ink,iron,mist,zinc,bead,frame,black,gold,pearl
from kado import lantern
import random

metal=mat('aeb6bb',.408,.613,19)
coal=mat('22272d',.38,.477,19)
ash=mat('475055',.517,.351,19)
oak=mat('aa7446',.682,.058,20)
wood=mat('613d2b',.699,.057,20)
gypsum=mat('d9d6cd',.784,.019,145)
white=mat('f6f1d8',.539,.133)
slab=mat('aaa99e',.858,.016,108)
pavers=mat('897867',.782,.032,31)
glass=mat('a1acb3',.098,.284,33)
pane=mat('4e7174',.178,.32,16)
teal=mat('13675d',.489,.325,19)
indigo=mat('1d4653',.397,.262,19)
brick=mat('a1412d',.536,.162,145)
ice=mat('b5fbff',.226,.14,21,2.216)
beam=mat('fcf5df',.227,.06,21,4.371)
red=mat('ff4e18',.338,.104,21,1.675)
sign=mat('fffcf4',.435,.059,148,.716)
hazel=mat('502c1e',.648,.072,20)
fabric=mat('32363d',.86)
azure=mat('3acabf',.368,.224,21,1.421)
aviationLight=mat('ff210e',.29,.094,97,3.235)
menu=[mat(c,.53,.136) for c in ('983925','1c7571','3f6647','daa142','e56d26','3c322a','232529','dbd1b4')]

def panel(o,rect,x,y,z,w,h,tier=0,kind=sign):
    o.box((x,y,z-.107),(w+.077,h+.081,.224),ash,bevel=.049 if not tier else 0)
    face(o,rect,x,y,z+.013,w,h,kind)
    if tier:return
    for s in (-1,1):
        o.box((x,y+h*s*.5,z+.013),(w+.062,.032,.042),metal)
        o.box((x+w*s*.5,y,z+.013),(.035,h+.042,.049),zinc)

def meal(o,x,z,detail,dining):
    top=.784 if dining else 1.137
    o.box((x,top,z),(1.812,.088,1.009),oak,bevel=.028 if detail else 0)
    for s in (-1,1):
        o.box((x+s*.759,top*.5,z),(.107,top,.782),coal)
        for k in (-1,1):
            u=x+k*.456;v=z+s*.809
            o.box((u,.507,v),(.453,.114,.473),hazel)
            if detail:
                for d in (-1,1):
                    o.box((u+.173*d,.263,v),(.043,.526,.372),iron)
            if dining:o.box((u,.723,v+s*.218),(.45,.398,.061),wood,(-.147*s,0,0))
    if detail:
        o.box((x-.201,top+.178,z),(.068,.278,.273),white)
        for s in (-1,1):
            u=x+s*.426
            o.rod((u,top+.037,z+s*.247),(u,top+.203,z+s*.247),.079,white,10,.18)
            o.rod((u,top+.203,z+s*.247),(u,top+.211,z+s*.247),.16,menu[3],10)
            o.rod((u-.329,top+.04,z+s*.242),(u-.329,top+.194,z+s*.242),.051,teal,9)

def store(tier,dining):
    # Origin at the centre of the entrance, level with the raised pavement.
    o=Model()
    r=random.Random(982 if dining else 738)
    w=28.83;half=w/2
    siding=brick if dining else teal
    accent=red if dining else azure
    inside=wood if dining else white
    o.box((0,-.127,-7.414),(w,.29,15.181),slab)
    o.box((0,2.243,-14.925),(w,4.547,.196),gypsum)
    o.box((0,4.421,-7.071),(w,.371,15.907),gypsum)
    o.box((0,5.13,-6.512),(w,1.244,17.352),siding)
    o.box((0,5.789,-6.493),(w+.264,.17,17.514),metal)
    o.box((0,4.444,2.183),(w,.259,.396),coal)
    o.box((0,4.41,2.385),(w-.116,.079,.018),accent)
    for d in (-1,1):
        o.box((d*(half-.123),2.327,-7.336),(.266,4.799,15.268),gypsum)
        o.box((d*(half-.193),2.132,.662),(.496,4.314,1.476),siding)
        o.box((d*6.,2.063,1.662),(.229,4.201,.231),metal)
    if tier==2:
        o.box((0,2.211,-.064),(w-.428,4.056,.073),pane)
    else:
        # Rear wall, serving counter, warm shelves and high menu lightboxes.
        o.box((0,1.907,-6.942),(w-.287,3.863,.362),inside)
        o.box((0,.642,-5.256),(w-2.015,1.295,1.141),inside)
        o.box((0,1.306,-5.165),(w-1.852,.09,1.437),metal)
        for i in range(-5,6):
            x=i*2.387
            o.box((x,2.5,-6.567),(2.252,1.982,.261),coal)
            for j in range(3):
                y=1.633+j*.563
                o.box((x,y,-6.364),(2.217,.049,.567),mist)
                o.box((x,y+.409,-6.065),(2.076,.036,.062),gold if dining else ice)
                if not tier:
                    for k in range(7):
                        o.box((x+(k-3)*.284,y+.183,-6.212),(.212,.312,.154),r.choice(menu))
                else:o.box((x,y+.163,-6.187),(1.789,.28,.223),r.choice(menu))
        for d in (-1,1):
            panel(o,(3 if dining else 516,793,505,78),7.276*d,3.182,-4.448,5.433,.845,tier)
        for i in range(-8,9):
            x=i*1.735
            o.box((x,2.063,-.035),(.076,4.126,.153),ash)
            if i<8:o.box((x+.867,2.061,-.052),(1.665,4.072,.034),glass)
            if i%2==1 and not tier:
                o.box((x,3.864,1.275),(.174,.516,2.697),ash)
                o.box((x,3.652,1.504),(.143,.135,1.293),beam)
        for h in (.118,1.164,3.373,4.152):
            o.box((0,h,-.014),(w-.491,.063,.209),ash)
        for d in (-1,1):
            x=d*.847
            o.box((x,.205,.057),(1.646,.317,.078),metal)
            o.box((x,1.236,.065),(1.634,.069,.083),siding)
            o.box((x,3.163,.145),(1.613,.178,.203),coal)
            o.rod((d*.21,.789,.132),(d*.21,1.538,.132),.028,metal,8)
        for i in [-1,1]:
            for j in [3.183,6.114,8.965,11.811]:
                x=j*i
                if dining:
                    meal(o,x,-2.107,not tier,True)
                    if not tier:lantern(o,x,3.011,.668)
                    else:o.rod((x,2.784,.684),(x,3.299,.684),.219,red,6)
                else:
                    o.box((x,.937,-2.552),(2.281,1.815,.884),gypsum)
                    for k in range(4):
                        y=.24+k*.409
                        o.box((x,y,-1.883),(2.331,.066,.577),white)
                        if tier:o.box((x,y+.181,-1.932),(1.96,.257,.341),r.choice(menu))
                        else:
                            for j in range(9):
                                u=x+(j-4)*.249
                                o.box((u,y+.167,-1.811),(.206,.27,.161),r.choice(menu))
                    o.box((x,1.895,-2.19),(2.389,.122,1.402),ice)
            o.box((i*11.402,2.959,-2.152),(3.12,.086,.387),beam)
            o.box((i*5.518,3.873,-1.994),(6.362,.12,.271),beam)
    panel(o,(3 if dining else 515,495,506,100),0,5.501,2.498,8.821,1.757,tier)
    for d in (-1,1):
        o.box((d*10.23,5.217,2.178),(10.044,.125,.063),accent)
        if not tier:
            for j in range(18):
                x=(5.022+j*.523)*d
                o.box((x,5.146,2.238),(.067,1.137,.037),oak if dining else pearl)
    for j in (-1,1):
        x=j*8.67
        o.box((x,6.728,-8.422),(6.63,2.119,5.447),mist)
        for d in (-1,1):
            o.box((x+d*1.5,7.823,-8.431),(2.459,.174,2.533),coal)
            if tier<2:
                for k in range(10):
                    o.box((x+d*1.5,7.922,-9.497+k*.233),(2.411,.037,.094),zinc)
        o.box((x,6.347,-5.178),(2.74,1.041,2.732),ash)
        if not tier:
            for i in (-1,1):
                u=x+i*.773
                o.pipe([(u,5.79,-1.44),(u,6.267,-1.44),(u,6.321,-1.714),(u,6.321,-4.641)],.124,metal,10)
    return o

def clubhouse(tier):
    o=Model()
    # Energy-absorbing frame under the skylight. Angled ribs carry a
    # projecting canopy over seven bays. Double doors open on the central axis.
    o.box((0,-.121,-5.52),(45.62,.279,16.26),slab)
    o.box((0,2.782,-11.92),(45.62,5.59,4.112),slab)
    o.box((0,5.712,-6.011),(45.82,.502,16.62),indigo)
    o.box((0,5.176,5.589),(45.903,.277,16.515),ash)
    o.box((0,5.352,5.611),(45.982,.119,16.644),mist)
    o.box((0,5.379,13.852),(46.063,.824,.396),indigo)
    o.box((0,5.667,14.069),(45.931,.077,.043),ice)
    o.box((0,5.072,14.071),(45.931,.041,.046),azure)
    o.box((0,6.721,-6.959),(43.83,1.653,13.18),gypsum)
    o.box((0,7.491,-6.558),(45.632,.251,14.668),ash)
    for d in (-1,1):
        o.box((d*22.529,2.726,-5.103),(.453,5.541,11.277),gypsum)
        for j in range(4):
            x=d*(4.679+j*4.625)
            o.box((x,6.768,-.251),(4.351,1.172,.364),pane)
    if tier<2:
        for j in range(-10,11):
            x=2.174*j
            o.box((x,2.679,0),(.117,5.459,.221),metal)
            if j<10:o.box((x+1.087,2.737,0),(2.045,5.477,.044),glass)
        for y in (.115,.67,1.185,3.66,5.072):
            o.box((0,y,0),(44.967,.07,.232),indigo)
        # Tool benches, tyre racks, workshop cabinets and hanging work lamps.
        for j in range(-3,4):
            x=j*6
            o.box((x,.493,-5.487),(5.23,.996,1.033),indigo if j%2 else brick)
            o.box((x,1.015,-5.409),(5.304,.119,1.246),metal)
            o.box((x,2.484,-7.724),(5.786,4.741,.2),gypsum)
            if not tier:
                for k in range(5):
                    for d in range(4):
                        o.box((x+(k-2)*1.018,.183+.217*d,-4.937),(.896,.048,.092),zinc)
                    u=x+(k-2)*.894
                    o.rod((u,1.41,-6.774),(u,1.41,-6.034),.379,black,14)
                    o.rod((u,1.41,-6.035),(u,1.41,-6.021),.211,mist,12)
                o.box((x,2.583,-7.551),(3.986,.916,.068),coal)
                for u in range(-7,8):
                    o.rod((x+.222*u,2.812,-7.478),(x+.222*u,2.316-.11*(u%3),-7.478),.041,zinc,6)
            o.box((x,3.887,-3.933),(4.139,.174,.279),beam)
            if j!=0:meal(o,x,-2.039,not tier,False)
    else:
        o.box((0,2.529,.088),(44.46,5.026,.172),pane)
    for j in range(8):
        x=(j-3.5)*6
        o.rod((x,0,4.857),(x,4.946,4.857),.151,pearl,14 if not tier else 7)
        o.rod((x,2.794,4.857),(x,4.873,8.124),.094,metal,8 if not tier else 4)
        o.box((x,4.833,6.743),(.233,.416,14.036),mist)
        if tier==0:
            o.rod((x,3.918,4.857),(x,4.873,1.139),.084,metal,8)
            for h in (.107,.279,1.883,2.819):
                o.rod((x,h,4.857),(x,h+.062,4.857),.184,coal,11)
        if j==7:continue
        for dz in (8.09,12.781):
            o.box((x+3,4.956,dz),(3.979,.251,.376),coal)
            o.box((x+3,4.772,dz),(3.658,.117,.298),beam)
            if not tier:
                for k in range(8):
                    o.box((x+1.341+k*.47,4.751,dz),(.035,.148,.364),iron)
    for d in (-1,1):
        for i in range(4):
            u=d*(8.316+i*3.758)
            o.box((u,4.562,13.712),(1.288,.763,.192),indigo)
            o.box((u-.302*d,4.541,13.818),(.074,.626,.019),azure)
            o.box((u+.202*d,4.541,13.818),(.328,.054,.019),ice)
    panel(o,(4,601,504,102),0,5.438,14.261,11.146,2.257,tier)
    return o

def beacon(tier):
    o=Model()
    # Glazed stairwell and paired lift shafts, shadow gaps, cage ladders
    # and two observation landings. The fine model includes every tread.
    o.box((0,14.539,0),(5.27,29.481,5.317),indigo)
    for s in (-1,1):
        o.box((3.34*s,14.519,0),(.784,29.532,7.108),metal)
        o.box((3.34*s,16.535,3.615),(.121,25.281,.135),azure)
        for d in (s,):
            o.box((0,17.66,d*3.337),(5.927,22.249,.209),glass if not tier else pane)
            for k in range(6):
                x=-2.775+k*1.11
                o.box((x,17.695,d*3.48),(.094,22.846,.136),ash)
            for k in range(8):
                o.box((0,7.08+k*2.876,d*3.484),(6.164,.11,.127),zinc)
        o.box((s*2.927,17.937,0),(.245,22.913,7.18),teal)
        for j in range(6):
            y=9.33+j*3.622
            if s==1:o.box((0,y,0),(5.928,.18,6.707),metal)
            o.box((0,y-.132,s*3.104),(4.151,.059,.091),ice)
            if not tier:
                o.rod((-2.164*s,y+.885,2.911*s),(2.164*s,y+4.399,2.911*s),.047,zinc,8)
                for k in range(16):
                    o.box((s*(-2.287+k*.291),y+.219*k,2.917*s),(.314,.084,.883),mist)
    for h in (8.186,28.686,29.023,33.618,34.027):
        o.box((0,h,0),(8.132,.342,7.851),metal)
    o.box((0,31.422,0),(7.753,4.769,7.526),teal)
    for d in (-1,1):
        panel_z=3.79*d
        face(o,(898,878,124,140),0,31.317,panel_z,3.525,3.942,sign,d)
        o.box((0,33.736,d*3.977),(7.966,.074,.129),ice)
        o.box((d*4.033,33.736,0),(.135,.074,7.922),ice)
        o.rod((3.44*d,34.072,3.323),(3.44*d,34.712,3.323),.129,iron,7)
        o.rod((3.44*d,34.699,3.323),(3.44*d,35.032,3.323),.178,aviationLight,8)
    o.rod((0,34.112,0),(0,39.887,0),.136,zinc,8,.051)
    for k in range(3):o.box((0,36.771+k*.909,0),(2.976,.107,.118),iron)
    return o

def models():
    for tier,suffix in enumerate(['','_lite','_far']):
        yield 'shopMioDiner'+suffix,store(tier,True)
        yield 'shopMioMarket'+suffix,store(tier,False)
        yield 'shopMioClub'+suffix,clubhouse(tier)
        yield 'shopMioLight'+suffix,beacon(tier)
