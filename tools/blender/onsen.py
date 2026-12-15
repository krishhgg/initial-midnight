"""Yunoki. Cedar baths, hillside inns, hot spring pavilions and festival lights."""
from village import *
jade=mat('376b68',.466,.36,19)
raku=mat('363d43',.49,.36,20)
ao=mat('214359',.749,.03,18)
saffron=mat('e7b46a',.751,0,17)
cool=mat('498d88',.675,0,17)
cream=mat('efdfbd',.819,0,17)
redwood=mat('682c1d',.743,.03,18)
dark=mat('251f1b',.741,.011,18)
oak=mat('976542',.639,.033,18)
stucco=mat('dfdcc6',.853,0,17)
wash=mat('aeaea5',.721,.061,17)
clay=mat('3c3a37',.838,.02,42)
shade=mat('262325',.815)
lightbox=mat('ffdc91',.617,.056,21,1.732)
peach=mat('fe4718',.432,.076,21,2.843)
linen=mat('2d404e',.865)
mint=mat('81c2aa',.216,.18,74)
spring=mat('d4f3dc',.168,.172,74,.32)
moss=mat('687641',.896)
bamboo=mat("97804b",.68,0,18)
straw=mat('b2955c',.865,0,18)

def screen(o,x,y,z,w,h,warm,n=3):
    o.box((x,y,z),(w+.087,h+.069,.122),dark)
    o.box((x,y,z+.067),(w,h,.013),nightglass if warm else glass)
    for j in range(n*3+1):
        o.box((x+w*(j/(n*3)-.5),y,z+.113),(.075 if j%3==0 else .018,h+.066,.047),beam)
    for k in (-1,0,1):
        o.box((x,y+h*k*.257,z+.103),(w,.029,.06),cedar)

def balcony(o,width,z,y,detail=0):
    o.box((0,y,z-.486),(width,.182,1.227),aged)
    for h in [.14,.803]:o.box((0,y+h,z+.099),(width,.112,.114),redwood if detail else beam)
    count=int(width/.271)
    for j in range(count+1):
        x=width*(j/count-.5)
        o.box((x,y+.485,z+.098),(.065,.739,.065),vermilion if detail else cedar)
    for j in range(8):
        x=width*(j/7-.5)
        o.box((x,y-.216,z-.271),(.161,.197,.969),aged,(-.391,0,0))

def entrance(o,seed):
    o.box((0,.321,5.616),(6.78,.683,2.958),plinth)
    for i in range(4):
        o.box((0,.563-.169*i,7.161+.388*i),(5.899,.177,.403),wash)
    for d in [-1,1]:
        o.box((2.916*d,2.115,6.437),(.206,3.736,.223),redwood)
        o.box((d*2.916,.697,6.437),(.367,.426,.384),plinth)
        lantern(o,(2.373*d,2.485,6.981),.373)
        screen(o,d*.958,1.953,5.181,1.837,2.627,True,3)
    for i in range(6):
        x=(i-2.5)*.628
        o.box((x,2.816,6.556),(.611,.796,.046),ao if seed%3 else redwood,(.093*cos(i),0,0))
        if i in (1,4):
            sign(o,(x,2.862,6.593),.446,.421,206,.061,ao if seed%3 else redwood)
    o.box((0,3.373,6.292),(7.856,.341,2.86),dark)
    for j in [-1,1]:
        o.box((1.764*j,4.179,6.36),(4.231,.222,3.656),jade if seed%2 else tile,(0,0,-.363*j))
        o.box((1.765*j,4.153,8.161),(4.286,.163,.159),redwood,(0,0,-.363*j))
    o.panel([(-3.77,3.493,8.071),(3.77,3.493,8.071),(0,4.874,8.071)],cream,(0,0,1))
    o.box((0,3.564,8.143),(7.598,.171,.249),beam)
    sign(o,(0,4.083,8.18),2.795,.654,207+seed%4,.077,aged)
    o.rod((0,4.967,4.477),(0,4.967,8.428),.129,raku,11)

def hotel(seed):
    rng=Random(seed+553)
    o=Model()
    floors=3+seed%3
    w=17.743
    wall=[stucco,oak,wash,cream][seed%4]
    roofmat=[tile,raku,jade,tile][seed%4]
    timber=[redwood,aged,cedar,aged][seed%4]
    o.box((0,-.416,0),(w+.252,1.764,10.321),clay)
    for i in range(floors):
        y=.436+3.186*i
        o.box((0,y+1.577,0),(w,3.187,10.154),wall)
        for z in [-5.099,5.099]:
            for h in [.12,2.787,3.081]:
                o.box((0,y+h,z),(w+.084,.112,.151),timber)
        for j in range(6):
            x=(j-2.5)*2.846
            if i or abs(x)>2.386:
                screen(o,x,y+1.592,5.144,2.437,2.131 if i else 2.403,rng.random()>.274)
                o.box((x,y+.428,5.316),(2.716,.116,.39),timber)
            o.box((x-1.369,y+1.619,5.173),(.149,3.182,.17),timber)
        for s in [-1,1]:
            for k in range(4):
                z=(k-1.5)*2.422
                o.box((s*w*.5,y+1.806,z),(.237,1.871,1.883),timber)
                o.box((s*(w*.5+.126),y+1.796,z),(.079,1.679,1.679),nightglass if k%2 else glass)
                for a in [-.476,0,.476]:o.box((s*(w*.5+.192),y+1.711,z+a),(.032,1.594,.038),timber)
                o.box((s*(w*.5+.383),y+2.813,z),(.801,.087,2.226),roofmat,(0,0,-.235*s))
            o.box((s*w*.5,y+3.097,0),(.234,.192,10.356),timber)
            o.rod((s*8.852,y-.213,5.202),(s*8.852,y+3.289,5.202),.085,copper)
        if i:
            balcony(o,w+.343,6.236,y+.113,seed==0)
        if i<floors-1:
            o.box((0,y+3.094,5.881),(w+.886,.198,2.421),roofmat,(.184,0,0))
            o.box((0,y+2.864,7.037),(w+.986,.165,.152),timber)
        if i==0 or seed%2==0 and i==2:
            for x in [-7.627,-5.931,-4.214,4.214,5.931,7.627]:
                lantern(o,(x,y+2.128,6.831),.236)
    h=.451+3.186*floors
    roof(o,20.655,13.673,h,2.814,roofmat,3.664)
    for x in [-7.378,7.378]:
        planter(o,x,6.448,int(x*100)+seed)
        o.box((x,1.311,5.789),(.937,.983,.859),beam)
    entrance(o,seed)
    s=1 if seed%2==0 else -1
    o.box((s*8.25,6.673,6.815),(1.531,5.791,.937),timber)
    for i in range(4):
        sign(o,(s*8.25,8.756-i*1.387,7.299),1.286,1.247,211+seed%4*4+i,.578,timber)
    for j in range(2):
        o.rod((s*8.251,4.281+j*4.785,5.055),(s*8.251,4.281+j*4.785,6.982),.121,iron)
    return o

def bathhouse(seed):
    o=Model()
    width=21.853
    frame=redwood if seed else aged
    skin=stucco if seed else saffron
    tileColor=jade if seed else raku
    o.box((0,-.519,0),(22.227,1.957,10.232),clay)
    o.box((0,2.993,0),(width,5.213,10.158),skin)
    for d in [-1,1]:
        for j in range(6):
            z=(j-2.5)*1.864
            o.box((d*width*.5,2.867,z),(.218,5.371,.183),frame)
            o.box((d*10.992,4.436,z+.77),(.12,1.135,1.302),nightglass)
            for s in [-1,0,1]:o.box((d*11.073,4.487,z+.77+.423*s),(.079,1.287,.063),beam)
        o.box((d*width*.5,1.568,0),(.416,2.392,10.278),cedar)
        for j in range(22):
            o.box((d*11.18,1.583,(j-10.5)*.446),(.056,2.491,.074),beam)
    for i in range(11):
        x=(i-5)*2.061
        if abs(x)>3.67:
            screen(o,x,1.981,5.118,1.84,2.314,True,3)
            o.box((x,1.527,5.381),(2.,.267,.339),frame)
        o.box((x-.957,2.894,5.216),(.213,5.362,.221),frame)
        screen(o,x,4.667,5.118,1.847,1.226,True)
    for h in [3.637,5.377]:
        o.box((0,h,5.207),(22.524,.366,.344),frame)
    for s in [-1,1]:
        o.box((s*7.211,3.525,6.192),(8.219,.175,2.573),tileColor,(.262,0,0))
        for i in range(6):
            x=s*(4.291+i*1.246)
            lantern(o,(x,2.686,6.765),.243)
    entrance(o,seed+1)
    roof(o,24.18,13.264,5.588,3.806,tileColor,3.812)
    # High ventilator with open wooden slats and protective rain cap.
    temp=Model()
    temp.box((0,.119,0),(11.67,1.765,3.277),shade)
    for d in [-1,1]:
        for i in range(22):
            temp.box(((i-10.5)*.524,.254,d*1.641),(.141,1.36,.213),frame)
        temp.box((0,.817,d*1.647),(11.701,.212,.217),beam)
        temp.box((0,-.197,d*1.665),(11.82,.173,.253),frame)
        temp.box((0,1.454,d*1.291),(13.012,.243,3.192),tileColor,(d*.454,0,0))
    temp.rod((-6.51,2.107,0),(6.51,2.107,0),.184,tileColor,12)
    for indices,m,uv in zip(temp.f,temp.m,temp.uv):
        o.panel([(temp.v[i][0],temp.v[i][1]+8.937,temp.v[i][2]) for i in indices],m,uv=uv)
    for d in [-1,1]:
        x=d*9.906
        o.box((x,1.164,7.427),(2.585,2.377,.879),clay)
        o.box((x,2.39,7.427),(2.931,.212,1.177),tileColor)
        sign(o,(x,1.355,7.936),1.512,1.387,206,.356,aged)
        planter(o,x-d*1.966,7.773,seed+int(x))
    return o

def channel(seed):
    o=Model()
    rng=Random(554+seed)
    # Rock-lined spring and the overflow under the veranda.
    o.box((0,.103,2.804),(15.137,.294,7.327),clay)
    o.box((0,.301,2.804),(15.076,.013,7.241),mint)
    for s in [-1,1]:
        for j in range(17):
            x=(j-8)*.896
            z=2.803+s*3.636
            size=rng.uniform(.379,.749)
            o.oval((x,rng.uniform(.104,.203),z+rng.uniform(-.174,.102)),(size,size*.916,size*.77),rng.choice([clay,moss,plinth]),8,5,(.081,.11,rng.random()*.462))
        for j in range(8):
            size=rng.uniform(.393,.71)
            o.oval((s*7.46,rng.uniform(.11,.231),2.862+(j-3.5)*.961),(size,size*.937,size*.96),clay,9,4)
        for j in range(31):
            t=.501*j-7.55
            h=rng.uniform(1.894,2.403)
            o.rod((8.806*s,-.229,t),(8.806*s,h,t),.225,bamboo,7)
        for y in [.494,1.713]:o.box((8.568*s,y,0),(.146,.134,15.244),beam)
    for x in [-6.734,-1.23,6.721]:
        for z in [-6.088,-1.538]:
            o.box((x,2.796,z),(.249,5.868,.25),redwood)
    o.box((0,.498,-3.901),(14.842,.946,5.464),aged)
    for i in range(53):
        o.box(((i-26)*.276,1.013,-3.838),(.26,.081,5.428),oak)
    o.box((0,2.666,-6.072),(13.846,3.163,.162),beam)
    for j in range(8):
        x=(j-3.5)*1.647
        screen(o,x,2.672,-5.939,1.474,2.81,j%4>0,2)
        lantern(o,(x,3.44,-1.221),.236)
    for s in [-1,1]:
        o.box((0,5.083,-3.818+1.832*s),(16.99,.265,4.213),raku,(.431*s,0,0))
        o.box((0,4.298,-3.818+3.624*s),(16.962,.242,.21),beam)
    o.rod((-8.63,5.922,-3.818),(8.63,5.922,-3.818),.167,tile,11)
    for j in range(4):
        o.box((-.153,1.594+j*.123,-1.067),(5.056,.063,.061),cedar)
    for s in [-1,1]:
        x=-3.847+s*.421
        o.box((x,1.971,-.165),(.144,3.676,.157),aged)
        o.box((x,3.589,.227),(.168,.16,1.339),cedar)
    o.box((-3.837,3.503,.214),(.94,.124,1.405),straw)
    for j in range(8):
        x=-4.228+.112*j
        o.panel([(x,3.481,.915),(x+.09,3.475,.915),(x+.08,.312,1.661),(x-.026,.312,1.661)],spring,(0,0,1))
    for s in [-1,1]:
        o.box((s*2.981,1.074,6.971),(.214,2.239,.221),aged)
        lantern(o,(s*2.977,2.249,6.972),.326)
    return o

def mill_wheel():
    o=Model()
    for side in [-1,1]:
        z=side*.421
        for radius in [1.844,2.111]:
            pts=[(radius*cos(i*pi/24),radius*sin(i*pi/24),z) for i in range(49)]
            o.pipe(pts,.092,dark,6)
        for j in range(12):
            a=2*pi*j/12
            o.rod((0,0,z),(2.131*cos(a),2.131*sin(a),z),.079,cedar,6)
        o.rod((0,0,0),(0,0,side*.541),.263,beam,14)
    for j in range(28):
        a=2*pi*j/28
        o.box((2.031*cos(a),2.031*sin(a),0),(.477,.078,.973),oak,(0,0,a))
    o.rod((0,0,-.718),(0,0,.818),.159,iron,12)
    return o

def lamp_hanger():
    o=Model()
    o.rod((0,-.18,0),(0,4.061,0),.103,aged,8)
    o.box((0,3.825,.392),(.101,.139,1.436),beam)
    o.rod((0,2.991,0),(0,3.821,.633),.054,cedar,6)
    o.box((0,.353,0),(.317,.723,.321),clay)
    lantern(o,(0,3.052,.902),.326)
    o.box((0,3.449,.896),(.608,.118,.602),dark)
    return o

def models():
    for i in range(4):yield 'ryokan'+str(i),hotel(i)
    for i in range(2):
        yield 'sento'+str(i),bathhouse(i)
        yield 'yuGarden'+str(i),channel(i)
    yield 'wheelMill',mill_wheel()
    yield 'hangingLamp',lamp_hanger()
    o=Model()
    lantern(o,(0,0,0),.264)
    yield 'bonbori',o
