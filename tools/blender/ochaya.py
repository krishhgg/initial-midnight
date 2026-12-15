"""Roadside co-operative, shop and tea-field workshops at Sayo."""
from math import ceil
from mesh import *
from kawara import kawara,slats,panel,lightbox,old,move,timber,new,limestone,tile,iron,brass,soot,glaze,door,plinth,paper
from tea import aluminium,metal,zinc,ceramic,tire,warm,cobalt,teal,red,yellow,black,glass
from katsura import sign
from village import condenser

cream=mat('e4dbc1',.551,.208,67)
jade=mat('546956',.534,.234,67)
sky=mat('a5b2b6',.552,.377,67)
berry=mat('97412b',.478,.25,67)
coal=mat('465253',.457,.364,67)
sand=mat('c9c2a6',.539,.241,67)
warmth=mat('ffdfaa',.396,.042,169,1.65)
neon=mat('cdf5ed',.341,.097,169,1.394)
shadow=mat('191e19',.71,.041)
printwork=mat('fffef9',.319,.241,190,.226)
board=mat('fffaef',.629,.079,190,.057)
cotton=mat('fffdf8',.808,0,191,.052)
silk=mat('c32616',.718,0,163)
wax=mat('d6301e',.576,.024,163)
terracotta=mat('9a5938',.68)
indigo=mat('2f4c63',.274,.183)
seiji=mat('a7bea1',.293,.163)
matcha=mat('66762a',.464,.04)
ink=mat('283431',.612,.135,166)
lacquer=mat('ac2213',.382,.041,172)

def placard(o,x,y,z,w,h,ink,trim=old,lit=False):
    o.box((x,y,z),(w+.095,h+.089,.107),trim)
    sign(o,x,y,z+.055,w,h,ink,printwork if lit else board)

def canister(o,x,y,z,r,tint,border=False):
    # A band of printed rice paper between two lacquered edges.
    h=r*2.91
    o.profile((x,y,z),(0,1,0),[(0,r*.84),(.058*h,r),(.693*h,r),(.741*h,r*1.052),(.946*h,r*1.049),(h,r*.95)],tint,12,True)
    if border:
        for a in [.05,.697,.92]:o.rod((x,y+a*h,z),(x,y+(a+.041)*h,z),r*1.061,brass,12)
    rows=[];uv=[]
    for v in (0,1):
        path=[];st=[]
        for i in range(10):
            t=i/9
            a=2.41*(t-.5)
            path.append((x+r*1.019*sin(a),y+h*(.674-.546*v),z+r*1.019*cos(a)))
            st.append(((386+289*t)/1024,(605+187*v)/1024))
        rows.append(path);uv.append(st)
    o.patch(rows,board,(0,0,1),uv=uv)

def banner(o,x,y,z,w,h,box,panes=1,folds=10,lite=False,sway=.03,fabric=cotton):
    a,b,c,d=box
    for j in range(panes):
        rows=[];uv=[]
        for k in range(4 if lite else 10):
            t=k/(3 if lite else 9)
            row=[];st=[]
            n=3 if lite else folds
            for i in range(n+1):
                f=i/n
                u=(j+f)/panes
                sag=.018*sin(f*pi)+sway*t*sin(f*5.56+j)
                wave=.51*sin(6.283*f+t*1.05)+.489*sin(16.934*f+t+1.7*j)
                row.append((x+w*(u-.5)+.007*(.5-f)+.011*t*sin(j+.742),y+( .5-t)*h-sag,z+sway*t+.062*wave*(.357+.633*t)))
                st.append(((a+2+(c-a-4)*u)/1024,(b+3+(d-b-6)*t)/1024))
            rows.append(row);uv.append(st)
        o.patch(rows,fabric,(0,0,1),uv=uv)
        if not lite:
            for i in range(3):
                xx=x+w*((j+(i+.5)/3)/panes-.5)
                o.box((xx,y+h*.5+.033,z),(.058,.112,.037),ink)

def flag(index):
    o=Model()
    o.box((0,.077,0),(.427,.221,.424),zinc,bevel=.06)
    o.rod((0,.1,0),(0,.339,0),.069,metal,11)
    o.rod((0,.328,0),(0,3.531,0),.022,ceramic,12)
    o.rod((-.114,3.443,0),(.721,3.443,0),.017,aluminium,8)
    for h in [1.527,2.006,2.667,3.282,3.442]:
        o.rod((0,h,0),(.081,h,0),.026,ceramic,7)
    for h in [.414,1.734,3.486]:
        o.rod((0,h,0),(0,h+.061,0),.026,ink,9)
    banner(o,.375,2.218,0,.601,2.309,(index*128,384,index*128+128,1024),folds=8,sway=.096)
    return o

def tea_shop(lite):
    o=Model()
    o.box((0,.069,0),(13.332,.342,9.593),plinth)
    o.box((0,1.817,-1.489),(13.129,3.19,6.376),limestone)
    o.box((0,1.839,1.892),(12.995,3.217,.527),old)
    o.box((0,3.312,0),(13.22,.231,9.597),old)
    o.box((0,3.018,3.672),(13.231,.42,2.196),timber)
    o.box((0,2.84,3.601),(13.243,.057,2.361),old)
    for s in [-1,1]:
        o.box((s*6.508,1.496,3.134),(.146,2.709,3.176),door)
        o.box((s*6.533,1.009,-1.122),(.139,1.737,7.231),old)
        k=len(o.v)
        slats(o,0,1.087,0,9.293,1.686,lite,seed=134)
        for j in range(3):panel(o,(j-1)*2.51,2.089,0,2.33,1.294,lite)
        move(o,k,s*6.613,0,0,s*pi*.5)
        for v in [-4.613,-1.924,.72,3.482,4.629]:
            o.box((s*6.633,1.83,v),(.206,3.224,.152),timber)
        o.box((s*5.197,1.561,4.43),(2.726,2.825,.176),limestone)
        slats(o,s*5.197,.911,4.554,2.631,1.432,lite,seed=64+s)
        panel(o,s*5.197,1.942,4.58,2.421,1.414,lite,glaze,new)
    for x in [-6.511,-3.842,-.704,1.323,3.842,6.511]:
        o.box((x,1.814,4.572),(.191,3.257,.221),old)
        o.box((x,.304,4.558),(.242,.29,.282),iron)
        if not lite:
            for h in [.52,2.54]:
                o.box((x,h,4.557),(.201,.058,.26),brass)
                o.rod((x,h,4.687),(x,h,4.702),.017,iron,8)
    # Behind the noren a deep reveal contains a sliding entrance,
    # stacked display tins, a packing shelf and the service counter.
    slats(o,0,1.57,2.156,7.977,2.663,lite,seed=237,light=17)
    o.box((.285,.258,3.557),(7.972,.071,2.846),new)
    panel(o,.332,1.443,3.808,1.849,2.279,lite,glaze,new)
    for side,x,w in [(-1,-2.278,2.927),(1,2.582,2.314)]:
        o.box((x,.668,4.16),(w,.867,.79),old)
        o.box((x,1.042,4.213),(w+.061,.109,1.11),new)
        if lite:continue
        slats(o,x,.627,4.564,w-.031,.71,lite,seed=int(x*42),light=17)
        for h in [.984,1.438,1.892,2.346]:
            o.box((x,h,2.378),(w-.137,.041,.311),new)
            for j in range(7):
                cx=x+(j-3)*w/8
                tint=[silk,matcha,new,iron,brass][int((h*4+j+side))%5]
                canister(o,cx,h+.023,2.39,.092,tint)
        o.box((x,2.756,3.76),(w-.347,.043,.127),warmth)
        for j in range(5):
            canister(o,x+(j-2)*.211,1.103,4.373,.097,[lacquer,brass,matcha,old,indigo][j],True)
        o.box((x+side*(w*.5-.377),1.341,4.375),(.402,.49,.091),old,(.074,0,0))
        sign(o,x+side*(w*.5-.377),1.35,4.447,.388,.447,(680,602,1024,1024),board)
    for x in [-2.34,2.671]:
        o.box((x,2.563,4.573),(2.821 if x<0 else 2.218,.529,.169),new)
    o.box((.333,2.66,4.582),(2.062,.372,.114),timber)
    o.box((0,2.922,4.878),(13.531,.242,.261),old)
    o.box((0,3.124,4.821),(13.312,.198,.443),limestone)
    if not lite:
        for j in range(28):
            o.box(((j-13.5)*.477,3.162,4.889),(.069,.467,.401),timber)
        for j in range(39):
            o.box(((j-19)*.352,3.372,5.127),(.094,.151,1.159),old,(.176,0,0))
    # A short hanging curtain keeps the large gold nameboard clear.
    o.rod((-1.116,2.887,4.99),(1.772,2.887,4.99),.026,brass,9)
    banner(o,.327,2.373,4.989,2.574,.876,(384,384,1024,602),5,7,lite)
    placard(o,-2.386,2.561,4.731,2.495,.592,(0,208,670,380),old,True)
    placard(o,2.573,2.588,4.763,1.371,.59,(670,208,1024,380),old,True)
    for x in [-6.423,-3.847,3.851,6.427]:
        lightbox(o,x,2.349,5.138,lite)
    for x in [-6.16,6.179]:
        o.rod((x,2.886,4.627),(x,2.886,5.139),.038,iron,7)
    for j in range(3):
        o.box((.117,.039+.041*j,5.581-j*.267),(8.185,.081+.083*j,.287),plinth)
    if not lite:
        for s in [-1,1]:
            o.pipe([(7.04*s,3.346,5.655),(7.04*s,2.849,5.655),(6.811*s,2.611,4.586),(6.811*s,.377,4.586),(6.811*s,.161,4.739)],.061,iron,10)
            for k in [.61,1.48,2.231]:
                o.rod((s*6.813,k,4.587),(s*6.813,k+.041,4.587),.076,brass,10)
    kawara(o,15.173,11.087,3.529,2.681,tile,lite)
    return o

def parasol(o,x,z,lite):
    o.rod((x,0,z),(x,.211,z),.307,plinth,11,.256)
    o.rod((x,.155,z),(x,2.836,z),.042,timber,11)
    o.rod((x,2.491,z),(x,2.84,z),.091,old,11)
    n=18 if lite else 42
    def at(a,r,h):return (x+cos(a)*r,h,z+sin(a)*r)
    shape=[(.073,2.763),(.608,2.613),(1.331,2.358),(1.564,2.269),(1.641,2.254)]
    for j in range(n):
        path=[]
        for r,h in shape:
            path.append([at(tau*(j+i*.5)/n,r,h-(.017*r if i==1 else 0)) for i in range(3)])
        o.patch(path,silk if j%2 else wax,(0,1,0))
        if lite:continue
        a=tau*j/n
        o.pipe([at(a,r,h-.016) for r,h in shape],.012,timber,5)
        o.rod((x,1.948,z),at(a,.761,2.508),.011,new,5)
        o.rod(at(a,1.612,2.25),at(a,1.684,2.241),.018,old)
    o.rod((x,1.847,z),(x,2.001,z),.074,new,11)
    o.rod((x,2.791,z),(x,2.836,z),.139,ink,13)

def kyusu(o,x,z,y):
    o.profile((x,y,z),(0,1,0),[(0,.081),(.034,.103),(.091,.122),(.149,.107),(.177,.063),(.183,.086),(.189,.086),(.202,.031)],terracotta,21,True)
    o.rod((x-.083,y+.116,z),(x-.23,y+.152,z),.031,old,9,.046)
    o.profile((x+.021,y+.082,z+.071),(.414,.65,.744),[(0,.051),(.083,.032),(.105,.024),(.123,.027)],terracotta,12)
    o.oval((x,y+.21,z),(.021,.022,.021),terracotta,10,5)

def patio(lite):
    o=Model()
    for s in [-1,1]:
        x=s*5.517
        parasol(o,x,7.986,lite)
        for t in [-1,1]:
            z=8.054+.539*t
            for k in [-.781,.781]:
                o.box((x+k,.206,z),(.084,.407,.425),old)
                o.box((x+k,.051,z),(.162,.083,.492),timber)
            o.box((x,.203,z),(1.974,.089,.066),timber)
            o.box((x,.396,z),(2.297,.127,.571),new)
            o.box((x,.456,z),(2.188,.058,.521),silk,bevel=.027 if not lite else 0)
            if not lite:
                for a in [-1,1]:o.box((x+a*1.092,.373,z),(.042,.246,.521),silk)
        if not lite:
            o.box((x-.731,.498,7.51),(.572,.027,.434),old)
            kyusu(o,x-.833,7.51,.515)
            for k in [-1,1]:
                o.profile((x-.548,.515,7.513+.091*k),(0,1,0),[(0,.031),(.024,.052),(.096,.061),(.096,.057),(.067,.056)],seiji,12)
                o.rod((x-.548,.581,7.513+.091*k),(x-.548,.583,7.513+.091*k),.055,matcha,12)
    for t in [-1,1]:
        x=3.378*t
        for side in [-1,1]:
            for k in [-1,1]:
                o.box((x+k*.338,.683,6.759+.206*side),(.066,1.436,.073),(old if side<0 else new),(side*-.307,0,0))
        o.box((x,.843,6.961),(.871,.963,.095),timber,(-.06,0,0))
        sign(o,x,.843,7.042,.771,.926,(680,602,1024,1024),board)
        o.rod((x-.455,1.371,6.786),(x+.451,1.371,6.786),.03,metal)
    for x in [-4.888,4.831]:
        o.box((x,.079,5.131),(1.56,.135,.789),timber)
        for k in range(3):
            y=.153
            u=x+(k-1)*.494
            o.rod((u,y,5.149),(u,.794,5.149),.225,new,14,.239)
            for height in [.199,.339,.651,.766]:o.rod((u,height,5.149),(u,height+.032,5.149),.244,ink,16)
            if not lite:
                o.rod((u,.777,5.149),(u,.842,5.149),.251,old,18)
                for j in range(16):
                    a=j*tau/16
                    o.rod((u+.222*sin(a),y,5.149+.222*cos(a)),(u+.239*sin(a),.774,5.149+.239*cos(a)),.009,timber,5)
                sign(o,u,.51,5.395,.311,.214,(384,602,680,797),board)
    return o

def ridgeShed(o,w,d,h,rise,m,lite=False,split=.5):
    # Rolled metal roof panels with raised standing seams and vented peak.
    x=w*.5;front=d*.5;ridge=d*(.5-split)
    for side in [-1,1]:
        run=abs(front*side-ridge)
        a=side*atan2(rise,run)
        length=sqrt(run**2+rise**2)
        o.panel([(x*side,h,-front),(x*side,h,front),(x*side,h+rise,ridge)],m,(side,0,0))
        o.box((0,h+.5*rise,(front*side+ridge)*.5),(w+.746,.119,length+.775),m,(a,0,0))
        o.box((0,h-.07,(front+.303)*side),(w+.827,.228,.157),iron)
        for sx in [-1,1]:
            o.box((sx*(x+.366),h+.5*rise,(front*side+ridge)*.5),(.132,.261,length+.875),m,(a,0,0))
        if not lite:
            n=round(w/.491)
            for i in range(n+1):
                o.box((w*(i/n-.5),h+.5*rise+.079,(front*side+ridge)*.5),(.031,.069,length+.783),m,(a,0,0))
            for j in range(ceil(w/1.5)):
                o.box((-x+.196+j*1.5,h-.147,(front+.123)*side),(.082,.084,.437),iron)
    o.box((0,h+rise+.113,ridge),(w+.931,.139,.386),m)

def shutter(o,x,y,z,w,h,lite,paint=zinc):
    o.box((x,y,z),(w+.166,h+.193,.152),iron)
    o.box((x,y,z+.096),(w,h,.081),paint)
    for s in [-1,1]:
        o.box((x+s*(w*.5+.083),y,z+.129),(.153,h+.261,.171),aluminium)
    o.box((x,y+.5*h+.093,z+.173),(w+.412,.347,.383),paint)
    o.box((x,y-.5*h+.026,z+.171),(w,.061,.075),iron)
    if not lite:
        n=round(h/.144)
        for j in range(1,n):
            o.box((x,y+h*(j/n-.5),z+.141),(w,.019,.027),paint,(.171,0,0))
        for s in [-1,1]:
            u=x+s*(w*.5-.533)
            o.box((u,y-h*.39,z+.156),(.171,.067,.019),iron)
            o.box((u,y-h*.387,z+.167),(.17,.026,.027),metal)
        o.box((x+w*.5+.283,y-h*.168,z+.174),(.085,.176,.061),iron)
        for i,t in enumerate([teal,red,black]):
            o.rod((x+w*.5+.283,y-h*.168+i*.052-.054,z+.199),(x+w*.5+.283,y-h*.168+i*.052-.054,z+.211),.016,t)

def dryer(o,x,z,lite,scale=1):
    start=len(o.v)
    o.box((0,.156,0),(2.021,.313,1.783),plinth)
    for s in [-1,1]:
        for t in [-1,1]:
            o.box((s*.611,.924,t*.501),(.106,1.681,.089),teal)
            o.box((s*.611,.351,t*.501),(.159,.083,.133),metal)
    o.profile((0,0,0),(0,1,0),[(.467,.235),(.651,.247),(1.247,.843),(1.382,.864),(4.722,.864),(4.891,.746),(5.25,.271),(5.465,.271)],zinc,12 if lite else 26,True)
    o.pipe([(0,5.426,0),(0,5.742,0),(0,5.902,-.11),(0,5.99,-.311),(0,5.99,-2.27),(0,5.841,-2.529),(0,4.232,-2.777)],.221,aluminium,11 if lite else 19)
    for h in [1.316,3.013,4.746]:
        o.rod((0,h,0),(0,h+.109,0),.893,metal,16 if lite else 28)
    if not lite:
        o.rod((0,1.472,.061),(0,1.472,-2.364),.122,metal,11)
        for i in range(12):
            h=1.237+.318*i
            o.rod((.608,h+.163,.712),(.955,h+.163,.209),.019,metal,7)
        for x1,z1 in [(.603,.716),(.958,.189)]:
            o.rod((x1,.898,z1),(x1,5.098,z1),.027,aluminium,8)
        o.rod((0,2.461,.802),(0,2.461,.938),.226,aluminium,16)
        o.rod((0,2.461,.928),(0,2.461,.944),.164,black,16)
        for h in [1.342,3.042,4.773]:
            for j in range(12):
                a=tau*j/12
                o.rod((.876*sin(a),h,.876*cos(a)),(.915*sin(a),h,.915*cos(a)),.027,metal,6)
        o.pipe([(-.231,.841,.102),(-.686,.82,-.082),(-.859,.463,-.369),(-.859,.489,-2.651)],.085,teal,9)
    for i in range(start,len(o.v)):
        p=o.v[i]
        o.v[i]=(x+p[0]*scale,p[1]*scale,z+p[2]*scale)

def crate(o,x,y,z,lite,paint=teal):
    o.box((x,y+.158,z),(.638,.314,.481),paint,bevel=.024 if not lite else 0)
    o.box((x,y+.308,z),(.653,.033,.498),paint)
    o.box((x,y+.281,z+.242),(.166,.036,.012),shadow)
    if lite:return
    for a in range(8):
        o.box((x+(a-3.5)*.08,y+.161,z+.242),(.016,.258,.016),paint)
        for k in range(3):o.box((x+(a-3.5)*.08,y+.078+k*.063,z+.237),(.041,.031,.014),ink)
    o.box((x,y+.014,z),(.601,.037,.447),ink)
    o.box((x,y+.328,z),(.611,.008,.454),jade)

def works(lite):
    o=Model()
    w=15.963;d=12.813;h=6.534;r=1.974;z=d*.5
    o.box((0,.218,0),(w+.165,.601,d+.189),plinth)
    o.box((0,h*.5+.169,-1.133),(w,h-.279,d-2.266),cream)
    o.box((0,4.791,z-1.09),(w,3.557,2.173),cream)
    for side in [-1,1]:
        x=side*w*.5
        o.box((x,1.777,z-1.136),(.163,3.026,2.312),cream)
        start=len(o.v)
        for j in range(4):
            panel(o,(j-1.5)*2.982,4.184,.055,2.596,.952,lite,glass,metal,False)
        move(o,start,x,0,0,side*pi*.5)
        for j in [-1,1]:
            o.box((x,3.291,z*j),(.221,h,.206),iron)
            o.rod((x+side*.162,.112,z*j),(x+side*.162,6.389,z*j),.087,metal,10)
    ridgeShed(o,w,d,h,r,jade,lite,.337)
    # Long ventilator above the steam line.
    o.box((0,8.449,2.114),(10.402,.927,1.176),cream)
    for side in [-1,1]:
        o.box((0,8.527,2.114+side*.59),(9.963,.583,.074),ink)
        if not lite:
            for j in range(4):
                o.box((0,8.312+.147*j,2.114+side*.661),(9.963,.039,.178),metal,(side*.329,0,0))
    for x in [-5,-2.5,0,2.5,5]:
        o.box((x,8.489,2.114),(.083,.971,1.393),zinc)
    o.box((0,8.996,2.114),(10.946,.171,1.694),jade)
    for x in [-6.633,6.488]:
        o.rod((x,7.169,1.367),(x,9.42,1.367),.354,metal,14)
        o.rod((x,9.363,1.367),(x,9.729,1.367),.352,ink,16)
        o.rod((x,9.673,1.367),(x,9.906,1.367),.527,zinc,16,.164)
        if not lite:
            for j in range(7):
                a=tau*j/7
                u=x+.371*sin(a);v=1.367+.371*cos(a)
                o.rod((u,9.335,v),(u,9.711,v),.037,zinc,6)
            for y in [8.668,9.296]:o.rod((x,y,1.367),(x,y+.071,1.367),.41,zinc,16)
    for i in range(5):
        x=(i-2)*3.164
        panel(o,x,4.18,z+.117,2.742,.911,lite,glass,metal,False)
    placard(o,.61,5.554,z+.262,7.174,1.363,(0,0,1024,208),ink,True)
    for x in [-2.387,.599,3.595]:
        o.box((x,6.326,z+.643),(.094,.09,.706),ink)
        o.box((x,6.281,z+1.036),(.499,.122,.243),metal)
        o.box((x,6.204,z+1.036),(.428,.036,.194),neon)
    for x in [-5.63,1.107,5.341]:
        o.box((x,1.756,z-1.106),(4.931 if x==-5.63 else 4.062,3.12,2.221),cream)
    shutter(o,1.172,1.761,z+.055,3.266,2.454,lite,warm)
    shutter(o,5.378,1.767,z+.055,3.417,2.447,lite,zinc)
    dryer(o,-6.585,z+1.091,lite)
    dryer(o,-4.399,z+1.016,lite,.887)
    o.box((-2.104,1.731,z-2.223),(2.228,2.418,.144),shadow)
    o.box((-2.046,2.861,z-.812),(2.324,.157,2.144),neon)
    o.box((2.987,3.141,z+.873),(10.006,.168,1.929),teal,(.091,0,0))
    o.box((2.989,3.027,z+1.841),(10.029,.237,.109),metal)
    o.box((2.021,.195,z+.926),(11.808,.468,1.867),plinth)
    for x in [-.881,3.14,7.717]:
        o.box((x,1.754,z+1.658),(.136,2.791,.157),ink)
        o.box((x,.829,z+1.658),(.187,.886,.206),yellow)
        o.box((x,2.881,z+.686),(1.362,.061,.201),neon)
    placard(o,3.124,1.836,z+.307,.523,.472,(384,797,680,1024),ink)
    if not lite:
        for x in [-.922,3.131,7.607]:
            o.rod((x,2.707,z+1.677),(x+.337,3.044,z+1.685),.041,ink)
            for k in range(3):o.box((x,.526+.249*k,z+1.658),(.202,.101,.219),tire)
        for side in [-1,1]:
            for k in range(3):
                crate(o,-2.209+side*.344,.426+k*.338,z+.787,False,yellow if k==2 else teal)
        for k in range(3):
            crate(o,-2.088,.439+k*.338,z-.671,False,cobalt)
        for x in [-2.447,-1.644]:
            o.box((x,1.137,z-1.678),(.681,1.331,.754),metal)
            o.box((x,1.651,z-1.267),(.491,.254,.084),zinc)
        for i in range(8):
            x=-3.382+i*1.479
            o.box((x,.356,z+1.877),(.641,.147,.059),yellow if i%2 else black)
        o.box((-.989,2.05,z+.414),(.174,.48,.372),metal)
        for x in [-7.52,-4.76,-3.135,4.69,6.31,7.554]:
            o.box((x,5.579,z+.061),(.078,1.55,.103),cream)
    return o

def hut(kind,lite):
    o=Model()
    width=[6.148,7.518,6.753][kind]
    depth=[4.875,5.917,5.638][kind]
    height=[2.856,3.244,3.528][kind]
    pitch=[1.297,1.477,.811][kind]
    roof=[berry,jade,coal][kind];siding=[sky,sand,cream][kind]
    x=width*.5;z=depth*.5
    o.box((0,.083,0),(width+.074,.391,depth+.147),plinth)
    o.box((0,(height+.243)*.5,0),(width,height-.243,depth),siding)
    ridgeShed(o,width,depth,height,pitch,roof,lite,[.5,.5,.781][kind])
    for s in [-1,1]:
        a=len(o.v)
        if kind==1:
            slats(o,0,.851,.021,depth,1.147,lite,seed=140)
            panel(o,0,2.115,.043,depth-.616,1.013,lite,glaze,iron,False)
        else:
            for j in [-1,1]:
                panel(o,depth*j*.237,1.841,.071,depth*.417,1.074,lite,glass,metal,False)
        move(o,a,s*x,0,0,s*pi*.5)
        for t in [-1,1]:
            o.box((s*x,height*.5,t*z),(.151,height,.163),iron)
            o.rod((s*(x+.091),.132,t*z),(s*(x+.091),height-.077,t*z),.057,metal,7)
    if kind==2:
        shutter(o,-.217,1.561,z+.113,3.921,2.688,lite,sky)
        panel(o,x-.814,1.481,z+.041,1.147,2.301,lite,glaze,aluminium,False)
        dryer(o,-x-.974,z-.391,lite,.758)
        o.box((0,3.215,z+.523),(width+.161,.152,1.102),teal,(.127,0,0))
        placard(o,-x+.383,1.723,z+.18,.636,.523,(384,797,680,1024),metal)
    elif kind==1:
        shutter(o,-1.917,1.36,z+.052,2.943,2.193,lite,metal)
        slats(o,1.831,1.67,z+.072,3.791,2.743,lite)
        panel(o,1.853,1.713,z+.126,3.146,1.324,lite,glaze,new)
        o.box((1.791,2.499,z+.572),(4.048,.157,1.293),jade,(.218,0,0))
        o.box((1.832,.376,z+.468),(3.722,.219,.816),new)
        if not lite:condenser(o,3.161,.717,z+.361)
    else:
        slats(o,-1.426,1.389,z+.043,3.183,2.372,lite,238)
        panel(o,-1.41,1.473,z+.115,2.574,1.363,lite,glaze,metal,False)
        shutter(o,1.493,1.363,z+.127,2.132,2.128,lite,sand)
        if not lite:
            condenser(o,-1.05,.429,z+.37)
            for j in range(3):crate(o,-2.424,.026+j*.338,z+.389,False,teal)
        o.rod((-2.719,.079,-1.193),(-2.719,4.806,-1.193),.164,metal,8)
        o.rod((-2.719,4.762,-1.193),(-2.719,4.883,-1.193),.222,iron,10,.038)
    o.box((0,height-.237,z+.28),(.694,.097,.382),metal)
    o.box((0,height-.301,z+.28),(.641,.041,.316),neon)
    return o

def models():
    for lite in [False,True]:
        end='_lite' if lite else ''
        yield 'teaShop'+end,tea_shop(lite)
        yield 'teaAnnex'+end,patio(lite)
        yield 'teaWorks'+end,works(lite)
        for k in range(3):yield 'teaHouse'+str(k)+end,hut(k,lite)
    for k in range(3):yield 'teaFlag'+str(k),flag(k)
