"""Bridge steelwork and high road fittings. The span follows the world X axis."""
from mesh import *

lead=mat('4c555b',.457,.62,19)
iron=mat('212a31',.472,.53,19)
stainless=mat('c0c9c9',.365,.672,19)
red=mat('c3351c',.377,.333,19)
deep=mat('8d2a20',.407,.354,19)
edge=mat('e84b30',.381,.328,19)
cap=mat('76211c',.437,.492,19)
wire=mat('535659',.41,.725,19)
concrete=mat('8d8a81',.791,.067,20)
light=mat('fff1bb',.194,.12,21,2.9)
stripe=mat('f2eee6',.43,.083)
orange=mat('e46e19',.252,.147,4,.38)
warning=mat('d11f11',.154,.13,97,2.46)
rubber=mat('191b1b',.794)

def portal():
    o=Model()
    # Fabricated box legs and diaphragms.
    for s in (-1,1):
        z=8.715*s
        o.box((0,-4.426,z),(5.39,5.19,5.247),concrete,bevel=.172)
        o.box((0,-1.862,z),(4.349,.541,4.217),lead)
        for k in range(6):
            y=12*k-1.73
            ratio=k/5
            w=3.897-ratio*1.762
            h=3.096-ratio*.889
            o.box((0,y+6,z),(w,12,h),red,bevel=.061)
            o.box((0,y+.096,z),(w+.078,.197,h+.117),deep)
            o.box((0,y+11.94,z),(w+.046,.154,h+.079),edge)
            for d in (-1,1):
                o.box((0,y+6,z+h*.5*d),(.231,11.94,.087),deep)
                for j in (-1,1):
                    o.box((d*(w*.5-.071),y+6,z+j*(h*.5-.103)),(.32,12.031,.288),edge)
                o.box((d*w*.5,y+6,z),(.079,11.941,.171),deep)
                for j in range(2):
                    o.box((d*w*.5,y+(j+1)*4,z),(.054,.084,h*.96),deep)
            if k<2:
                for d in (-1,1):
                    for x in (-1,1):
                        for j in range(5):
                            a=y+.134+j*.451
                            o.rod((x*w*.5,a,z+d*(h*.5-.143)),(x*(w*.5+.115),a,z+d*(h*.5-.143)),.052,stainless,6)
        # Cast saddle, maintenance platform and aviation obstruction beacons.
        o.box((0,70.733,z),(4.86,1.175,3.85),deep)
        o.box((0,71.26,z),(6.326,.225,4.323),lead)
        o.box((0,72.45,z),(3.24,2.446,2.41),edge,bevel=.385)
        for i in (-1,1):
            o.box((i*1.693,72.312,z),(.519,1.973,1.824),red)
            o.box((0,72.383,z+2.1*i),(6.288,.082,.082),stainless)
            o.box((3.087*i,72.383,z),(.082,.082,4.26),stainless)
            for j in range(-3,4):
                o.rod((j,71.27,z+i*2.098),(j,72.41,z+i*2.098),.039,stainless,6)
        o.rod((0,73.66,z),(0,75.077,z),.082,iron,8)
        o.rod((0,74.902,z),(0,75.393,z),.274,warning,12,.185)
        # Light washes up the inner flange beneath each brace.
        for level in (3,19,35,51,67):
            o.box((0,level,z-s*1.56),(.77,.206,1.047),deep)
            o.box((0,level+.128,z-s*1.861),(.643,.057,.399),light)
        o.box((0,1.2,z-s*1.586),(1.33,2.1,.027),stripe)
        for j in range(4):o.box((0,.472+.506*j,z-s*1.609),(1.331,.27,.036),red)
    for j,h in enumerate((10.5,25.02,39.54,54.06,68.58)):
        w=2.6-.227*j
        o.box((0,h,0),(w,1.92,15.171),red)
        for s in (-1,1):
            o.box((0,h+.997*s,0),(w+.261,.161,15.378),deep)
            o.box((w*.5*s,h,0),(.075,.122,14.557),edge)
        if j:
            for s in (-1,1):
                o.rod((s*.291,h-13.848,-7.941*s),(s*.291,h-.822,7.941*s),.484,edge,4)
            o.box((0,h-7.26,0),(1.555,1.37,1.319),deep)
    for s in (-1,1):
        o.box((1.426*s,10.581,0),(.184,1.82,5.06),lead,bevel=.055)
        o.label([(s*1.523,10.58+.856*y,-s*2.438*z) for z,y in [(-1,1),(1,1),(1,-1),(-1,-1)]],362,(s,0,0),.386)
        for d in (-1,1):
            o.box((s*1.373,10.51,d*5.037),(.17,.094,4.796),light)
    return o

def span(detail):
    o=Model()
    o.box((0,-.564,0),(8.001,.714,19.523),lead)
    o.box((0,-.173,0),(8.001,.249,19.698),concrete)
    o.box((0,-.743,0),(.976,.773,20.14),deep)
    for side in (-1,1):
        z=side*8.69
        o.box((0,.045,z),(8.001,.264,3.792),concrete)
        o.box((0,-1.68,z),(8.007,2.194,.355),red)
        for h in (-.61,-2.744):
            o.box((0,h,z),(8.018,.163,1.444),deep)
        for j in (-3.77,0,3.77):
            o.box((j,-1.66,z),(.083,2.173,1.17),red)
        o.rod((-4,-2.706,z),(4,-.641,z),.167,edge,4)
        o.rod((0,.171,z),(0,1.46,z),.196,iron,10)
        o.rod((0,1.25,z),(0,1.776,z),.112,red,10)
        o.rod((0,.17,z),(0,.22,z),.397,lead,10)
        o.rod((0,1.486,z),(0,1.846,z),.135,stainless,10)
        # Inboard barrier, handrails and illuminated markers.
        o.box((0,.154,side*6.622),(8.002,.305,.604),concrete)
        o.box((0,.537,side*6.623),(8.002,.443,.414),red)
        o.box((0,.859,side*6.592),(8.002,.063,.312),stripe)
        for zz in (6.657,10.243):
            for height in (.86,1.047,1.344):
                o.rod((-4,height,zz*side),(4,height,zz*side),.056 if height>1.14 else .032,edge,7)
            for j in range(-2,2):
                x=(j+.5)*2
                o.box((x,.747,zz*side),(.103,1.302,.092),deep)
                if detail:
                    o.box((x,.316,zz*side),(.232,.317,.216),red,bevel=.023)
                    o.box((x,1.254,zz*side),(.131,.087,.146),stainless)
                    o.rod((x-.031,1.119,zz*side),(x+.031,1.119,zz*side),.094,orange,10)
        if detail:
            for j in range(16):
                x=-3.75+.5*j
                o.box((x,.533,10.243*side),(.02,.735,.043),red)
                if j%2==0:
                    for h in (.433,.605):
                        o.rod((x,h,6.414*side),(x,h,6.397*side),.029,lead,6)
            for i in (-1,1):
                o.box((i*1.74,.61,6.41*side),(.714,.116,.049),light)
                o.box((i*2,.136,6.311*side),(.924,.056,.013),stripe)
        else:
            o.box((0,.567,6.414*side),(7.88,.064,.049),light)
    return o

def marker():
    o=Model()
    o.rod((0,-.253,0),(0,2.918,0),.043,stainless,8)
    for i in range(7):o.rod((0,.545+i*.328,0),(0,.871+i*.328,0),.051,red if i%2==0 else stripe,9)
    o.rod((0,2.868,0),(0,3.048,0),.081,orange,9)
    o.box((0,2.516,.066),(.157,.493,.053),red,bevel=.018)
    for y in (2.397,2.641):o.box((0,y,.103),(.129,.098,.036),light)
    return o

def models():
    yield 'unkaiTower',portal()
    yield 'unkaiDeck',span(True)
    yield 'unkaiSpan',span(False)
    yield 'snowPole',marker()
