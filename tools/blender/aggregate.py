"""Seamless rolled asphalt and secondary fracture masks for the mountain roads."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from periodic import *

def band(a,lo,hi):
    return smooth(np.clip((a-lo)/(hi-lo),0,1))

# A tile spans 2.35 metres. Granite fragments sit in the bitumen at
# several scales. Their top facets are flatter than their exposed edges.
filler=fbm(86,.756,4)
debris=fbm(39,.516,5)
broken=fbm(13,.626,6)
pores=noise(648)
vein=noise(24)
def grit(count,epsilon):
    return blocks(count,int(count*.944),u+epsilon*filler,v+epsilon*debris)
tone,split,d=grit(149,.00133)
dust,seam,r=grit(295,.00083)
cap=band(d+.126*debris,.641,.248)*band(split,.016,.168)
fines=band(r+.213*filler,.689,.31)*band(seam,.016,.213)
cut=band(vein+.629*filler+.284*broken,.127,.667)
grit=.701*cap+.547*fines*(1.-cap)
sink=band(pores-.326*debris,.15,.53)*(1.-cap)
depth=grit*(.812+.438*tone)+.221*filler+.053*broken+.173*debris-.348*sink
depth-=.277*cut
depth=.789*depth+.211*adj(depth,1)
pit=np.maximum(0,adj(depth,1)-depth)*.321+np.maximum(0,adj(depth,3)-depth)*.264
fleck=band(tone,.862,.991)*cap*.119+band(dust,.932,.992)*fines*.22
shade=.473+.064*debris+.046*filler+.032*broken+.059*pores
shade+=cap*(tone*.383-.083)+fines*(dust*.297-.093)+fleck-.142*sink-.439*pit-.084*cut
shade+=.498-np.mean(shade)
slope_map(depth,shade,.791,'aggregate','Rolled granite and binder')

# A lower frequency map stretches over a 10.6 m patch. Fractures run
# along distorted boundaries, with the sharpest breaks surrounded by
# rough exposed aggregate. Pitting follows the open sections of a crack.
bed=fbm(4,.594,6)
frost=fbm(9,.702,7)
soil=fbm(13,.676,6)
rain=fbm(21,.613,5)
chisel=fbm(91,.629,4)
def warp(x,curve,warp):
    return x+.079*curve+.018*warp+.0037*filler+.0011*pores
x=warp(u,bed,soil)
y=warp(v,soil,rain)
light,gap,d=blocks(7,9,x,y)
stones,splits,r=blocks(22,19,x+.013*rain,y+.021*bed)
edge=band(frost-.171*rain+.115*chisel,-.041,.294)
branch=band(d+.144*chisel,.29,.679)
width=np.maximum(.004,.017+.008*rain+.011*chisel)
shadow=(.67+.29*rain)*band(gap,3.01*width,.0)
micro=band(splits,.061,.0)*(.418+.468*edge)*branch
fatigue=(.74*shadow+.447*micro+.19*band(gap,.128,.0))*edge
peel=band(chisel*.731+pores*.466+edge*.34,.279,.751)*branch
chalk=band(soil*.893+rain*.436+bed*.417+.217*chisel,-.239,.362)
# R contains cracks, G controls flaking paint and B moves dust across
# the shoulder. Store as data to keep independent channels untransformed.
rgba=np.stack([fatigue,peel,chalk,np.ones_like(u)],axis=2)
image=bpy.data.images.new('Asphalt fractures and abrasion',width=size,height=size,alpha=False,float_buffer=False,is_data=True)
image.colorspace_settings.name='Non-Color'
image.pixels.foreach_set(np.clip(rgba[::-1],0,1).astype('f').ravel())
image.filepath_raw=str(root/'src/render/bakes/fracture.png')
image.file_format='PNG'
image.save()
print('Baked',image.filepath_raw)
