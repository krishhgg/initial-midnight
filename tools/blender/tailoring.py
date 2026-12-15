"""Cut and fitted cloth. Folds follow the elbow, knee and waistband."""
from mesh import *
from math import exp
from portrait import tint

def fabric(o,profile,n,crease,m):
    rows=[]
    for i,(x,y,z,w,d) in enumerate(profile):
        row=[]
        for k in range(n):
            a=tau*k/n
            dh,r=crease(a,y,i)
            row.append((x+(w+r)*sin(a),y+dh,z+(d+r)*cos(a)))
        rows.append(row)
    o.patch(rows,m,wrap=True)
    o.panel(rows[0],m,(0,-1,0));o.panel(rows[-1],m,(0,1,0))
    return rows

def pant_leg(o,s,loose):
    w=o.w
    x=.094*s
    relax=loose+(w-1)*.064
    seed=o.i*1.359+.49*s
    cloth=o.pants
    levels=[
        (.112,-.012,.067,.069),(.119,-.012,.073,.071),(.138,-.019,.068,.074),
        (.161,-.020,.077,.081),(.177,-.012,.069,.07),(.201,-.016,.073,.076),
        (.227,-.018,.07,.075),(.266,-.02,.075,.082),(.314,-.018,.076,.086),
        (.37,-.003,.072,.086),(.422,.008,.069,.079),(.446,.019,.075,.082),
        (.462,.021,.073,.084),(.481,.022,.075,.088),(.507,.018,.076,.084),
        (.553,.014,.079,.09),(.611,.005,.09,.097),(.667,-.005,.094,.107),
        (.731,-.003,.096,.115),(.802,-.013,.099,.12),(.865,-.011,.103,.122),
        (.938,-.016,.101,.103)]
    def bend(a,y,i):
        hem=exp(-((y-.165)/.078)**2)
        knee=exp(-((y-.458)/.073)**2)
        loose=exp(-((y-.717)/.115)**2)
        drape=cos(5*a+.36*sin(12*y)+seed-.8*cos(19*y))+.317*sin(8*a-1.7*y)
        tension=.004*drape*(.67+.69*hem+.35*knee)
        rumple=.0045*sin(108*y+2.*sin(a)+seed)*(hem+knee)+.00271*loose*sin(53*y+2.8*cos(a))
        bias=.0115*sin(a+seed)*(.7*hem+knee)+.00517*cos(a*3.1)*knee
        return bias,tension+rumple
    rings=[(x*(1.-.121*smooth(remap(y,.71,.937))),y,z,r+relax,d+relax) for y,z,r,d in levels]
    rows=fabric(o,rings,18,bend,cloth)
    seam=tint(cloth,.671,.716,.773)
    out=5 if s>0 else 13
    o.cord([row[out] for row in rows[:-1]],seam,.00188,4)
    o.cord([*rows[1],rows[1][0]],tint(cloth,1.08,1.1,1.08),.00165,4)
    if o.i in (0,1,3,5,7,8):
        # Back patch pocket in the yoke and a double topstitch.
        patch=[[rows[i][(9-s*j)%18] for j in (-1,0,1,2,3)] for i in (17,18,19,20)]
        outward=Vector((s*.003,0,-.003))
        for row in patch:
            for j,p in enumerate(row):row[j]=Vector(p)+outward
        o.patch(patch,tint(cloth,1.041,1.058,1.04),normal=(s,0,-1))
        o.cord([row[0] for row in patch[::-1]]+patch[0][1:]+[row[-1] for row in patch[1:]],seam,.0017,4)
    o.bindTo(s)

def coat(o):
    w=o.w
    loose=.016 if o.i in (1,3,5,7,8) else .004
    long=.136 if o.i in (4,9,6) else .018
    over=o.i in (0,2,4,6,9)
    belt=.935-long
    body=[
        (belt,-.012,.203,.142),(belt+.012,-.013,.209,.149),(belt+.038,-.006,.207,.145),
        (belt+.057,-.005,.213,.15),(1.006,0.,.205,.136),(1.041,-.007,.195,.135),
        (1.067,-.008,.194,.131),(1.097,-.011,.177,.128),(1.145,-.009,.177,.131),
        (1.187,-.006,.184,.135),(1.233,.001,.194,.145),(1.269,.0,.203,.153),
        (1.314,.0,.214,.148),(1.362,-.005,.223,.13),(1.391,-.011,.213,.114),
        (1.412,-.011,.184,.103),(1.431,-.012,.147,.092),(1.448,-.014,.108,.078),
        (1.458,-.013,.086,.074)]
    seed=o.i*1.954
    def wrinkle(a,y,i):
        hem=smooth(remap(y,belt+.041,belt+.102))
        chest=1.-smooth(remap(y,1.294,1.422))
        waist=exp(-((y-1.06)/.129)**2)*hem
        armpit=exp(-((y-1.265)/.112)**2)*abs(sin(a))**4
        f=cos(8*a+.788*cos(11*y)+seed)+.56*cos(12*a+seed-3.024*y)
        folds=.0044*f*chest+.00187*sin(a*4.51+1.52*y)*sin(y*39+seed)
        gathers=.00927*sin(62*y+3.43*sin(a+seed))*(.624+waist)*(.729*waist+armpit)
        gravity=.011*cos(a*2+seed)*chest+.009*sin(3*a+seed+y*6.83)*waist
        tension=.005*smooth(remap(abs(sin(a)),.3,1))*sin(4*a+1.3*y)
        return gravity+tension,folds+gathers
    rings=[(0,y,z,r*w+loose,d) for y,z,r,d in body]
    if long>.1:
        rings=[(x,y,z,w+.018*(1.-smooth(remap(y,.913,1.051))),d+.038*(1.-smooth(remap(y,.936,1.055)))) for x,y,z,w,d in rings]
    rows=fabric(o,rings,32,wrinkle,o.jacket)
    shade=tint(o.jacket,.664,.64,.621)
    edge=tint(o.jacket,1.106,1.115,1.116)
    # Waist tape, side seam and a yoke across the shoulders.
    o.cord([*rows[1],rows[1][0]],shade,.00212,5)
    o.cord(rows[14][9:24],shade,.0018,4)
    for s in (-1,1):
        o.cord([row[(s*9)%32] for row in rows[:14]],shade,.0026,5)
        path=[rows[i][j*s] for i,j in ((9,5),(8,4),(7,4),(6,3),(5,3),(4,3))]
        o.cord(path,shade,.0053,5)
        o.cord([Vector(p)+Vector((.0036*s,.005,.0041)) for p in path],edge,.0031,5)
    if not over:
        # Recessed zip and reinforced zip tape.
        center=[Vector(row[0]) for row in rows]
        for j in (-1,1):
            o.cord([p+Vector((j*.0076,0,.002)) for p in center],shade,.00561,5)
        o.cord([p+Vector((0,0,.003)) for p in center],tint(o.jacket,.551,.57,.577,.362),.0032,4)
        o.box(center[-2]+Vector((0,-.012,.005)),(.012,.031,.006),mat('a6aaa2',.351,.616),bevel=.002)
    else:
        # Fit the inset sweater and both lapels to the curved chest.
        # Using the same stations avoids flat triangles cutting into a coat.
        inset=[]
        for i in range(7,len(rows)):
            row=rows[i]
            t=(i-7)/(len(rows)-8)
            width=.019+.068*sin(t*pi*.659)
            fit=[]
            for j in range(7):
                u=(j-3)/3
                x=width*u
                delta=abs(x)
                half=row[:9] if x>=0 else [row[0],*row[:23:-1]]
                k=next((k for k in range(7) if abs(half[k+1][0])>=delta),6)
                v=remap(delta,abs(half[k][0]),abs(half[k+1][0]))
                p=Vector(half[k]).lerp(Vector(half[k+1]),v)
                fit.append(Vector((x,p.y,p.z+.007+4e-3*(1-u*u))))
            inset.append(fit)
        o.patch(inset,o.knit,(0,0,1))
        for s in (-1,1):
            side=[]
            for i,row in enumerate(inset):
                p=row[0 if s<0 else -1]
                r=.017+.016*(i/11)
                tip=.012 if i==7 else 0
                side.append([p+Vector((-.012*s,0,.004)),p+Vector((s*.008,.003,.016)),
                        p+Vector((s*(r+tip),.009,-.004))])
            o.patch(side,edge,(0,0,1))
            o.cord([row[0] for row in side],shade,.00246,4)
            o.cord([row[1] for row in side],o.jacket,.00336,4)
        for row in rows[2:7:2]:
            p=Vector(row[0])+Vector((0,0,.006))
            o.rod(p,p+Vector((0,0,.006)),.0078,mat('352f2a',.344,.295),10)
    # Curved inner band and collar stand. The back rises at the nape.
    collar=[]
    for h,r,d in ((1.419,.103,.092),(1.44,.115,.104),(1.466,.096,.094),(1.479,.082,.082),(1.462,.057,.066)):
        collar.append([(r*sin(tau*j/28),h-.013*cos(tau*j/28),-.011+d*cos(tau*j/28)) for j in range(28)])
    o.patch(collar,o.knit if over else o.jacket,wrap=True)
    o.cord([*collar[3],collar[3][0]],shade,.00213,4)
    return long

def sleeve(o,s,elbow,wrist,bone):
    top=Vector((s*o.w*.18,1.357,-.001))
    elbow=Vector(elbow)
    wrist=Vector(wrist)
    fore=(wrist-elbow).normalized()
    upper=(elbow-top).normalized()
    radius=.074 if o.i in (1,3,5,8) else .067
    r=o.jacket
    band=o.knit if o.i in (0,3,5,8) else tint(r,.79,.801,.813)
    joint=tint(r,.729,.737,.744)
    # Advance along the arm, rounding over the deltoid. Transport the
    # circular frame through the elbow without a flip in the underarm.
    start=top-Vector((.069*s,-.014,.001))
    points=[(start,.643),(top.lerp(start,.49),.875),(top,.991),
        (top.lerp(elbow,.078),1.077),(top.lerp(elbow,.146),1.054),
        (top.lerp(elbow,.25),.996),(top.lerp(elbow,.389),.958),
        (top.lerp(elbow,.443),.956),(top.lerp(elbow,.48),.977),
        (top.lerp(elbow,.523),.936),(top.lerp(elbow,.566),.927),
        (top.lerp(elbow,.631),.881),(top.lerp(elbow,.731),.868)]
    a=points[-1][0]
    b=elbow.lerp(wrist,.237)
    for j in range(1,9):
        t=j/8
        points.append((a.lerp(elbow,t).lerp(elbow.lerp(b,t),t),.859+.07*sin(t*3.6*pi)))
    for t,w in ((.313,.884),(.372,.837),(.44,.854),(.584,.803),(.686,.782),(.748,.791),(.789,.72),(.802,.661),(.925,.602),(.949,.612),(.96,.573),(.965,.406)):
        points.append((elbow.lerp(wrist,t),w))
    rows=[]
    seed=o.i*.712+s*1.588
    side=unit(upper.cross(Vector((0.,0.,1.))))
    for i,(p,size) in enumerate(points):
        axis=unit(points[min(i+1,len(points)-1)][0]-points[max(i-1,0)][0])
        if abs(side.dot(axis))>.968:side=axis.orthogonal()
        normal=unit(axis.cross(side))
        side=normal.cross(axis)
        fold=exp(-((i-16)*.155)**2)*smooth(remap(1.-upper.dot(fore),.0,.81))
        initial=smooth(remap(i,1.,6.))*(1-smooth(remap(i,26.,28.)))
        row=[]
        for j in range(16):
            angle=tau*j/16
            dir=side*cos(angle)+normal*sin(angle)
            wrinkle=sin(i*1.661+2.69*sin(angle)+seed)
            ridge=sin(5*angle+.348*sin(.71*i)+seed)
            dist=radius*size+initial*(.00287*ridge+.00481*wrinkle*fold+
                     .0038*sin(angle*3.1+.417*i)*sin(1.67*i+seed))
            wave=initial*(.0075*sin(angle+seed+.472*i)+.00475*sin(2*angle)*fold)
            row.append(p+dir*dist+axis*wave)
        rows.append(row)
    def material(i,j):
        if i>=27:return band if i!=30 else joint
        if o.i in (0,3,8) and i in (7,9):return o.knit
        return r
    o.patch(rows,material,wrap=True)
    o.panel(rows[-1],band,fore)
    o.cord([*rows[27],rows[27][0]],joint,.0026,4)
    o.cord([row[11 if s==1 else 3] for row in rows[3:28]],joint,.00164,4)
    o.cord([*rows[3],rows[3][0]],r,.0022,4)
    fingers(o,s,wrist,fore,bone)
    o.bindTo(bone)

def finger(o,points,radius,across):
    start,joint,second,end=map(Vector,points)
    delta=unit(end-second)
    # Taper through both interphalangeal joints, with a shallow transverse
    # crease on the inside and pad and nail on opposite sides of the tip.
    guides=[(start,1.),(start.lerp(joint,.76),.902),(joint,.97),
            (joint.lerp(second,.128),.883),(joint.lerp(second,.461),.818),
            (second,.867),(second.lerp(end,.179),.777),(end,.736),
            (end+delta*radius*.397,.632),(end+delta*radius*.653,.421),
            (end+delta*radius*.799,.127)]
    rows=[]
    across=unit(across)
    def axes(i):
        a=guides[max(0,i-1)][0]
        b=guides[min(len(guides)-1,i+1)][0]
        t=unit(b-a)
        out=unit(across.cross(t))
        return unit(t.cross(out)),out
    for i,(p,r) in enumerate(guides):
        w,dorsal=axes(i)
        row=[]
        for k in range(9):
            a=-tau*k/9
            h=sin(a)
            pad=1.07 if h<0 and i>=6 else .929
            row.append(p+radius*r*(w*cos(a)+dorsal*(h*pad)))
        rows.append(row)
    o.patch(rows,o.skinTone,wrap=True)
    o.panel(rows[-1],o.skinTone,delta)
    if o.skinTone.kind!=128:return
    fold=tint(o.skinTone,.908,.844,.873)
    for index in (3,6):
        o.cord(rows[index][1:4],fold,radius*.056,4)
    w,up=axes(7)
    nail=tint(o.skinTone,1.16,1.118,1.234,.376)
    tip=tint(nail,1.033,1.151,1.086,.423)
    cuticle=tint(nail,.842,.821,.83,.477)
    nailbed=[]
    for offset,scale,r in ((-.831,.611,.733),(-.668,.878,.745),(-.333,1.,.734),
                           (.171,.981,.703),(.286,.89,.685),(.365,.631,.656)):
        row=[]
        for k in range(7):
            f=(k-3)/3
            row.append(end+radius*(delta*(offset-.041*f*f)+up*(r-.184*f*f)+w*(.493*scale*f)))
        nailbed.append(row)
    o.patch(nailbed,lambda i,j:tip if i==4 else cuticle if i==0 else nail,normal=up)

def fingers(o,s,wrist,fore,bone):
    # Local frame along the metacarpals. The palm closes around the body
    # of the camera, phone or umbrella in the fingers' own plane.
    direction=fore.copy()
    spread=Vector((0,0,1))
    curl=Vector((-s,0,0))
    if bone==4:
        spread=Vector((-1,0,0))
        curl=Vector((0,0,1))
        direction=unit((.096,1,.022))
    if bone==6:
        direction=unit((-.13*s,.982,.152))
        spread=Vector((0.,0.,-1.))
    if bone==7:
        direction=unit((.13,.736,.67))
        spread=Vector((.129,.652,-.612))
        curl=Vector((.912,.114,-.057))
    if abs(bone)==15:
        direction=unit((-.446*s,.307,.802))
        spread=unit((-.174*s,.957,-.216))
        curl=unit((-.916*s,-.311,-.193))
    if bone==14:
        direction=unit((-.164*s,.282,.951))
        spread=unit((-.612*s,.764,-.122))
        curl=unit((-.711*s,-.658,-.247))
    if bone==11:
        direction=unit((-.732,.538,.423))
        spread=Vector((.394,.917,-.493))
        curl=Vector((-.481,-.05,-.872))
    if abs(bone)==16:
        direction=unit((-.133*s,.937,.261)) if s<0 else unit((-.859,.162,.475))
        spread=unit((.047,.167,-1.)) if s<0 else unit((.327,.09,.88))
        curl=unit((-s,.23,.178)) if s<0 else unit((-.211,.95,-.012))
    if abs(bone)==17:
        direction=unit((-.135*s,.821,.629))
        spread=unit((.086*s,.589,-.747))
        curl=unit((-s,.046,.02))
    if abs(bone)==18:
        direction=unit((-.217*s,.519,.84))
        spread=unit((0,.89,-.447))
        curl=Vector((-s,0,0))
    if abs(bone)==19:
        direction=unit((-.174*s,.973,.125))
        spread=Vector((s,.063,0))
        curl=Vector((0,0,-1))
    if abs(bone)==20:
        direction=unit((-.151*s,.326,.965))
        spread=unit((0,.937,-.321))
        curl=unit((-s,.06,.03))
    spread=unit(spread-direction*spread.dot(direction))
    normal=unit(direction.cross(spread))
    if normal.dot(curl)<0:normal=-normal
    if direction.cross(spread).dot(normal)<0:spread=-spread
    grip=abs(bone) in (6,7,11,14,15,16,17,19,20)
    hand=.921 if o.i in (1,4,7,8) else 1.
    rows=[]
    for y,w,h,z in ((-.029,.031,.019,.002),(.005,.029,.02,.002),(.036,.039,.018,-.001),
                        (.059,.043,.016,.001),(.076,.039,.013,.004),(.083,.034,.009,.005)):
        row=[]
        for j in range(14):
            a=tau*j/14
            row.append(wrist+hand*(direction*y+spread*w*cos(a)+normal*(z+h*sin(a))))
        rows.append(row)
    o.patch(rows,o.skinTone,wrap=True)
    o.panel(rows[-1],o.skinTone,direction)
    for j in range(4):
        digit=(j if spread.z<.0 else 3-j)
        length=(.079,.085,.079,.066)[digit]*hand
        lateral=(j-1.5)*.0187*hand
        fan=(j-1.5)*(.228 if bone==4 else .014 if grip else .029)
        angle=(.127,.62,1.2) if not grip else (.484,1.37,2.11)
        if bone==4:angle=(.017,.068,.211)
        if bone==6:angle=(.401,1.12,1.781)
        if bone==11:angle=(.901,1.936,2.676)
        if abs(bone)==16:angle=(.362,.982,1.631) if s<0 else (.098,.838,1.25)
        if abs(bone)==17:angle=(.636,1.533,2.386)
        if abs(bone)==18:angle=(.051,.068,.128)
        if abs(bone)==19:angle=(.707,1.805,2.664)
        p=wrist+direction*(.069*hand-abs(lateral)*.185)+spread*lateral+normal*.004
        pts=[p]
        for a,weight in zip(angle,(.413,.322,.265)):
            p=p+unit(direction*cos(a)+normal*sin(a)+spread*fan)*length*weight
            pts.append(p)
        finger(o,pts,(.01053 if digit!=3 else .0091)*hand,spread)
    lateral=(spread if spread.z>.0 else -spread)
    if bone in (4,11,7):lateral=-spread
    if bone==6:lateral=Vector((0,0,-1))
    p=wrist+direction*.022+normal*.005+lateral*.017
    t1=p+direction*.016+normal*.012+lateral*.023
    t2=t1+direction*.022+normal*(.019 if grip else .011)+lateral*(.003 if grip else .016)
    t3=t2+direction*.022+normal*(.017 if grip else .006)+lateral*(-.012 if grip else .009)
    finger(o,[p,t1,t2,t3],.01326*hand,unit(direction.cross(lateral)))
    if o.skinTone.kind==128:
        def palm(x,y):
            r=.019-.073*y
            return wrist+hand*(spread*x+direction*y+normal*(.002+r*sqrt(max(0,1-(x/.04)**2))))
        line=tint(o.skinTone,.926,.867,.868)
        o.cord([palm(x,.058+.003*sin(81*x)) for x in (-.028,-.018,0,.016,.029)],line,.0005,4)
        o.cord([palm(x,.041-.34*x) for x in (-.022,-.008,0,.009,.013)],line,.00047,4)

def vest(o):
    # Cut the high-visibility mesh to the same chest stations as the coat.
    orange=mat('ef7824' if o.i==0 else 'cede43',.582,0,131)
    glow=mat('e9ecc6',.413,.216,135,.027)
    binding=mat('263f42',.396,.28)
    outline=[(1.038,.22,.153),(1.06,.214,.157),(1.104,.208,.151),
        (1.151,.201,.153),(1.178,.202,.154),(1.221,.216,.159),(1.262,.223,.17),
        (1.324,.227,.172),(1.382,.222,.148),(1.41,.204,.131),(1.434,.174,.086),(1.446,.141,.052)]
    for side in (-1,1):
        def site(row,t):
            y,width,d=outline[row]
            return (side*o.w*width*sin(t),y,d*cos(t)-.0035)
        for s in [0,1]:
            top=[]
            for row in range(len(outline)):
                a,b=(.064,pi*.5) if row<6 else (.489,.968)
                if row==5:a,b=.084,1.234
                if row>8:a,b=.607,1.142
                if s==1:a,b=pi-b,pi-a
                top.append([site(row,lerp(a,b,j/12)) for j in range(13)])
            def trim(i,j):
                if j in (0,11):return binding
                if i in (1,4) or (i>=5 and j in (4,5,6,7)):return glow
                return orange
            o.patch(top,trim,lambda i,j:(side*.585,0,.615 if not s else -.615))
            o.cord([q[0] for q in top],binding,.0031)
            o.cord([q[-1] for q in top],binding,.0031)
        # Shoulder turn over the top of the jacket.
        front=[site(11,lerp(.607,1.142,j/12)) for j in range(13)]
        back=[site(11,pi-lerp(.607,1.142,j/12)) for j in range(13)]
        o.patch([front,back],lambda i,j:glow if 3<j<8 else orange,(0,1,0))
    for i in range(2):o.box((0,1.097+i*.08,.152),(.104,.019,.021),binding)
    o.box((-.106,1.295,.155),(.082,.057,.009),glow,(0,-.31,0),.006)
    for i in range(4):o.box((-.124+i*.011,1.298,.162+i*.0034),(.006,.027,.007),binding)
