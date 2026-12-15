"""The blue bay monorail. Beam level Y=0, west platform is on the left."""
from nanko import *
from filling import graphic,sideGraphic
from random import Random
shell=mat('ebeeee',.26,.386,19)
skirt=mat('425261',.384,.562,19)
navy=mat('0a344d',.267,.291,19)
sea=mat('00899b',.299,.367,19)
seaLight=mat('35cede',.238,.291,21,.411)
glassBand=mat('1b4154',.13,.442,16,.209)
shade=mat('1f2e37',.506,.308)
dark=mat('161b21',.724,.194)
copper=mat('b88748',.391,.69)
sign=mat('ffd265',.359,.122,21,2.875)
beam=mat('839497',.317,.576,67)
platform=mat('b8b7aa',.752,.066,108)
tactile=mat('eeb540',.657,.187)
frost=mat('e1fcff',.211,.123,21,2.63)
boards=mat('c8d5da',.297,.551,19)
deckLight=mat('ffe5bf',.338,.053,21,.448)
steel=mat('444f58',.44,.623)
azure=mat('629396',.276,.421,16,.237)
seat=mat('166f83',.611,.08,21,.327)
skin=mat('e2bc96',.76,.036,21,.26)
movingLeaf=mat('c4d8d9',.286,.437,113)
movingGlass=mat('1e4f61',.197,.419,114)
movingBar=mat('125474',.244,.423,113)
headlight=mat('ffecd7',.174,.277,115,3.94)

def bogie(o,z):
    o.box((0,.271,z),(1.54,.47,2.186),shade)
    for dx in (-1,1):
        for dz in (-1,1):
            y=dz*.628+z
            o.rod((dx*.061,.272,y),(dx*.305,.272,y),.272,dark,12)
            o.rod((dx*.31,.272,y),(dx*.423,.272,y),.186,steel,10)
            for h in (-.948,-.217):
                o.rod((dx*.629,h-.093,y),(dx*.629,h+.098,y),.246,dark,9)
                o.rod((dx*.629,h+.102,y),(dx*.629,h+.117,y),.163,alloy,8)
        o.box((dx*.862,-.396,z),(.129,1.271,2.031),steel)
        for u in [-.61,0,.61]:
            o.rod((dx*.939,-.961,z+u),(dx*.939,.414,z+u),.039,alloy,6)
        for u in [-.82,.82]:
            o.box((dx*1.001,.05,z+u),(.142,.416,.144),tactile)

def cab(o):
    # Sections of the moulded nose, followed by a curved windscreen rail.
    sections=[(.346,.871,6.101),(.486,1.14,6.179),(.735,1.289,6.204),
        (.844,1.296,6.206),(1.138,1.287,6.132),(1.248,1.291,6.114),
        (1.537,1.271,6.067),(1.71,1.254,6.033),(2.844,1.195,5.712),
        (3.319,1.167,5.488),(3.462,1.103,5.423),(3.635,.928,5.213),(3.7,.41,5.138)]
    color=[skirt,skirt,seaLight,navy,sea,shell,navy,glassBand,glassBand,navy,shell,shell]
    path=[(-1.303,0),(-1.289,.472),(-1.24,.693),(-1,.882),(-.62,.962),(0,1),(.62,.962),(1,.882),(1.24,.693),(1.289,.472),(1.303,0)]
    rows=[]
    for y,w,d in sections:
        rows.append([(x*w/1.303,y,-4.791-u*(d-4.791)) for x,u in path])
    for j,col in enumerate(color):
        o.patch(rows[j:j+2],col,(0,0,-1))
    for s in (-1,1):
        o.box((s*.841,1.022,-6.111),(.619,.197,.112),dark,(.034,-s*.19,0),.056)
        o.box((s*.841,1.038,-6.176),(.527,.11,.051),headlight,(.034,-s*.19,0),.03)
        o.rod((.095*s,1.694,-6.051),(.678*s,2.426,-5.884),.021,dark,6)
        o.rod((.634*s,2.144,-5.959),(.811*s,2.872,-5.747),.028,dark,6)
    o.box((0,3.051,-5.677),(1.706,.361,.087),shade,(-.429,0,0))
    graphic(o,0,3.058,-5.761,1.504,.295,496,1.021,-1)

def car(front=False):
    o=Model()
    for z in (-3.862,3.862):bogie(o,z)
    start=-4.801 if front else -6.101
    end=6.112
    mid=(start+end)/2
    length=end-start
    o.box((0,.542,mid),(2.462,.677,length),skirt)
    o.box((0,.907,mid),(2.509,.123,length),deckLight)
    o.box((0,3.518,mid),(2.514,.39,length),shell,bevel=.124)
    o.box((0,3.278,mid),(2.474,.115,length),deckLight)
    for s in (-1,1):
        # Two pairs of independent sliding leaves on each side. Door vertex
        # material tags are used only on the moving assemblies.
        for origin in (-3.104,3.104):
            for sign in (-1,1):
                z=origin+.356*sign
                o.box((s*1.323,2.043,z),(.067,2.433,.696),movingLeaf)
                o.box((s*1.362,2.474,z),(.028,1.161,.526),movingGlass,bevel=.024)
                o.box((s*1.362,1.288,z),(.017,.287,.69),movingBar)
                o.box((s*1.372,2.061,z-sign*.332),(.013,2.389,.026),movingBar)
            for sign in (-1,1):
                o.box((s*1.233,2.109,origin+sign*.762),(.169,2.334,.116),navy)
        for a,b in ((start,-3.835),(-2.385,2.385),(3.835,end)):
            z=(a+b)/2
            dist=b-a
            o.box((s*1.257,1.172,z),(.103,.921,dist),shell)
            o.box((s*1.279,1.217,z),(.081,.297,dist),sea)
            o.box((s*1.281,1.381,z),(.087,.062,dist),seaLight)
            o.box((s*1.24,2.375,z),(.14,1.496,dist),navy)
            o.box((s*1.251,3.224,z),(.127,.254,dist),shell)
            count=max(1,round(dist/1.916))
            for k in range(count):
                u=a+(k+.5)*dist/count
                o.box((s*1.313,2.36,u),(.018,1.332,dist/count-.107),azure)
                o.box((s*1.327,2.923,u),(.019,.041,dist/count-.088),tin)
        o.box((s*1.105,3.236,mid),(.074,.054,length),frost)
        o.box((s*1.232,.529,mid),(.101,.183,length),steel)
        o.box((s*1.21,.773,mid),(.241,.092,length),seaLight)
        if not front:
            sideGraphic(o,s*1.349,3.207,0,1.38,.214,497,.932,s)
        for u in (-1.521,0,1.521):
            o.box((s*.91,1.226,u),(.557,.432,1.365),seat)
            o.box((s*1.112,1.691,u),(.177,.751,1.354),seat)
            o.rod((s*.589,.983,u+.702),(s*.589,3.32,u+.702),.031,alloy,6)
        o.box((s*.977,1.266,4.724),(.413,.652,1.327),seat)
        for z in (-4.246,-2.436,2.418,4.325):
            o.rod((s*.957,1.,z),(s*.957,3.271,z),.031,alloy,6)
        for j in range(2):
            z=(-1 if j else 1)*2.47
            o.box((s*.97,3.782,z),(.224,.288,3.334),alloy)
            for k in range(9):o.box((s*1.092,3.803,z+(k-4)*.301),(.034,.214,.097),navy)
    for side in [-1,1]:
        if front and side==-1:continue
        o.box((0,2.069,side*6.105),(2.439,2.947,.089),shell)
        o.box((0,1.947,side*6.182),(1.82,2.897,.162),dark)
        for z in (6.115,6.198,6.243):
            o.box((0,1.939,side*z),(1.86,2.922,.036),steel)
    for u in (-3.618,3.618):
        o.box((0,3.864,u),(1.769,.341,2.961),alloy,bevel=.057)
        for k in (-1,1):
            o.rod((0,4.04,u+k*.689),(0,4.058,u+k*.689),.591,navy,13)
    if front:cab(o)
    return o

def trestle():
    o=Model()
    o.box((0,-6.215,0),(1.812,8.926,1.786),platform,bevel=.19)
    o.box((0,-10.47,0),(2.41,.538,2.363),steel)
    o.box((0,-10.702,0),(3.541,.392,3.474),platform)
    o.box((0,-2.068,0),(6.224,.72,2.112),beam,bevel=.17)
    for s in (-1,1):
        o.box((s*2.233,-1.641,0),(1.128,.381,1.47),steel)
        o.box((0,-2.1,s*.957),(5.87,.103,.419),sea)
        o.rod((s*.363,-4.637,0),(s*2.51,-2.114,0),.713,platform,8,.651)
        for j in range(4):
            o.box((0,-4.056-j*.871,s*.916),(1.48,.017,.021),tin)
        o.rod((s*.877,-2.039,s*.936),(s*.877,-10.29,s*.936),.083,tin,6)
        o.box((s*.96,-4.811,0),(.183,.299,1.148),deckLight)
    return o

def stair(o,s,index):
    # An enclosed dog-leg stair descends from the platform onto the promenade.
    o.box((s*6.532,-4.74,19.926),(3.482,11.651,.158),steel)
    for i in range(18):
        y=-10.53+i*.312
        z=14.68+i*.276
        o.box((s*6.557,y,z),(3.444,.316,.391),platform)
        o.box((s*6.557,y+.17,z-.124),(3.331,.026,.071),tactile)
        o.box((s*6.557,y+5.613,34-z),(3.444,.316,.391),platform)
    o.box((s*6.53,-5.201,21.53),(3.811,.49,2.989),steel)
    for sign in (-1,1):
        x=s*6.536+sign*1.81
        for j in range(4):
            y=-8.918+j*2.934
            o.box((x,y,16.956),(.108,2.832,6.115),azure)
            o.box((x,y-1.337,16.938),(.14,.186,6.124),sea if j==3 else alloy)
        for j in range(6):
            o.box((x,-4.25,13.966+j*1.175),(.226,11.439,.136),shell)
    o.box((s*6.52,-7.014,13.664),(3.903,1.226,.307),navy)
    graphic(o,s*6.52,-7.043,13.502,3.731,1.026,498+index,.931,-1)
    o.box((s*6.52,-7.765,13.274),(3.947,.219,2.411),sea)
    o.box((s*6.52,-7.886,13.247),(2.261,.063,.353),frost)

def depot(i):
    o=Model()
    # A curved standing-seam roof carried on tubular ribs.
    arc=[((j-12)*.826,6.616-2.118*((j-12)/12)**2) for j in range(25)]
    for j in range(24):
        x,y=arc[j];w,h=arc[j+1]
        face=boards if j not in (6,7,16,17) else azure
        o.panel([(x,y,-28),(x,y,28),(w,h,28),(w,h,-28)],face,(0,1,0))
        o.rod((x,y,-28),(x,y,28),.052,alloy,6)
    for j in range(9):
        z=(j-4)*6.811
        o.pipe([(x,y-.201,z) for x,y in arc[::2]],.119,steel,7)
        for s in (-1,1):
            o.rod((s*7.171,1.044,z),(s*7.171,5.231,z),.183,alloy,9)
            o.rod((s*7.171,3.658,z),(s*4.581,6.097,z),.097,steel,7)
            o.rod((s*7.171,3.783,z),(s*9.166,4.767,z),.114,steel,7)
            o.box((s*5.725,4.692,z),(1.461,.086,.227),frost)
            o.box((s*8.097,4.541,z),(1.751,.086,.224),frost)
            o.box((s*8.971,2.453,z),(.138,4.289,.169),steel)
        if j%2:
            o.box((0,-1.664,z),(17.946,.629,1.279),steel)
            for s in (-1,1):
                o.rod((s*1.64,-1.66,z),(s*8.162,.572,z),.338,alloy,6)
    for s in (-1,1):
        o.box((s*6.502,.621,0),(5.496,.72,54.338),platform)
        o.box((s*4.241,1.005,0),(.318,.053,54.197),tactile)
        o.box((s*9.152,.703,0),(.301,1.355,54.561),alloy)
        o.box((s*9.316,.56,0),(.048,.273,54.187),sea)
        o.box((s*9.293,1.042,0),(.123,.051,54.221),seaLight)
        for k in range(-15,16):
            o.box((s*9.115,1.957,k*1.762),(.136,1.271,1.711),azure)
            o.box((s*9.115,1.952,k*1.762-.873),(.214,1.311,.081),boards)
        for y in (2.673,4.331):o.box((s*9.115,y,0),(.232,.089,54.131),alloy)
        o.box((s*9.936,4.488,0),(.247,.421,56.455),sea)
        o.box((s*10.071,4.368,0),(.046,.098,56.437),seaLight)
        for z in (-19,-5,7):
            o.box((s*9.253,3.54,z),(.208,1.436,5.824),navy)
            o.box((s*7.866,1.354,z),(.618,.709,4.062),steel)
            for j in range(-2,3):
                o.box((s*7.752,1.716,z+.787*j),(.675,.198,.694),sea if j<2 else tactile,bevel=.034)
                o.box((s*8.09,1.957,z+.787*j),(.137,.563,.69),sea,bevel=.029)
            for k in (-1,1):
                sideGraphic(o,s*9.253+.116*k,3.54,z,5.593,1.256,498+i,.815,k)
        stair(o,s,i)
    return o

def models():
    yield 'nagiCab',car(True)
    yield 'nagiCar',car(False)
    yield 'nagiPier',trestle()
    for i in range(4):
        yield 'nagiStation'+str(i),depot(i)
