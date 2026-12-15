"""Inspection crew in coveralls with a flex-head ratchet at the rear hub."""
from people import Resident,torso,feet,Sculpt,sleeve,mat

def inspector():
    o=Resident(2)
    o.worker=False
    indigo=mat('254259',.772,0,131)
    black=mat('1f252b',.551)
    thread=mat('cfd7cf',.683)
    orange=mat('f27e2b',.532)
    inox=mat('a8afaa',.288,.638,19)
    o.jacket=indigo
    o.pants=mat('1e354a',.815,0,132)
    o.shoe=black
    o.knit=orange
    for s in (-1,1):feet(o,s)
    torso(o)
    o.box((0,1.271,-.125),(.258,.104,.065),indigo,bevel=.01)
    for i in (-1,1):o.box((0,1.269+i*.048,-.16),(.243,.006,.005),orange)
    for x in [-.078,.079]:
        for s in (-1,1):
            o.box((x+.025*s,1.272,-.162),(.009,.051,.005),thread)
        o.box((x,1.295,-.162),(.049,.007,.006),thread)
    o.box((-.078,1.272,-.162),(.042,.007,.006),thread)
    o.box((.079,1.265,-.163),(.059,.009,.006),thread,(0,0,.777))
    o.bindTo(0)
    Sculpt(o).model()
    o.skinTone=mat('171b1f',.679)
    sleeve(o,-1,(-.281,1.068,.136),(-.232,1.146,.392),-15)
    sleeve(o,1,(.27,1.105,.135),(.094,1.141,.392),15)
    o.rod((0,1.176,.49),(0,1.176,.627),.023,inox,12)
    o.rod((0,1.176,.551),(0,1.176,.626),.029,black,12)
    o.rod((0,1.176,.453),(0,1.176,.514),.043,inox,16)
    o.rod((0,1.176,.448),(0,1.176,.459),.026,black,14)
    o.rod((0,1.176,.48),(-.364,1.176,.48),.017,inox,12)
    o.rod((-.114,1.176,.48),(-.328,1.176,.48),.021,orange,12)
    for j in range(9):
        x=-.311+.012*j
        o.rod((x,1.176,.48),(x+.004,1.176,.48),.022,black,10)
    o.bindTo(15)
    o.panel([(-.491,.008,.541),(.491,.008,.541),(.491,.008,-.536),(-.491,.008,-.536)],
        mat('111316',.9,0,82),(0,1,0))
    o.bindTo(9)
    return o
