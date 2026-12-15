"""Katsura railway, seven brick vaults with a stone cornice and a metre-gauge rack bed."""
from mesh import *
from math import hypot
from random import Random

pitch=26.36
radius=10.69
spring=7.985
depth=3.61
deck=22.047
brick=mat('ac6150',.839,0,181)
purple=mat('834539',.859,0,181)
soot=mat('864c3e',.857,0,183)
bed=mat('786652',.897,0,182)
lime=mat('c1b29d',.798,0,182)
sand=mat('aea18a',.885,0,182)
dark=mat('7f7569',.872,0,182)
coal=mat('4c4039',.922,0,182)
rim=[mat(code,.799,0,182) for code in ['a46653','b57360','a35641','b86f52','ab5f48','8c4938','a8624f','bb795f','a75c41','c47b5c']]
granite=[mat(code,.845,0,182) for code in ['979184','bfb39d','a59c8f','998e7f','97897b','9f927f','a39983']]
iron=mat('493e39',.649,.571,166)
rust=mat('84482b',.816,.491,166)
green=mat('657664',.576,.421,166)
bolt=mat('92785e',.487,.54,166)
track=mat('623f34',.53,.671,166)
timber=mat('48372a',.871,0,19)
moss=mat('807d44',.948,0,182)
lampLens=mat('ffd497',.388,.11,169,.985)
bronze=mat('715441',.467,.41,166)
gilt=mat('d7b483',.385,.499,166)

def tier(o,x,y,w,h,d,m,s=0,z=0,b=0):
    o.box((x,y,z*s),(w,h,d),m,bevel=b)

def band(o,x0,x1,y,h,d,m,lite):
    o.box(((x0+x1)*.5,y,0),(x1-x0,h,d*2),m,bevel=0 if lite else min(.026,h*.192))

def vault(o,lite,rng):
    # The vault is a real pitched barrel. The distance around its
    # soffit is the horizontal mortar coordinate, even at the crown.
    n=72 if not lite else 38
    def pos(theta,r,z):
        return r*cos(theta),spring+r*sin(theta),z
    rows=[];uv=[]
    for i in range(n+1):
        a=i*pi/n
        rows.append([pos(a,radius,v) for v in [-depth,depth]])
        uv.append([(a*radius,v) for v in [-depth,depth]])
    o.patch(rows,soot,lambda i,j:(-cos((i+.5)*pi/n),-sin((i+.5)*pi/n),0),True,uv)
    for s in [-1,1]:
        v=depth*s
        for i in range(n):
            a=i*pi/n;b=(i+1)*pi/n
            u1,y1,_=pos(a,radius,v)
            u2,y2,_=pos(b,radius,v)
            o.panel([(u1,y1,v),(u2,y2,v),(u2,deck-.485,v),(u1,deck-.485,v)],brick,(0,0,s))
        for j in [-1,1]:
            tier(o,j*(pitch*.5+radius)*.5,(spring+deck-.485)*.5,pitch*.5-radius,deck-.485-spring,.41,brick,s,depth-.218)
        # Two concentric courses with alternate joints. The outer lip
        # stands proud of the spandrel and catches a thin rain highlight.
        for row,(lo,hi,count) in enumerate([(radius-.037,radius+.627,103),(radius+.637,radius+1.225,97),(radius+1.22,radius+1.308,81)]):
            if lite and row==1:continue
            if lite and row==0:hi=radius+1.225
            if lite:count=43
            for i in range(count):
                gap=.00083 if not lite else 0
                a=pi*i/count+gap;b=pi*(i+1)/count-gap
                key=i==count//2 and row!=2
                ext=.085 if key else 0
                front=v+s*(.107+ext-.032*row+rng.uniform(-.012,.012))
                y0=lo-.113*int(key and not row)
                y1=hi+.156*int(key and row==1)
                cap=[pos(t,r,front) for t,r in [(a,y0),(b,y0),(b,y1),(a,y1)]]
                m=lime if key else sand if row==2 else rng.choice(rim)
                o.panel(cap,m,(0,0,s))
                if lite:continue
                for j in range(4):
                    t=(a+b)*.5
                    normal=[(-cos(t),-sin(t),0),(-sin(t),cos(t),0),(cos(t),sin(t),0),(sin(t),-cos(t),0)][j]
                    f,g=cap[j],cap[(j+1)%4]
                    o.panel([f,g,(g[0],g[1],v-s*.02),(f[0],f[1],v-s*.02)],m if j%2==0 else bed,normal)
        if not lite:
            # A fan of ruinous soot-darkened brick ends rings the opening.
            for i in range(39):
                a=(i+.11)*pi/39;b=(i+.89)*pi/39
                z=v+.0022*s
                top=radius+1.31+rng.uniform(.081,.218)
                o.panel([pos(t,r,z) for t,r in [(a,radius+1.27),(a,top),(b,top),(b,radius+1.27)]],rng.choice(rim),(0,0,s))

def trackbed(o,lite,rng):
    end=pitch*.5
    band(o,-end,end,deck-.451,.364,depth+.146,bed,lite)
    band(o,-end,end,deck-.274,.253,depth+.263,sand,lite)
    band(o,-end,end,deck-.104,.199,depth+.11,brick,lite)
    band(o,-end,end,deck+.037,.098,depth-.042,dark,lite)
    for sign in [-1,1]:
        v=sign*(depth-.168)
        o.box((0,deck+.284,v),(pitch,.473,.493),brick)
        o.box((0,deck+.572,v),(pitch,.108,.57),sand)
        if not lite:
            for i in range(23):
                x=(i+.5)*pitch/23-end
                o.box((x,deck+.636,v),(pitch/23-.014,.115,.594),rng.choice(granite),bevel=.021)
        # Straight old rail on oak ties with an out-of-service rack down
        # the middle. There is no energized contact wire on this line.
        z=sign*.5335
        o.box((0,deck+.231,z),(pitch,.139,.074),rust if lite else track)
        if not lite:
            o.box((0,deck+.294,z),(pitch,.049,.095),iron,bevel=.006)
            o.box((0,deck+.193,z),(pitch,.022,.148),track)
            for k in range(42):
                x=(k+.5)*pitch/42-end
                o.box((x,deck+.216,z+sign*.097),(.142,.035,.069),rust)
        # Narrow wrought-iron safety fence anchored into the capstone.
        for i in range(11):
            x=i*pitch/11-end
            o.box((x,deck+1.02,v),(.061,.948,.061),green)
            if not lite:
                o.box((x,deck+.742,v),(.163,.137,.143),iron,bevel=.014)
                o.box((x,deck+1.482,v),(.087,.069,.087),bolt)
        for h in [1.466,.981]:
            o.box((0,deck+h,v),(pitch,.044,.045),green)
        if not lite:
            for i in range(99):
                if i%9==0:continue
                x=i*pitch/99-end
                o.box((x,deck+1.066,v),(.018,.759,.021),iron)
    if not lite:
        for k in range(42):
            x=(k+.5)*pitch/42-end
            o.box((x,deck+.146,0),(.228,.133,2.032),timber,(0,rng.uniform(-.013,.013),0))
        for i in [-1,1]:o.box((0,deck+.231,i*.064),(pitch,.096,.038),track)
        for i in range(179):
            x=i*pitch/179-end
            o.box((x,deck+.271,0),(.065,.053,.136),rust)
        for i in range(64):
            s=rng.choice([-1,1])
            x=rng.uniform(-end,end);z=s*rng.uniform(.99,2.87)
            o.oval((x,deck+.087,z),(rng.uniform(.062,.494),rng.uniform(.048,.183),rng.uniform(.093,.36)),moss if i%2 else bed,5,3)

def pier(lite):
    o=Model();rng=Random(8820)
    w=pitch*.5-radius
    rings=[]
    for h,d,r in [(-2.71,w+.6,depth+.639),(1.226,w+.415,depth+.551),(spring,w,depth)]:
        rings.append([(-d,h,-r),(d,h,-r),(d,h,r),(-d,h,r)])
    o.patch(rings,purple,lambda i,j:[(0,0,-1),(1,0,0),(0,0,1),(-1,0,0)][j],False,wrap=True)
    for y,hh,lip,z,m in [(.332,1.223,.588,.744,dark),(1.013,.17,.676,.826,sand),(spring-.59,.162,.211,.291,bed),(spring-.426,.162,.238,.281,dark),(spring-.269,.266,.357,.447,sand),(spring-.039,.193,.421,.496,lime)]:
        band(o,-w-lip,w+lip,y,hh,depth+z,m,lite)
    for s in [-1,1]:
        v=depth*s
        tier(o,0,14.765,1.317,13.873,.36,brick,s,depth+.134)
        tier(o,0,14.76,.781,13.578,.237,dark,s,depth+.414)
        tier(o,0,21.582,1.696,.313,.722,lime,s,depth+.21,.035 if not lite else 0)
        tier(o,0,21.214,1.466,.413,.727,sand,s,depth+.17)
        tier(o,0,8.365,1.38,.592,.421,bed,s,depth+.193)
        if lite:continue
        for j in [-1,1]:
            for k in range(7):
                tier(o,j*(w-.344),1.772+k*.865,.759+.139*(k%2),.84,.183,rng.choice(granite),s,depth+.561-k*.066)
            for k in range(13):
                tier(o,j*.589,8.931+k*.963,.201,.943,.158,rng.choice(granite),s,depth+.326)
        o.pipe([(0,21.427,v+.19*s),(0,21.261,v+.74*s),(0,20.948,v+.766*s),(0,9.834,v+.766*s),(0,9.373,v+1.181*s)],.116,iron,12)
        for k in range(7):
            h=10.021+1.723*k
            o.rod((0,h,v+.77*s),(0,h+.094,v+.77*s),.143,rust,12)
            tier(o,0,h,.428,.068,.224,bolt,s,depth+.562)
        # Fluted relief and a pair of inspection lamps on each pier.
        for j in range(8):
            tier(o,(j-3.5)*.492,spring-.786,.221,.314,.362,dark,s,depth+.227)
        for j in [-1,1]:
            tier(o,j*1.426,3.244,.46,.422,.247,bronze,s,depth+.512,.061)
            tier(o,j*1.426,3.313,.261,.193,.137,lampLens,s,depth+.653,.045)
            tier(o,j*1.426,3.499,.544,.079,.431,iron,s,depth+.59,.015)
    return o

def wing(lite):
    o=Model();rng=Random(12468)
    for i in range(6):
        x=i*2.513+1.257
        o.box((x,11.813,0),(2.516,20.184,7.193),brick)
        band(o,x-1.257,x+1.257,21.627,.469,depth+.313,sand,lite)
        band(o,x-1.257,x+1.257,21.971,.313,depth,bed,lite)
        for s in [-1,1]:
            tier(o,x,22.229,2.513,.337,.665,dark,s,depth-.211)
            if not lite:
                for j in range(12):
                    tier(o,x,13.461+j*.678,2.464,.654,.219,rng.choice(granite),s,depth+.081)
    return o

def models():
    for lite in [False,True]:
        suffix='_lite' if lite else ''
        o=Model();rng=Random(576)
        vault(o,lite,rng)
        trackbed(o,lite,rng)
        yield 'meganeBay'+suffix,o
        yield 'meganePier'+suffix,pier(lite)
        yield 'meganeWing'+suffix,wing(lite)
