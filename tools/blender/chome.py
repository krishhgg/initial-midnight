"""Buildings between the shopping streets and the offices on the reclaimed land."""
from shopping import *
from sakae import balcony,boiler,Front
from filling import sideGraphic

# Domestic balconies face +Z. The access gallery and stairs are on -Z.
siding=[mat(v,.71,.042,145) for v in ("ded6c2","c4b9ac","7c8c90","b39779","cdb8a8","988074","d6bfad","d1d0ca","9e9e98","cfd4da","937e74","afb0a1")]
stone=[mat(v,.482,.239,108) for v in ("947c61","635651","e3d7c8","a4a094","634435","4f423a","a69582","cdc2ad","48474e","d5d3c9","727274","7f8a88")]
levels=[4,6,3,5,8,7,4,6,9,6,5,8]
lightBlue=mat("7096a9",.169,.424,110)
smoke=mat("414d57",.224,.405,110)
railGlass=mat("698587",.276,.4,19)
plinth=mat("837e74",.696,.086,108)
aquaLED=mat('88ffc1',.31,.145,21,1.479)
louver=mat("838182",.411,.476,146)
darkTimber=mat("543932",.721,0,18)
clothes=[mat(v,.914) for v in ("edeae1","283952","756663","b64949","ccc6be","d3dfea","979081","e8d7af")]

def gate(o,i,wall,trim,tier):
    f=Front(o,0,4.665,tier)
    warm=i%2==0
    f.box(0,1.888,-.15,14.8,3.511,.266,wall)
    f.box(0,1.541,.027,2.86,2.914,.273,trim)
    f.pane(0,1.576,.179,2.48,2.728,i+77,True)
    f.box(0,2.979,.533,4.047,.387,1.673,trim)
    f.box(0,2.862,1.381,4.018,.053,.046,lamp if warm else ice)
    for s in (-1,1):
        f.box(4.538*s,2.012,.038,4.831,1.596,.228,trim)
        f.pane(4.538*s,1.991,.172,4.574,1.403,i+10*s+17,False)
    if tier:return
    for j in range(3):f.box(0,.074+j*.042,.819-j*.184,3.694-.182*j,.086,2.216,plinth)
    for s in (-1,1):
        f.box(1.859*s,1.468,1.114,.207,2.891,.201,trim)
        f.box(.07*s,1.44,.205,.056,2.621,.056,zinc)
        f.box(.227*s,1.32,.291,.047,.532,.047,silver)
        f.box(s*1.474,1.471,.221,.176,.352,.093,alloy)
        for d in (-1,1):f.box(s*1.474,1.468+d*.081,.274,.131,.043,.024,steel)
        for k in range(-4,5):
            f.box((4.534+k*.477)*s,1.996,.25,.026,1.41,.051,alloy)
        f.box(4.47*s,1.384,.272,4.713,.044,.16,bronze)
        f.box(4.434*s,2.91,.21,5.281,.121,.571,trim)
        if i<6:
            for n in range(4):
                for h in range(2):
                    x=(2.471+.313*n)*s
                    f.box(x,.756+h*.206,.113,.304,.2,.161,zinc)
                    f.box(x,.803+h*.206,.209,.198,.022,.04,dark)
        else:
            letter(f,4.814*s,3.154,.215,3.627,.584,0,(i*5+int(s>0))%24,.338)

def gallery(o,i,wall,trim,tier,b,y,floor):
    f=Front(o,2,5.171,tier)
    depth=1.033
    f.box(0,b+.031,depth*.454,15.412,.242,depth+.236,trim)
    f.box(-1.751,b+.61,depth,11.806,.976,.123,wall)
    if tier==2:return
    f.box(-1.765,b+1.123,depth,11.936,.087,.161,silver)
    f.box(-1.725,b+2.868,.481,10.981,.061,.201,tin)
    for j in range(4):
        u=(j-2)*2.926
        f.box(u,y,.043,1.121,2.726,.052,wall)
        f.box(u,y-.386,.112,.946,2.213,.109,trim)
        f.box(u+.996,y+.273,.143,.884,.761,.082,steel)
        if tier==1:continue
        f.pane(u+.996,y+.273,.197,.781,.683,i*7+j+floor*11,(j+floor)%3==1)
        f.box(u+.298,y-.514,.228,.19,.041,.062,silver)
        f.box(u,y+.977,.133,.766,.129,.158,globe)
        f.box(u,y+1.164,.121,.243,.122,.062,basalt)
    # Steel escape stairs. Two flights go down around a common half-landing.
    if i in (1,3,5,6,7,11):
        f.box(5.838,b+1.497,.639,3.512,.173,1.136,zinc)
        for k in (-1,1):
            z=.472+k*.261
            if not tier:
                for n in range(9):
                    x=5.813+(n-4)*k*.317
                    f.box(x,b+(1+k)*.76+(n+.5)*.173,z,.381,.085,.612,zinc)
            f.rod((5.813-k*1.558,b+.036+(1+k)*.76,z),(5.813+k*1.558,b+1.586+(1+k)*.76,z),.097,iron,5)
            f.rod((5.813-k*1.558,b+.94+(1+k)*.76,z+.311),(5.813+k*1.558,b+2.54+(1+k)*.76,z+.311),.056,tin,5)
        for k in range(3):
            f.box(4.216+k*1.627,y,.882,.087,3.147,.087,tin)
    else:
        f.box(5.858,b+.566,1.048,3.571,1.021,.128,trim)
        if not tier:condenser(f,5.938,b+.564,i+floor+2)

def breezeway(o,i,wall,trim,tier,count,step):
    rng=Random(i*177+152)
    for j in range(count):
        b=3.476+j*step
        y=b+step*.5
        gallery(o,i,wall,trim,tier,b,y,j)
        if i in (1,4,6,7,11):
            o.box((0,b+.049,5.418),(15.516,.246,1.319),wall)
            o.box((0,b+.737,5.987),(15.478,.911,.142),railGlass if i%2==0 else trim)
        elif i in (0,2,3,5):
            for side in (-1,1):
                o.box((side*4.034,b+.023,5.527),(6.15,.246,1.351),wall)
                o.box((side*4.034,b+.615,6.171),(6.15,.967,.188),wall if i%2 else trim)
        if tier==2:continue
        f=Front(o,0,5.17,tier)
        for side in (-1,1):
            if i<=7 or i==11:
                f.box(5.603*side,b+1.221,.873,3.418,.078,.071,zinc)
                f.box(3.739*side,y,.427,.173,3.123,1.177,wall)
                f.box(3.739*side,y,.963,.041,3.117,.054,trim)
                if not tier:
                    for a in (-1,1):
                        x=side*(3.716+a*1.426)
                        f.box(x,y,.096,.076,3.078,.089,trim)
                        f.box(x,b+.97,.854,.056,.496,.073,zinc)
                    if (i+j+side)%3==1 and j<4:
                        f.rod((side*3.981,b+2.373,.551),(side*6.938,b+2.373,.551),.029,tin,5)
                        for x in range(3):
                            w=(x*.683+4.413)*side
                            c=rng.choice(clothes)
                            f.rod((w,b+2.384,.543),(w,b+2.14,.59),.018,alloy,4)
                            f.box(w,b+1.701,.618,.452,.843,.044,c)
                            f.box(w,b+2.014,.618,.614,.23,.046,c)
            else:
                f.box(6.371*side,y,.071,.937,step+.119,.463,wall)
                f.box(6.324*side,y,.344,.192,step+.084,.092,led[(i+9)%24])
        if i>7 and i<11:
            f.box(0,b+.319,.051,15.494,.742,.386,wall)
            if not tier:
                for k in range(-3,4):
                    f.box(k*1.722,y,.013,.178,step,.273,trim)
    for side in (-1,1):
        f=Front(o,1 if side==1 else 3,7.514,tier)
        f.box(-4.625*side,3.51+step*count*.5,.078,1.417,step*count+.226,.178,wall)
        f.box(.832*side,3.51+step*count*.5,.117,2.731,step*count+.192,.237,wall)
        if tier<2:
            for j in range(count):
                f.box(0,3.55+j*step,.041,10.6,.26,.147,trim)
                if j%3==0 and not tier:condenser(f,.911*side,4.77+step*j,i+j)
        if not tier:
            for d in (-1,1):
                u=d*1.028+side*.813
                f.rod((u,.22,.299),(u,4.26+step*count,.299),.069,tin,6)
                for k in range(count+1):
                    f.rod((u,k*step+1.217,.295),(u,k*step+1.283,.295),.087,steel,6)

def block(i,tier):
    o=Model()
    wall=siding[i];trim=stone[i]
    b=3.52;count=levels[i]
    step=3.144 if i<8 else 3.429
    H=b+step*count
    o.box((0,-.481,0),(15.795,1.208,12.52),basalt)
    o.box((0,1.765,-.486),(15.211,3.434,10.456),wall)
    gate(o,i,wall,trim,tier)
    corn=.071 if i not in (8,10) else .939
    body=ring(0,0,15.071,10.152,corn)
    exterior(o,body,b-.161,H,window if i<8 else smoke if i%2 else lightBlue,count,2 if i<=7 or i==11 else 1)
    o.box((0,3.448,.082),(15.867,.311,12.507),trim)
    breezeway(o,i,wall,trim,tier,count,step)
    o.box((0,H+.181,0),(15.903,.366,12.671),trim)
    if i in (3,7):
        for a in (-1,1):
            o.box((0,H+1.079,a*3.173),(16.07,.191,6.582),tileRoof,(.207*a,0,0))
        o.rod((-8.119,H+1.789,0),(8.119,H+1.789,0),.147,steel,7)
        if not tier:aerial(o,-6.326,H+1.921,-.126)
    else:
        for s in (-1,1):
            o.box((0,H+.616,s*6.188),(15.807,.648,.191),wall)
            o.box((s*7.816,H+.616,0),(.178,.648,12.367),wall)
        x=3.91 if i%2 else -3.502
        o.box((x,H+1.692,-2.19),(5.44,2.934,5.513),wall)
        o.box((x,H+3.095,-2.197),(5.799,.237,5.881),trim)
        if i%3==1:
            for s in (-1,1):
                o.box((x+s*1.066,H+3.804,-2.191),(.109,1.34,2.608),iron)
            o.rod((x,H+4.479,-2.238),(x,H+6.891,-2.238),1.76,zinc,14)
            o.rod((x,H+6.786,-2.238),(x,H+7.149,-2.238),1.829,storm,12,1.126)
        if tier<2:
            cooling(o,-x,H+.397,-2.42,3.694,2.418,not tier)
            if i in (2,5,8,10):
                for a in range(4):
                    u=(a-1.5)*3.33
                    o.box((u,H+1.121,3.104),(3.236,.122,3.491),steel,(.365,0,0))
                    if tier:continue
                    for k in range(3):
                        o.box((u+(k-1)*1.039,H+1.219,3.142),(.991,.094,3.424),spandrel,(.365,0,0))
            if i in (5,8,9,11):
                for s in (-1,1):
                    panel=Front(o,0 if s>0 else 2,5.726,tier)
                    panel.box(0,H+2.193,-.239,11.543,2.352,.441,iron)
                    letter(panel,0,H+2.193,.008,11.314,2.203,0,(i+7)%24,.648)
                    for u in (-5.27,0,5.27):panel.box(u,H+.967,-.126,.207,1.411,.153,tin)
            if not tier:
                aerial(o,x-.98,H+3.275,.068)
                for j in (-1,1):
                    o.pipe([(-x,H+.534,-2.248),(-x,H+.641,1.026),(x+j*.416,H+.646,.873),(x+j*.416,H+2.292,.744)],.063,tin)
    if not tier:
        u=Front(o,2,5.752,tier)
        for a in [2.643,4.718,-3.741]:
            u.box(a,1.162,.052,1.671,2.12,.243,trim)
            u.box(a,1.161,.189,1.475,1.94,.074,louver)
            u.box(a,2.311,.239,1.824,.145,.647,zinc)
        boiler(u,-.787)
    return o

def parkinggate(tier):
    o=Model()
    blue=mat("0061af",.341,.191,21,.463)
    amber=mat("ffc830",.337,.132,21,.797)
    stripe=mat("ffbc0c",.414,.257)
    o.box((0,.125,0),(1.496,.296,.996),plinth)
    o.box((.216,1.118,.075),(.859,1.698,.617),amber)
    o.box((.221,1.77,.119),(.754,.409,.711),blue)
    o.box((0,2.094,0),(1.522,.174,1.171),iron)
    o.box((0,2.174,0),(1.533,.086,1.17),amber)
    o.rod((-.477,.038,-.18),(-.477,3.07,-.18),.097,tin,8)
    o.box((-.477,3.227,-.18),(1.042,1.167,.229),zinc)
    o.box((-.477,3.224,-.184),(.957,1.09,.267),blue)
    for d in (-1,1):
        f=Front(o,0 if d>0 else 2,-.18*d+.143,tier)
        x=-d*.477
        f.box(x-.201,3.224,.006,.139,.703,.028,globe)
        f.box(x+.025,3.511,.006,.412,.117,.028,globe)
        f.box(x+.025,3.197,.006,.412,.123,.028,globe)
        f.box(x+.201,3.361,.006,.129,.292,.028,globe)
        f.box(x,2.904,.005,.407,.031,.01,ice)
    f=Front(o,0,.399,tier)
    f.box(.209,1.192,.023,.723,.631,.111,steel)
    f.box(.214,1.347,.111,.611,.192,.051,dark)
    f.box(.214,1.343,.145,.537,.131,.019,aquaLED)
    f.box(.214,.652,.139,.511,.177,.094,iron)
    letter(f,.211,1.794,.091,.603,.274,0,20,.21)
    if tier:return o
    for i in range(5):
        for j in range(3):
            f.box(.056+i*.077,1.161-j*.071,.107,.055,.048,.059,white if i!=4 else stripe)
    for x in (-.952,1.038):
        o.rod((x,-.003,.368),(x,.856,.368),.078,stripe,9)
        o.rod((x,.596,.368),(x,.696,.368),.084,dark,9)
    return o

def models():
    for i in range(12):
        for tier,suffix in enumerate(('','_lite','_far')):
            yield 'chome'+str(i)+suffix,block(i,tier)
    yield 'meter',parkinggate(0)
    yield 'meter_lite',parkinggate(1)
