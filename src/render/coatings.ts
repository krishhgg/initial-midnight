import {members} from '../sim/meet'
import type { Shape } from './mesh'

// Density of reflective flakes in the base coat. A negative value selects
// mica over a light ground, with interference at oblique angles.
const flakes=new Map([
  [0xf6f2e5,.011],[0xffc322,.068],[0x535d68,.847],[0xe8eaf0,.021],
  [0xd91822,.043],[0x4196bf,.738],[0xae6234,.637],
  [0xf4f2ee,-.631],[0xe33128,.014],[0xfac82c,.236],[0x2560a1,.72],
  [0x275449,.657],[0x373946,.781],[0xb6b9bd,.911],[0xa8653d,.792],
])
for(const {paint,flake} of members)flakes.set(parseInt(paint.slice(1),16),flake)
export function coating([r,g,b]:Shape){
  const index=(Math.round(255*r)<<16)|(Math.round(255*g)<<8)|Math.round(255*b)
  return flakes.get(index)??.318
}
