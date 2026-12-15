"""Near-field galvanized highway fixtures, local -X faces the traffic lane."""
from mesh import *

galvanized=mat('b8bbb8',.432,.54,19)
alum=mat('d7d7d1',.328,.63,19)
zinc=mat('777a74',.51,.4,19)
iron=mat('383932',.4,.41,19)
rubber=mat('2f2e2a',.862)
amber=mat('ff9b25',.207,.13,4,.359)
white=mat('e3ddd0',.297,.134,4,.211)
black=mat('242523',.398,.367)
oxide=mat('77533d',.84,.091,19)
warning=mat('e29b1f',.379,.129,4,.088)

ceramic=mat('d5d6cf',.38,.283,243)
painted=mat('c4c5bf',.419,.28,243)
socket=mat('60615d',.472,.517,19)
shoe=mat('898884',.862,.016,17)
chip=mat('b8b8ad',.253,.431,242)
red=mat('f08c1d',.281,.041,242)
silver=mat('f9f8ef',.251,.14,242)

def guard(lod):
    o=Model()
    # The tops at x=.062, y=.771 also anchor the roosts above the valley.
    if lod==2:
        o.box((.062,.296,0),(.142,.95,.144),painted)
        return o
    o.box((.072,-.212,0),(.331,.416,.353),shoe)
    o.box((.072,.006,0),(.272,.028,.311),zinc)
    o.rod((.062,.013,0),(.062,.751,0),.076,ceramic,7 if lod else 14)
    o.rod((.062,.745,0),(.062,.771,0),.08,painted,7 if lod else 14)
    o.box((.002,.559,0),(.025,.153,.139),zinc)
    # The saddles lie entirely behind the central valley in the beam.
    for s in (-1,1):
        o.box((.012,.562,s*.062),(.018,.163,.009),socket)
        for i in range(2):
            y=.474+i*.177
            if lod:
                o.rod((-.086,y,s*.069),(-.107,y,s*.069),.014,chip,6)
                continue
            o.rod((-.071,y,s*.069),(-.092,y,s*.069),.0185,socket,10)
            o.rod((-.092,y,s*.069),(-.097,y,s*.069),.017,alum,10)
            o.rod((-.097,y,s*.069),(-.104,y,s*.069),.014,galvanized,6)
            o.rod((-.104,y,s*.069),(-.107,y,s*.069),.011,chip,10,.009)
            o.rod((.026,y,s*.069),(.063,y,s*.069),.015,zinc,6)
            o.rod((.053,y,s*.069),(.087,y,s*.069),.011,socket,8)
        if not lod:
            for d in (-1,1):
                x=.072+d*.104
                o.rod((x,.011,s*.12),(x,.028,s*.12),.022,iron,8)
                o.rod((x,.028,s*.12),(x,.049,s*.12),.016,zinc,6)
                o.rod((x,.048,s*.12),(x,.059,s*.12),.011,oxide,8)
    if not lod:
        o.rod((.062,.734,0),(.062,.746,0),.077,socket,16)
        o.rod((.062,.02,0),(.062,.051,0),.084,painted,16,.076)
        o.rod((.071,.559,.066),(.071,.559,.089),.019,zinc,6)
        o.rod((-.033,.556,0),(-.021,.556,0),.0188,alum,9)
    return o

def catseye(lod):
    o=Model()
    o.rod((0,-.531,0),(0,.998,0),.044,painted,6 if lod else 12)
    o.rod((0,.288,0),(0,.382,0),.045,black,6 if lod else 12)
    o.rod((0,.812,0),(0,.865,0),.045,black,6 if lod else 12)
    if not lod:
        o.box((0,-.226,0),(.189,.46,.189),shoe)
        o.rod((0,-.029,0),(0,.023,0),.071,galvanized,12,.059)
        o.rod((0,.894,0),(0,.934,0),.051,socket,12)
        o.rod((-.054,.929,0),(.054,.929,0),.014,zinc,10)
    for s in (-1,1):
        o.rod((0,1.016,0),(0,1.016,.049*s),.092,black,9 if lod else 20,.087)
        if not lod:
            o.profile((0,1.016,0),(0,0,s),[(.046,.086),(.055,.088),(.068,.084),(.067,.073)],
                      lambda i,j:[zinc,alum,painted][i],24)
        o.rod((0,1.016,.045*s),(0,1.016,.066*s),.073,red if s>0 else silver,11 if lod else 22)
    return o

def terminal(lod):
    o=Model()
    # End drum is symmetric about the post. Either end can meet a short
    # break in the beam when a path interrupts a hillside section.
    o.rod((0,-.427,0),(0,.633,0),.077,painted,8 if lod else 14)
    o.box((0,-.171,0),(.271,.372,.299),shoe)
    o.box((0,.564,0),(.214,.403,.306),ceramic,bevel=.051 if not lod else 0)
    for s in [-1,1]:
        o.box((0,.562,.154*s),(.172,.314,.022),black,bevel=.009 if not lod else 0)
        for j in [-1,1]:
            o.box((0,.563+j*.073,s*.17),(.134,.071,.011),red,bevel=.004 if not lod else 0)
        if not lod:
            for y in [.396,.732]:o.rod((0,y,.151*s),(0,y,.163*s),.013,alum,6)
            for i in [-1,1]:
                for h in [.485,.662]:o.rod((s*.099,h,i*.069),(s*.119,h,i*.069),.012,galvanized,8)
    return o
def drain():
    o=Model()
    o.box((0,0,0),(.359,.037,.772),black)
    for d in (-1,1):
        o.box((d*.167,.022,0),(.017,.014,.762),zinc)
        o.box((d*.061,.021,0),(.011,.012,.762),zinc)
    for j in range(20):
        o.box((0,.019,j*.039-.371),(.346,.014,.011),zinc if j%4 else oxide)
    return o
def models():
    for i,quality in enumerate(['','_lite','_far']):
        yield 'galvanizedPost'+quality,guard(i)
        if i<2:
            yield 'catseye'+quality,catseye(i)
            yield 'terminal'+quality,terminal(i)
    yield 'trenchDrain',drain()
    for i,name in enumerate(['chevronL','chevronR','slow','limit','fall','bend','shrine','lake','directions0','directions1','directions2','directions3']):
        for lite,suffix in enumerate(['','_lite']):
            yield name+suffix,directions(i+50,lite) if i>=8 else warningSign(i+50,lite)

back=mat('9a9f9b',.36,.57,19)
bright=mat('e4e5e0',.39,.213,243)
ink=mat('fffefa',.42,.089,244)

def label(o,x,y,z,width,height,i,d=1):
    a=(i%8)*.125
    b=(i//8)*.0625
    o.panel([(x+width*u*d,y+height*v,z) for u,v in [(-.5,.5),(.5,.5),(.5,-.5),(-.5,-.5)]],
            ink,(0,0,d),[(a+.0008,b+.0008),(a+.1242,b+.0008),(a+.1242,b+.0617),(a+.0008,b+.0617)])

def warningSign(i,lite):
    o=Model()
    arrow=i in (50,51)
    diamond=i in (52,54,55)
    y=1.857 if arrow else 2.097
    o.rod((0,-.653,0),(0,y+.246,0),.041,ceramic,7 if lite else 16)
    if not lite:
        o.rod((0,-.353,0),(0,.073,0),.104,shoe,9)
        o.rod((0,.074,0),(0,.094,0),.063,socket,14)
        o.rod((0,.094,0),(0,.099,0),.053,alum,12)
        o.rod((0,y+.231,0),(0,y+.248,0),.045,zinc,14)
        for h in (y-.159,y+.159):
            o.rod((0,h-.021,0),(0,h+.021,0),.048,zinc,14)
            for s in [-1,1]:
                o.box((s*.044,h,0),(.021,.037,.128),galvanized)
                o.rod((s*.041,h,0),(s*.069,h,0),.013,zinc,6)
    for d in [-1,1] if arrow else [1]:
        if not lite:
            for s in (-1,1):
                h=y+.159*s
                o.box((0,h,d*.066),(.512 if not arrow else .729,.045,.016),zinc)
                o.box((0,h-.019,d*.057),(.515 if not arrow else .732,.009,.018),back)
                for j in [-1,1]:o.rod((j*.099,h,d*.042),(j*.099,h,d*.072),.009,socket,8)
        if diamond:
            for r,m,z in [(.609,galvanized,.083),(.597,bright,.091)]:
                o.box((0,y,z),(r,r,.012),m,(0,0,pi/4),.006 if not lite else 0)
            label(o,0,y,.099,.868,.868,i)
        elif i==53:
            o.rod((0,y,.072),(0,y,.094),.397,back,24 if lite else 44)
            label(o,0,y,.097,.786,.786,i)
        else:
            w=.811 if arrow else .839
            h=.706 if arrow else .521
            o.box((0,y,d*.085),(w+.023,h+.023,.022),back,bevel=.013 if not lite else 0)
            label(o,0,y,d*.098,w,h,i if d>0 else 101-i,d)
            if not lite:
                for s in [-1,1]:
                    for t in [-1,1]:
                        x=s*(w*.5-.021)
                        height=y+t*(h*.5-.021)
                        o.rod((x,height,d*.091),(x,height,d*.10),.011,socket,8)
                        o.rod((x,height,d*.1),(x,height,d*.1035),.007,alum,6)
    return o

def directions(i,lite):
    o=Model()
    o.rod((0,-.68,0),(0,6.374,0),.118,galvanized,8 if lite else 16,.098)
    o.rod((0,-.596,0),(0,.124,0),.211,shoe,12)
    if not lite:
        o.rod((0,.107,0),(0,.148,0),.181,zinc,16)
        o.rod((0,.136,0),(0,.209,0),.129,back,16,.116)
        for q in range(6):
            x=.151*sin(tau*q/6);z=.151*cos(tau*q/6)
            o.rod((x,.134,z),(x,.185,z),.018,socket,6)
        o.rod((0,6.368,0),(0,6.415,0),.107,zinc,18)
        for h in [.554,1.718,3.961,4.795,5.412,6.272]:
            o.rod((0,h-.038,0),(0,h+.023,0),.125,galvanized,16)
    for y in [4.775,5.093,6.239]:
        o.box((2.444,y,-.021),(5.263,.088,.116),galvanized)
        if lite:continue
        for s in [-1,1]:o.box((2.436,y+s*.036,-.096),(5.267,.012,.036),galvanized)
        for x in [.19,.948,1.684,2.419,3.161,3.896,4.649]:
            o.box((x,y,.033),(.091,.159,.123),zinc)
            for dx in [-1,1]:o.rod((x+dx*.024,y,-.098),(x+dx*.024,y,.039),.014,socket,6)
    for x in [.19,1.684,3.161,4.649]:o.box((x,5.579,.069),(.044,1.94,.091),galvanized)
    o.rod((0,3.914,-.027),(1.477,4.775,-.027),.061,galvanized,9)
    o.rod((2.691,4.79,-.01),(1.43,6.24,-.01),.038,galvanized,8)
    o.rod((2.685,4.79,-.01),(4.351,6.24,-.01),.038,galvanized,8)
    o.box((2.422,5.588,.134),(4.956,1.932,.033),back)
    if not lite:
        for h in [4.652,5.571,6.523]:
            o.box((2.421,h,.101),(4.937,.034,.024),alum)
        for d in [-1,1]:
            o.box((2.422+d*2.464,5.588,.114),(.019,1.924,.064),galvanized)
    label(o,2.422,5.588,.153,4.915,1.906,i)
    return o
