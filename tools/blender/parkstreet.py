"""Street elevations and the vehicle inspection shop below Nanko's first ramp.

The plane z=0 is the outside of the column line. Metal panels hang forward
of it. The shutters and service doors sit in recesses behind the piers.
"""
from parkfront import *
from mio import face as printSign
from workshop import cabinet,hoist
from math import sin, cos

stone=mat('c8c8bd',.703,.104,207)
putty=mat('c2c5be',.462,.157,208)
haze=mat('768688',.419,.372,208)
algae=mat('14505a',.405,.258,208)
reef=mat('207a75',.333,.194,208)
lemon=mat('d9a729',.465,.153,208)
battens=mat('394848',.611,.135,210)
drain=mat('393d39',.649,.194,166)
duct=mat('7a8885',.369,.49,208)
gold=mat('e4a65f',.354,.19,209,.567)
blue=mat('174573',.364,.233,208)
shutterMetal=mat('a9ada8',.44,.373,210)
ice=mat('d8ebfa',.181,.071,209,2.43)

def faceLamp(o,x,z,lite,colour=ice):
    if not lite:
        o.box((x,3.828,z-.155),(.361,.247,.319),lintel)
        o.box((x,3.824,z),(1.697,.16,.289),bearing,bevel=.02)
    o.box((x,3.75,z),(1.579,.096,.246),colour)

def shellWall(o,lite,bg=putty,recess=False):
    if not recess:
        o.box((0,2.134,-.706),(9,4.484,.279),bg)
    o.box((0,.189,-.548),(8.99,.501,.458),grit)
    o.box((0,4.089,-.181),(9,.532,.862),battens)
    o.box((0,4.321,.26),(9,.091,.14),ivory)
    o.box((0,3.891,.286),(9,.096,.109),algae)
    for s in (-1,1):
        x=4.308*s
        o.box((x,2.071,-.184),(.384,4.272,.934),stone)
        o.box((x,.503,-.124),(.39,1.091,.878),grit)
        if lite:continue
        for y in (.809,1.609,2.407,3.209):
            o.box((x,y,.285),(.342,.017,.016),zinc)
            for d in (-1,1):
                o.rod((x+.112*d,y-.134,.276),(x+.112*d,y-.134,.291),.018,web,7)

def grating(o,x,y,z,w,h,lite,shallow=False):
    o.box((x,y,z),(w,h,.114),battens)
    for d in (-1,1):
        o.box((x+d*(.5*w-.045),y,z+.066),(.098,h,.161),galv)
        o.box((x,y+d*(.5*h-.049),z+.106),(w,.108,.173),haze)
    n=max(1,round(w/1.387))
    for i in range(1,n):o.box((x+w*(i/n-.5),y,z+.119),(.043,h,.133),duct)
    v=2 if lite else max(2,round(h/.17))
    for j in range(v):
        o.box((x,y+(h-.161)*((j+.5)/v-.5),z+.117),(w-.179,.043,.127 if shallow else .178),haze,(.452,0,0))

def fans(lite=False):
    o=Model()
    shellWall(o,lite,stone)
    for d in (-1,1):grating(o,2.014*d,2.267,-.498,3.721,2.422,lite)
    o.box((0,.821,-.489),(8.236,.232,.229),algae)
    if lite:return o
    for x in (-3.786,3.713):
        o.box((x,1.084,-.244),(.209,1.817,.237),bearing)
        for j in range(3):o.box((x,.864+.391*j,-.131),(.212,.162,.033),lemon)
    for x in (-2.411,1.828):faceLamp(o,x,.418,lite)
    return o

def roller(lite=False):
    o=Model()
    shellWall(o,lite,stone)
    o.box((-.273,1.846,-.484),(6.673,3.749,.187),bearing)
    o.box((-.271,1.781,-.384),(6.551,3.557,.073),shutterMetal)
    o.box((-.271,.281,-.333),(6.543,.414,.047),algae)
    o.box((-.271,3.548,-.213),(6.759,.402,.514),putty)
    o.box((-.271,3.447,.031),(6.761,.063,.04),haze)
    for d in [-1,1]:
        x=-.271+3.347*d
        o.box((x,1.877,-.328),(.141,3.719,.318),duct)
        o.box((x,.909,-.171),(.163,1.826,.047),bearing)
        for j in range(4):o.box((x,.477+.367*j,-.139),(.17,.153,.021),lemon)
    faceLamp(o,-.261,.46,lite)
    o.box((3.71,1.267,-.484),(.417,.631,.207),algae)
    label(o,15,3.713,2.36,-.511,.643,.599)
    if lite:return o
    for j in range(31):
        y=.115+.106*j
        o.box((-.271,y,-.342),(6.538,.018,.041),haze if j>3 else reef)
    for s in (-1,1):
        x=-.287+2.707*s
        o.box((x,.862,-.29),(.331,.092,.087),screw)
        o.box((x,.891,-.233),(.317,.024,.031),aluminum)
    for j,m in enumerate((red,jade,ivory)):o.rod((3.712,1.123+j*.142,-.405),(3.712,1.123+j*.142,-.343),.049,m,10)
    o.rod((3.711,1.537,-.485),(3.711,3.753,-.485),.026,galv,8)
    return o

def exitWall(lite=False):
    o=Model()
    shellWall(o,lite,stone)
    o.box((-.179,2.061,-.51),(7.711,3.456,.223),putty)
    for j in [-3,-2,-1,0,1,2,3]:o.box((j*1.089,2.071,-.396),(.033,3.426,.045),haze)
    o.box((1.958,1.394,-.341),(2.413,2.782,.234),bearing)
    o.box((1.939,.161,-.134),(2.459,.349,.598),stone)
    for s in (-1,1):
        x=1.959+.558*s
        o.box((x,1.522,-.223),(1.102,2.317,.107),reef)
        o.box((x,1.988,-.156),(.409,.669,.057),bearing)
        o.box((x,1.991,-.119),(.346,.601,.041),window)
        o.rod((1.959+.119*s,1.014,-.143),(1.959+.119*s,1.646,-.143),.031,alloy,6)
        if lite:continue
        for h in (.514,.551,.588):o.box((x,h,-.155),(.656,.019,.035),algae)
        for h in (.536,1.527,2.266):o.box((x+.52*s,h,-.148),(.083,.116,.034),galv)
    casing(o,32,1.955,3.214,-.315,.761,.733,.458,lite)
    faceLamp(o,1.957,.488,lite,tungsten)
    grating(o,-1.671,2.897,-.291,3.787,.941,lite,True)
    if lite:return o
    for i in range(3):
        x=-2.663+i*.936
        o.box((x,1.394,-.263),(.849,1.561,.276),duct)
        o.box((x,1.399,-.1),(.797,1.514,.078),web)
        o.box((x+.327,1.404,-.04),(.039,.248,.066),alloy)
        for j in range(4):o.box((x,1.961-.039*j,-.059),(.591,.018,.015),drain)
        for s in (-1,1):o.rod((x+.222*s,.165,-.189),(x+.222*s,.647,-.189),.028,bearing,7)
        o.box((x,1.643,-.059),(.349,.114,.023),ivory)
        o.box((x,1.643,-.044),(.135,.067,.014),orangeLabel)
    return o

orangeLabel=mat('d05c29',.44,.053,208)

def baffle(lite=False):
    # A bank of thin folded fins, aligned across all five floors. Keep the
    # angle and silhouette at distance, omit the end caps and fixings.
    o=Model()
    for h in (.491,2.734,4.534):
        o.box((0,h,-.051),(2.761,.109,.281),bearing)
    for j in range(8):
        x=(j-3.5)*.37
        colour=reef if j==2 else algae if j in (0,1) else putty
        o.box((x,2.399,.226),(.138,4.798,.532),colour,(0,-.387,0))
        if lite:continue
        o.box((x-.097,2.396,.472),(.143,4.791,.033),enamel if j<3 else aluminum,(0,-.387,0))
        for y in [.094,4.699]:
            o.box((x,y,.222),(.141,.072,.536),galv,(0,-.387,0))
        if j%2==0:o.box((x-.121,.358,.499),(.098,.382,.031),sheets,(0,-.387,0))
    return o

def louvre(lite=False):
    o=Model()
    grating(o,0,.5,0,8.162,.948,lite,True)
    return o

def serviceBay(lite=False):
    o=Model()
    o.box((0,.018,-4.164),(9.031,.091,8.74),cement)
    o.box((0,2.172,-8.354),(9.023,4.441,.235),canvas)
    o.box((0,4.322,-4.157),(9.066,.112,8.632),battens)
    for h,b,m in [(.398,.809,grit),(.894,.257,blue),(1.117,.071,orangeLabel)]:
        o.box((0,h,-8.217),(9.009,b,.084),m)
        for s in (-1,1):o.box((4.31*s,h,-4.259),(.096,b,8.416),m)
    for s in (-1,1):
        x=4.389*s
        o.box((x,2.194,-4.236),(.202,4.447,8.464),putty)
        o.box((4.198*s,2.157,-.109),(.606,4.173,1.268),blue)
        o.box((4.198*s,.857,.549),(.611,1.524,.061),carbon)
        for j in range(4):
            o.box((4.198*s,.274+.349*j,.604),(.608,.149,.059),safety)
        x=2.718*s
        for z in (-6.304,-3.718,-1.132):
            o.box((x,4.121,z),(.299,.199,2.275),drain)
            o.box((x,4.012,z),(.227,.061,2.175),ice)
        o.box((x,.071,-4.013),(.108,.024,8.052),safety)
    for j in range(11):
        o.box(((j-5)*.591,.074,-.133),(.342,.018,.967),cream,(0,.39,0))
    o.box((0,3.896,.353),(9,.936,.477),blue)
    o.box((0,4.392,.456),(9.141,.085,.886),alloy)
    o.box((0,3.368,.39),(9.066,.125,.838),lemon)
    printSign(o,(516,708,504,80),0,3.874,.614,5.754,.874,mat('ffffff',.321,.084,148,.689))
    for s in (-1,1):
        for j in range(4):o.box(((3.261+.291*j)*s,3.884,.618),(.112,.807,.056),safety if not j else putty,(0,0,-.283))
        o.box((s*2.26,3.282,.417),(3.112,.053,.234),ice)
    if lite:
        o.box((-3.248,.77,-4.137),(1.461,1.487,4.424),joint)
        o.box((2.299,.512,-6.391),(3.721,.997,.836),cherry)
        return o
    for s in (-1,1):
        for j in range(5):
            z=-2.441-1.267*j
            o.box((4.251*s,2.643,z),(.118,3.241,.049),haze)
        for y in (1.331,3.871):
            o.rod((4.197*s,y,-.854),(4.197*s,y,-8.182),.028,duct,8)
        o.box((3.757*s,1.753,-.231),(.136,3.429,.204),web)
        o.box((3.731*s,.637,-.063),(.161,1.122,.147),alloy)
    for j in range(4):o.box((0,3.407+.123*j,-.036),(7.877,.105,.074),galv)
    for i in range(5):
        x=.383-i*.898
        o.box((x,2.941,-8.046),(.889,1.128,.173),haze)
        o.box((x,2.941,-7.919),(.82,1.017,.13),glass)
        for height in (2.854,3.112):o.box((x,height,-7.842),(.886,.04,.039),alloy)
    cabinet(o,-2.986,.081,-1.816,1.159)
    o.box((-3.27,1.147,-1.684),(.208,.187,.326),carbon,bevel=.032)
    o.rod((-3.019,1.061,-1.613),(-2.633,1.061,-1.794),.031,alloy,10)
    for j in range(3):
        x=3.263-.322*j
        o.rod((x,.092,-7.56),(x,1.496,-7.56),.143,blue if j else cherry,12,.123)
        o.rod((x,1.493,-7.56),(x,1.669,-7.56),.07,inox,8,.041)
        o.box((x,1.699,-7.56),(.212,.049,.064),lemon)
    for j in range(3):
        o.box((-2.993,1.204+j*.76,-7.716),(2.238,.092,.734),bearing)
        for k in range(5):
            x=-3.81+k*.397
            o.box((x,1.473+j*.76,-7.657),(.365,.429,.358),cedar if j==0 else bronze)
            o.box((x,1.504+j*.76,-7.471),(.167,.084,.031),canvas)
    for k in (-1,1):
        for j in (-1,1):
            o.box((j*1.049-2.997,1.572,-7.72+k*.321),(.061,3.121,.068),galv)
    for j in (0,1):
        x=3.192+j*.633
        for h in [.349,.575]:
            r=.284-.263*h
            o.rod((x,h,-1.107),(x,h+.114,-1.107),r+.008,cream,12,r-.022)
        o.rod((x,.088,-1.107),(x,.927,-1.107),.263,orangeLabel,12,.036)
        o.box((x,.111,-1.107),(.572,.088,.572),rubber)
    return o

def models():
    yield 'parkHoist',hoist(.364)
    for name,tool in [('parkScreen',baffle),('parkVent',louvre),('parkShutter',roller),
        ('parkDuct',fans),('parkService',serviceBay),('parkDoor',exitWall)]:
        for lite in (False,True):yield name+('Lite' if lite else ''),tool(lite)
