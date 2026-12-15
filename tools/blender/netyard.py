"""Working areas on the uphill side of Tsubaki, and racks overlooking the lake."""
from seaside import *
from isaribi import flange,gelcoat
from math import pi,cos,sin

coldRoom=mat('d2d5c8',.517,.231,166)
aqua=mat('477777',.464,.281,166)
zinc=mat('747977',.37,.475,166)
insulator=mat('e4ebd1',.274,.102)
grid=mat('142b32',.744,.037)
twine=mat('437566',.746,0,163)
brine=mat('767a71',.809,0,195)
kelp=mat('242c1f',.775,.02)
shade=mat('27322c',.81,.061)
wax=mat('e6b831',.382,.123,166)
bollard=mat('d56f28',.346,.271,166)

def shelter(lite):
    o=Model()
    # The rear wind screen leaves room below the first rail for drainage.
    o.box((0,.177,-.752),(5.751,.374,.246),stained)
    for u in [-2.809,0,2.809]:
        for z in [-.75,1.627]:
            if z>0 and not u:continue
            o.box((u,.192,z),(.281,.413,.291),riverstone)
            o.box((u,1.597,z),(.157,2.527,.158),walnut)
            o.box((u,.481,z),(.168,.241,.179),flange)
            if not lite:
                for y in [.42,.541]:
                    o.rod((u,y,z+.084),(u,y,z+.097),.018,pewter,6)
            if u:
                o.rod((u,2.04,z),(u*.77,2.731,z),.081,old,6)
                o.rod((u,2.107,z),(u,2.685,z+(.539 if z<0 else -.539)),.075,old,6)
        o.box((u,2.713,.438),(.193,.171,3.102),board)
    for v in [-.749,1.628]:
        o.box((0,2.817,v),(6.338,.163,.177),old)
    for s in [-1,1]:
        panel(o,1.408*s,1.473,-.728,2.619,2.144,lite,glass,board,False)
        for y in [.415,1.074,2.413]:o.box((s*1.382,y,-.609),(2.823,.089,.141),timber)
        if not lite:
            for i in range(9):
                o.box((s*(.237+.291*i),.721,-.571),(.177,.631,.047),ironwood if i%4 else walnut)
        o.box((s*2.816,.379,.443),(.108,.551,2.363),ironwood)
        for h in [.511,.994,1.671]:
            o.box((s*2.809,h,.391),(.091,.074,2.442),timber)
        for j in range(11):
            o.box((s*2.805,1.426,-.521+j*.187),(.064,1.592,.064),board)
    k=len(o.v)
    kawara(o,6.881,3.638,3.146,.843,blueTile,lite,0)
    move(o,k,z=.44)
    for j in [-1,1]:
        o.box((1.383*j,2.681,1.535),(1.537,.128,.261),iron)
        o.box((1.383*j,2.611,1.56),(1.452,.058,.14),warm)
    plaque(o,-1.366,1.817,-.446,1.903,.954,(512,512,1024,768),lite,board,printInk)
    for i in range(3):flyer(o,.754+i*.633,1.807,-.461,.591,[2,1,3][i],lite)
    plaque(o,0,2.803,2.196,2.704,.338,legend(7),lite,timber,printInk)
    for s in [-1,1]:
        o.rod((s*1.164,2.792,1.636),(s*1.164,2.792,2.196),.035,iron,6)
    return o

# On the sheltered balconies the clothes hang from their own frames.
# A garment's origin stays on the line even when the hem billows.
def airing(index,lite):
    o=Model()
    palette=[mat(c,.813,0,163) for c in ['d2dddc','667893','bac3a8','c1684d','36898d','9b9cb2','e7e4d9','2c4663']]
    for s in [-1,1]:
        u=s*1.832
        o.rod((u,.341,-.684),(u,.003,-.047),.028,iron,8)
        o.rod((u,.014,-.684),(u,.003,.047),.026,zinc,8)
        o.box((u,.163,-.713),(.114,.445,.058),pewter)
        hoop(o,u,.004,0,.052,.011,pewter,10)
    o.rod((-1.994,.011,0),(1.993,.011,0),.022,ali,10)
    for t in [-1,1]:o.rod((1.969*t,.011,0),(2.023*t,.011,0),.033,aqua,8)
    styles=[[(0,.707,1.035,0),(4,.605,.863,1),(6,.482,.734,1),(3,.699,.997,0)],
            [(5,.613,.733,1),(0,.753,1.024,0),(7,.713,.792,1),(2,.691,.922,0)],
            [(1,.737,.871,1),(6,.622,.961,0),(4,.551,.833,0),(0,.564,.857,1)]][index]
    for k,(colour,w,h,tee) in enumerate(styles):
        x=(k-1.5)*.844
        center=palette[colour]
        # A shirt narrows in two rows below its sleeves. Towels are
        # folded over the rail and held at the two corners with pegs.
        if tee:
            o.pipe([(x-.257,-.177,0),(x,-.089,0),(x+.257,-.177,0),(x-.257,-.177,0)],.011,ali,5)
            o.pipe([(x,-.13,0),(x,.018,0),(x,.049,-.018),(x,.039,-.061),(x,-.007,-.057)],.008,pewter,5)
            outline=[(0,.36),(.032,.47),(.149,.988),(.337,1),(.343,.69),(.92,.73),(1,.763)]
        else:
            outline=[(0,1),(.073,.979),(.369,.972),(.814,1),(.872,1),(.947,1),(1,.986)]
            for s in [-1,1]:
                o.box((x+s*w*.394,.017,.011),(.022,.11,.071),wax if k%2 else rice,(.12,0,.124*s))
        rows=[]
        columns=5 if lite else 16
        for v,span in outline:
            def point(i):
                u=i/columns-.5
                neck=(.067+.134*abs(u)) if tee else 0
                drop=v*h+neck*(1-v)
                slope=.015*(k-1.5)*u*v
                fold=.017*sin(23*u+index+v)+.009*cos(35*u-1.7*v)
                return (x+u*w*span+.031*v*v*cos(k*4.718),-drop+slope,.016+fold*(.387+.883*v)+.049*v*sin(index+k*7.68))
            rows.append([point(i) for i in range(columns+1)])
        def stripe(j,i):
            if tee and k%2==1 and j==2:return palette[6]
            return palette[(colour+1)%8] if not tee and j==4 else center
        o.patch(rows,stripe,(0,0,1))
        if not tee:
            o.patch([rows[0],[(u,-.271,v-.047) for u,y,v in rows[1]]],center,(0,0,-1))
    return o

# A hung gill net has slack across the top and curved lower edges.
# Each diagonal passes through the neighbouring line at a common knot.
def rack(lite):
    o=Model()
    for s in [-1,1]:
        x=2.066*s
        o.box((x,.085,0),(.514,.216,.746),stained,bevel=0 if lite else .028)
        for j in [-1,1]:
            o.rod((x,.155,j*.282),(x,2.155,-j*.042),.046,bamboo,7,.038)
        o.rod((x,.407,0),(x*.768,1.927,.034),.026,zinc,7)
        o.rod((x,1.891,0),(x,2.184,0),.063,rope,9)
    o.rod((-2.239,2.05,0),(2.247,2.05,0),.042,chestnut,9)
    n=16 if lite else 29
    rows=7 if lite else 12
    def loop(i,j):
        t=i/n;v=j/rows
        f=sin(t*pi)
        sag=.162*f+.185*f*sin(6.283*t)
        gap=.258*abs(cos(t*8.124))
        reach=(1-v)*.983+v*.874
        fold=.139*sin(t*9.434-.369)*v+.046*sin(43.117*t+v)*(.25+v)
        return ((t-.5)*4.003*reach+.048*v*v,2.014-sag*(1-v*.57)-(1.431+gap)*v,fold+.046)
    for j in [0,rows]:
        o.pipe([loop(i,j) for i in range(n+1)],.013 if j else .021,rope if j==0 else net,6)
    for i in range(n+1):
        for j in range(rows):
            if (i+j)%2==1:continue
            if not lite and j and i not in [0,n]:o.oval(loop(i,j),(.012,.011,.012),twine,5,3)
            for s in [-1,1]:
                if i+s<0 or i+s>n:continue
                o.rod(loop(i,j),loop(i+s,j+1),.009 if lite else .0058,net if s>0 else twine,4,caps=False)
    for i in range(12):
        t=n*(i+.5)/12
        x,y,z=loop(t,0)
        o.oval((x,y,z),(.097,.063,.063),float if i%4 else orange,7,4)
        if i%3==1:
            o.rod((x,y,z),(x,2.073,0),.011,rope,5)
            if not lite:o.rod((x-.031,2.045,0),(x+.031,2.045,0),.055,rope,8)
        if not lite:
            x,y,z=loop(t,rows)
            o.oval((x,y,z),(.051,.033,.042),iron,7,4)
    for i in range(3):
        crate(o,-1.457,i*.239,.462,[lake,pearl,aqua][i],not lite)
    for k in range(4):
        x=1.094+.326*(k%2);z=.419+.313*(k//2)
        o.oval((x,.166,z),(.168,.167,.166),orange if k%3 else harborBlue,9,6)
        if not lite:
            hoop(o,x,.183,z,.151,.011,rope,13,pi*.5)
            o.rod((x,.304,z),(x,.372,z+.01),.036,rubber,8)
    if not lite:
        coil(o,.121,.024,.516,.394,5)
        coil(o,-.593,.028,.483,.287,6,net)
    return o

harborBlue=mat('508d99',.419,.153,166)
def refrigeration(o,x,y,z,lite):
    o.box((x,y,z),(1.961,1.034,.921),pearl,bevel=0 if lite else .039)
    for s in [-1,1]:
        u=x+.465*s
        o.box((u,y-.551,z),(.128,.119,1.04),flange)
        o.rod((u,y,z+.448),(u,y,z+.471),.424,zinc,18)
        o.rod((u,y,z+.463),(u,y,z+.478),.386,grid,18)
        if lite:continue
        for r in [.19,.274,.331,.391]:hoop(o,u,y,z+.515,r,.009,pewter,23)
        o.rod((u,y,z+.472),(u,y,z+.519),.088,iron,13)
        for j in range(6):
            a=j*tau/6
            o.rod((u,y,z+.513),(u+cos(a)*.415,y+sin(a)*.415,z+.517),.008,ali,6)
            o.oval((u+.18*cos(a),y+.18*sin(a),z+.492),(.172,.056,.016),flange,8,4,(0,0,a-.224))
    if not lite:
        o.pipe([(x+.963,y+.18,z),(x+1.166,y+.18,z),(x+1.221,y,z),(x+1.221,y-.451,z-.068),(x+1.221,y-.452,z-.884)],.047,iron,7)

def coOp(lite):
    # Local +Z faces the road. The cold room sits behind the open bay.
    # All loading equipment is set back from the pedestrian route.
    o=Model()
    rng=Random(6114).random
    o.box((0,.116,-1.043),(19.137,.251,8.119),brine)
    o.box((0,.314,-1.951),(18.928,.302,6.005),stained)
    o.box((0,2.076,-1.831),(18.68,3.662,6.169),coldRoom)
    o.box((0,1.916,1.241),(18.827,3.324,.181),aqua)
    for s in [-1,1]:
        o.box((9.304*s,1.96,.588),(.18,3.602,7.788),coldRoom)
        o.box((9.311*s,.578,.601),(.256,.731,7.817),stained)
        o.box((9.341*s,2.181,4.467),(.251,3.876,.242),lake)
        if not lite:
            for i in range(34):
                o.box((9.417*s,2.307,4.329-i*.252),(.054,2.837,.038),pearl)
        k=len(o.v)
        panel(o,0,2.434,.146,3.691,.987,lite,glass,iron,False)
        move(o,k,9.311*s,0,-1.818,s*pi*.5)
    # The loading face has two roller shutters at different heights.
    for i,u in enumerate([-3.738,.527,4.787]):
        o.box((u,1.967,1.398),(4.032,3.366,.151),grid)
        o.box((u,3.559,1.648),(4.211,.374,.644),coldRoom)
        for s in [-1,1]:
            o.box((u+s*1.949,1.91,1.568),(.151,3.193,.244),zinc)
        low=[2.823,.477,1.487][i]
        o.box((u,(low+3.433)/2,1.513),(3.79,3.433-low,.091),pearl if i!=2 else harborBlue)
        o.box((u,low,1.548),(3.864,.088,.137),iron)
        if not lite:
            for j in range(int((3.434-low)/.122)):
                o.box((u,3.409-j*.122,1.558),(3.787,.024,.023),zinc if i!=2 else aqua)
        if i==1:continue
        for shelf in range([3,0,2][i]):
            y=.302+shelf*.806
            o.box((u,y,1.913),(3.676,.087,.881),iron)
            for q in range(6):
                h=.395+(q%3)*.097;w=.464+.098*rng()
                x=u+(q-2.5)*.594
                o.box((x,y+.043+h*.5,1.983+(.5-rng())*.082),(w,h,.663),[rice,lake,pearl,insulator,aqua,riverstone][(q+shelf)%6])
                o.box((x,y+.043+h,1.958),(w+.023,.044,.728),pearl if q%3 else coldRoom)
                if not lite:
                    o.box((x,y+.271,2.363),(.263,.124,.018),gelcoat)
                    sign(o,x,y+.267,2.373,.241,.079,ticket(4+shelf%3),notice)
    o.box((-7.43,1.914,1.401),(3.126,3.127,.287),white)
    panel(o,-7.883,1.553,1.566,1.655,2.309,lite,cold,iron,False)
    plaque(o,-6.333,2.021,1.709,1.109,.367,ticket(7),lite,aqua)
    # Small staircase at the service door, textured curb, loading ramp.
    o.box((-7.876,.241,3.131),(2.049,.519,3.208),stained)
    o.box((-7.876,.159,4.841),(2.172,.311,.49),riverstone)
    o.box((-7.876,.081,5.176),(2.198,.167,.388),brine)
    for u in [-8.906,-6.846]:
        for z in [2.537,4.712,5.312]:o.rod((u,.016,z),(u,1.57 if z<5 else 1.222,z),.033,pewter,9)
        o.pipe([(u,1.564,2.537),(u,1.564,4.672),(u,1.497,4.813),(u,1.206,5.311)],.042,ali,9)
    o.box((.502,.115,3.726),(3.562,.043,1.494),zinc,(.153,0,0))
    for u in [-1.258,2.271]:
        o.box((u,.147,3.728),(.052,.084,1.492),wax,(.153,0,0))
    # Masts, knee braces, black and yellow bumpers, and roof trusses.
    for u in [-5.872,-1.61,2.675,6.933]:
        o.box((u,2.091,4.331),(.19,4.182,.173),aqua)
        o.box((u,.241,4.331),(.412,.49,.398),stained,bevel=0 if lite else .026)
        o.box((u,3.892,-.263),(.158,.183,9.728),iron)
        o.rod((u,3.034,4.322),(u,3.892,3.24),.062,zinc,6)
        for k in range(6):
            o.box((u,.526+.147*k,4.351),(.214,.148,.217),grid if k%2 else wax)
        o.box((u,4.235,4.671),(.108,.819,.094),iron)
    for j in range(5):
        o.box((0,3.969,-4.921+2.371*j),(19.854,.163,.147),zinc)
    for j in range(3):
        u=j*5.997-5.981
        o.box((u,3.853,4.473),(1.564,.106,.243),pearl)
        o.box((u,3.783,4.573),(1.382,.078,.181),lit)
    for t in [-1,1]:
        o.box((0,4.563,t*2.62),(20.096,.136,5.318),aqua,(t*.182,0,0))
        if not lite:
            for j in range(74):
                o.box(((j-36.5)*.272,4.641,t*2.622),(.054,.055,5.326),harborBlue,(t*.182,0,0))
        x=9.304*t
        o.panel([(x,3.732,-4.783),(x,3.732,4.774),(x,4.944,0)],coldRoom,(t,0,0))
        o.box((0,4.013,5.161*t),(20.121,.357,.211),coldRoom)
        o.box((t*9.808,2.004,4.873),(.179,4.113,.121),zinc)
        if not lite:
            o.rod((t*9.85,.436,4.868),(t*9.85,1.327,4.868),.118,iron,9)
    o.rod((-10.08,5.013,0),(10.08,5.013,0),.088,pearl,10)
    plaque(o,-.289,4.562,5.398,6.391,1.598,(512,384,1024,512),lite,aqua,printLit)
    for x in [-2.741,2.113]:
        o.box((x,4.698,5.101),(.137,1.228,.334),iron)
        o.rod((x,4.911,5.152),(x,5.157,4.293),.047,iron,6)
    for j in range(2):refrigeration(o,8.203,.657+j*1.243,2.05,lite)
    # A portable scale and insulated tubs of fish wait at the loading lip.
    for j in range(3):
        for i in range([3,1,2][j]):
            x=4.105+j*.661
            z=4.296+.156*rng()
            h=i*.238
            if i==[2,0,1][j]:
                fishbox(o,x,h,z,j,lite)
            else:crate(o,x,h,z,pearl,not lite)
    for j in range(5):
        x=-4.864+j*.646
        n=2+(j*3)%4
        for i in range(n):
            crate(o,x,.237*i+.012,4.482-.394*(j%2),[aqua,lake,rice][j%3],not lite and i==n-1)
    o.box((3.39,.099,4.813),(.619,.221,.564),aqua)
    o.box((3.39,.214,4.813),(.627,.064,.557),pearl)
    o.rod((3.39,.151,4.583),(3.39,1.089,4.583),.034,zinc)
    o.box((3.39,1.043,4.583),(.42,.184,.102),zinc)
    o.box((3.39,1.043,4.646),(.346,.114,.021),grid)
    if not lite:
        coil(o,7.373,.021,4.384,.329,6)
        flyer(o,-6.292,1.269,1.596,.513,3)
        for j in range(3):
            u=-7.818+j*2.573
            o.box((u,2.102,-5.053),(2.236,1.155,.113),zinc)
    return o

def stock():
    for lite in [False,True]:
        suffix='_lite' if lite else ''
        for key,fn in [('tsubaCooler',coOp),('tsubaWait',shelter),('tsubaNet',rack)]:
            yield key+suffix,fn(lite)
        for k in range(3):yield 'tsubaClothes'+str(k)+suffix,airing(k,lite)
