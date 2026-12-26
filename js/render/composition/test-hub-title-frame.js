import { renderEffectStack } from "../effects/render-effect-stack.js";
import { createTestHubAnalogueEffectRegistry } from "../effects/canvas2d/test-hub-analogue-effects.js";
import { TEST_HUB_TITLE_PALETTES } from "../palettes/test-hub-title-palettes.js";
import { TEST_HUB_TITLE_PRESETS } from "../presets/test-hub-title-presets.js";

export const TEST_HUB_TITLE_DURATION_SECONDS = 8;
export const TEST_HUB_TITLE_MOTIONS = Object.freeze(["signal", "raster", "trace", "orbit"]);
export const TEST_HUB_TITLE_SVG_MOTIONS = Object.freeze([
  "lock", "trace", "phase", "drift", "orbit", "comet", "raster", "fragment", "cascade",
]);
const registry = createTestHubAnalogueEffectRegistry();
const clamp = (value) => Math.max(0, Math.min(1, value));
const smooth = (value) => { const v=clamp(value); return v*v*(3-2*v); };
const out = (value) => 1-Math.pow(1-clamp(value),3);
const back = (value) => { const v=clamp(value),k=1.35; return 1+(k+1)*Math.pow(v-1,3)+k*Math.pow(v-1,2); };

export function formatReiwaDate(iso) {
  if (typeof iso !== "string") return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return "";
  const [, y, m, d] = match.map(Number);
  const date = new Date(Date.UTC(y,m-1,d));
  if (date.getUTCFullYear()!==y || date.getUTCMonth()!==m-1 || date.getUTCDate()!==d) return "";
  if (y < 2019 || (y===2019 && (m<5 || (m===5 && d<1)))) return "";
  const eraYear=y-2018;
  return "令和"+(eraYear===1?"元":String(eraYear))+"年"+m+"月"+d+"日";
}

function validate(ctx, dimensions, options) {
  if (!ctx || typeof ctx.save!=="function" || typeof ctx.measureText!=="function") throw new TypeError("A Canvas 2D context is required");
  const width=Number(dimensions?.width),height=Number(dimensions?.height);
  if (!Number.isInteger(width)||width<1||!Number.isInteger(height)||height<1) throw new RangeError("Title frame dimensions must be positive integers");
  const durationSeconds=options.durationSeconds??TEST_HUB_TITLE_DURATION_SECONDS;
  const timeSeconds=options.timeSeconds??0;
  if (!Number.isFinite(durationSeconds)||durationSeconds<=0) throw new RangeError("Title durationSeconds must be positive");
  if (!Number.isFinite(timeSeconds)||timeSeconds<0) throw new RangeError("Title timeSeconds must be non-negative");
  const presetId=options.presetId??"broadcast-slate";
  if (!Object.hasOwn(TEST_HUB_TITLE_PRESETS,presetId)) throw new RangeError("Unknown title preset: "+presetId);
  const preset=TEST_HUB_TITLE_PRESETS[presetId];
  const paletteId=options.paletteId??preset.palette;
  if (!Object.hasOwn(TEST_HUB_TITLE_PALETTES,paletteId)) throw new RangeError("Unknown title palette: "+paletteId);
  const titleMotion=options.titleMotion??preset.title_motion;
  const svgMotion=options.svgMotion??preset.svg_motion;
  if (!TEST_HUB_TITLE_MOTIONS.includes(titleMotion)) throw new RangeError("Unknown title motion: "+titleMotion);
  if (!TEST_HUB_TITLE_SVG_MOTIONS.includes(svgMotion)) throw new RangeError("Unknown SVG motion: "+svgMotion);
  const svgScale=options.svgScale??preset.svg_scale;
  if (!Number.isFinite(svgScale)||svgScale<=0||svgScale>4) throw new RangeError("svgScale must be between 0 and 4");
  return {width,height,durationSeconds,timeSeconds,presetId,preset,paletteId,titleMotion,svgMotion,svgScale};
}

function fitText(ctx,text,maxSize,maxWidth,family,weight) {
  let size=maxSize;
  ctx.font=weight+" "+size+"px "+family;
  while(ctx.measureText(text).width>maxWidth&&size>20) {
    size-=2;
    ctx.font=weight+" "+size+"px "+family;
  }
  return size;
}
function background(ctx,W,H,theme) {
  ctx.fillStyle=theme.background; ctx.fillRect(0,0,W,H);
  const g=ctx.createRadialGradient(W*.5,H*.48,0,W*.5,H*.48,Math.max(W,H)*.72);
  g.addColorStop(0,theme.glow); g.addColorStop(.58,theme.shade); g.addColorStop(1,theme.background);
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
  ctx.save(); ctx.strokeStyle=theme.grid; ctx.lineWidth=1;
  const step=Math.max(32,Math.round(W/40));
  for(let x=0;x<=W;x+=step){ctx.beginPath();ctx.moveTo(x+.5,0);ctx.lineTo(x+.5,H);ctx.stroke();}
  for(let y=0;y<=H;y+=step){ctx.beginPath();ctx.moveTo(0,y+.5);ctx.lineTo(W,y+.5);ctx.stroke();}
  ctx.restore(); ctx.save(); ctx.strokeStyle=theme.register; ctx.lineWidth=1;
  const m=Math.min(W,H)*.065,L=Math.min(W,H)*.018;
  for(const [x,dx] of [[m,1],[W-m,-1]]) for(const [y,dy] of [[m,1],[H-m,-1]]) {
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx*L,y);ctx.moveTo(x,y);ctx.lineTo(x,y+dy*L);ctx.stroke();
  }
  ctx.restore();
}
function layoutFrame(ctx,W,H,layout,theme) {
  if(layout==="center") return;
  ctx.save();ctx.strokeStyle=theme.register;ctx.lineWidth=1;
  const x=W*.055,y=H*.06,w=W*.89,h=H*.88;
  ctx.strokeRect(x,y,w,h);ctx.beginPath();
  if(layout==="terminal"){ctx.moveTo(x,y+H*.105);ctx.lineTo(x+w,y+H*.105);ctx.moveTo(x,y+h-H*.105);ctx.lineTo(x+w,y+h-H*.105);}
  else {ctx.moveTo(x,y+H*.15);ctx.lineTo(x+w,y+H*.15);}
  const k=Math.min(W,H)*.018;
  for(const [cx,cy,sx,sy] of [[x,y,1,1],[x+w,y,-1,1],[x,y+h,1,-1],[x+w,y+h,-1,-1]]) {
    ctx.moveTo(cx,cy+sy*k);ctx.lineTo(cx,cy);ctx.lineTo(cx+sx*k,cy);
  }
  ctx.stroke();ctx.restore();
}
function drawArtwork(ctx,artwork,W,H,layout,sec,theme,scale,mode) {
  const aw=artwork?.naturalWidth??artwork?.videoWidth??artwork?.width??0;
  const ah=artwork?.naturalHeight??artwork?.videoHeight??artwork?.height??0;
  if(!artwork||aw<=0||ah<=0) return false;
  const ratio=aw/ah,boxW=W*(layout==="terminal"?.22:layout==="archive"?.24:.34)*scale,boxH=H*.19*scale;
  let w=boxW,h=w/ratio;if(h>boxH){h=boxH;w=h*ratio;}
  const x=layout==="terminal"?W*.76-w/2:layout==="archive"?W*.14:(W-w)/2;
  const y=H*.205+(boxH-h)/2,p=clamp((sec-.08)/1.25),settled=smooth(p);
  const image=(dx=0,dy=0,sx=1,sy=1,alpha=1)=>{
    ctx.save();ctx.globalAlpha=alpha;ctx.translate(x+w/2+dx,y+h/2+dy);ctx.scale(sx,sy);ctx.drawImage(artwork,-w/2,-h/2,w,h);ctx.restore();
  };
  if(mode==="lock"){const e=back(p);image(0,-H*.055*(1-e),.82+.18*e,.82+.18*e,out(p));}
  else if(mode==="trace"||mode==="comet"){
    ctx.save();ctx.beginPath();ctx.rect(x,y,w*settled,h);ctx.clip();image();ctx.restore();
    if(p<1){const sx=x+w*settled,g=ctx.createLinearGradient(sx-(mode==="comet"?48:20),0,sx+(mode==="comet"?48:20),0);
      g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(.5,theme.accent);g.addColorStop(1,"rgba(0,0,0,0)");
      ctx.save();if(mode==="comet"){ctx.shadowColor=theme.accent;ctx.shadowBlur=20;}ctx.fillStyle=g;ctx.fillRect(sx-(mode==="comet"?48:20),y-6,mode==="comet"?96:40,h+12);ctx.restore();}
  } else if(mode==="phase"){image(-W*.012,0,1,1,.25*(1-settled));image(W*.012,0,1,1,.2*(1-settled));image(0,0,1,1,out(p));}
  else if(mode==="drift"){const bob=Math.sin(sec*Math.PI*2/5)*H*.006,s=1+.008*Math.sin(sec*Math.PI*2/5);image(0,bob,s,s,1);}
  else if(mode==="orbit"){
    ctx.save();ctx.strokeStyle=theme.orbit;ctx.lineWidth=1;
    [1.15,1.38,1.62].forEach((factor,i)=>{const a=sec*(i%2?-.55:.45)+i*1.3;ctx.beginPath();ctx.ellipse(W*.5,y+h*.5,w*.5*factor,h*.5*factor,a,a,a+Math.PI*(1+i*.12));ctx.stroke();});ctx.restore();
    image(0,0,.92+.08*settled,.92+.08*settled,out(p));
  } else if(mode==="raster"){
    ctx.save();ctx.beginPath();ctx.rect(x,y,w,h*smooth(p));ctx.clip();image();ctx.restore();
    if(p<1){const sy=y+h*smooth(p);ctx.save();ctx.fillStyle=theme.accent;ctx.globalAlpha=.75;ctx.fillRect(x,sy-1,w,2);ctx.strokeStyle=theme.orbit;
      for(let yy=y;yy<sy;yy+=5){ctx.globalAlpha=.12;ctx.beginPath();ctx.moveTo(x,yy);ctx.lineTo(x+w,yy);ctx.stroke();}ctx.restore();}
  } else if(mode==="fragment"){
    const order=[0,5,10,15,3,6,9,12,1,4,11,14,2,7,8,13],cw=w/4,ch=h/4;
    order.forEach((cell,n)=>{const local=clamp((p-n*.038)/.58);if(local<=0)return;const col=cell%4,row=Math.floor(cell/4),dx=x+col*cw,dy=y+row*ch;
      ctx.save();ctx.beginPath();ctx.rect(dx,dy,cw-2,ch-2);ctx.clip();ctx.globalAlpha=out(local);ctx.translate(dx+cw/2,dy+ch/2);const s=.72+.28*out(local);ctx.scale(s,s);ctx.drawImage(artwork,-cw/2,-ch/2,cw,ch);ctx.restore();});
  } else if(mode==="cascade"){
    const strips=6,stripW=w/strips;
    for(let i=0;i<strips;i++){const local=clamp((p-i*.09)/.52);if(local<=0)continue;ctx.save();ctx.beginPath();ctx.rect(x+i*stripW,y,stripW,h);ctx.clip();ctx.globalAlpha=out(local);ctx.translate(0,(1-out(local))*H*.025);ctx.drawImage(artwork,x,y,w,h);ctx.restore();}
  }
  return true;
}
function screenFinish(ctx,W,H,sec,durationSeconds,preset,filmPattern) {
  ctx.save();
  if(preset.screen_profile==="crt"){
    ctx.fillStyle="rgba(0,0,0,.13)";for(let y=0;y<H;y+=4)ctx.fillRect(0,y,W,1);
    const reflection=ctx.createLinearGradient(W*.08,0,W*.82,H);
    reflection.addColorStop(0,"rgba(255,255,255,.035)");reflection.addColorStop(.32,"rgba(255,255,255,.006)");reflection.addColorStop(1,"rgba(255,255,255,0)");
    ctx.fillStyle=reflection;ctx.fillRect(0,0,W,H);
    const vignette=ctx.createRadialGradient(W*.5,H*.48,Math.min(W,H)*.18,W*.5,H*.48,Math.max(W,H)*.76);
    vignette.addColorStop(0,"rgba(0,0,0,0)");vignette.addColorStop(1,"rgba(0,0,0,.36)");ctx.fillStyle=vignette;ctx.fillRect(0,0,W,H);
  }
  const phase=(sec%durationSeconds)/durationSeconds;
  ctx.strokeStyle="rgba(190,205,190,.20)";ctx.lineWidth=1;ctx.strokeRect(W*.025,H*.025,W*.95,H*.95);
  ctx.strokeStyle="rgba(190,205,190,.34)";
  for(const [x,y,sx,sy] of [[W*.025,H*.025,1,1],[W*.975,H*.025,-1,1],[W*.025,H*.975,1,-1],[W*.975,H*.975,-1,-1]]){ctx.beginPath();ctx.moveTo(x+sx*25,y);ctx.lineTo(x,y);ctx.lineTo(x,y+sy*25);ctx.stroke();}
  if(filmPattern){ctx.globalCompositeOperation="soft-light";ctx.globalAlpha=.052;ctx.fillStyle=filmPattern;ctx.fillRect(0,0,W,H);}
  ctx.globalCompositeOperation="screen";
  for(let i=0;i<22;i++){const x=(i*317+phase*(1+i%4)*W)%W,y=(i*197+phase*(1+i%3)*H)%H;ctx.globalAlpha=.07+(i%4)*.018;ctx.fillStyle="#e9eee6";ctx.fillRect(x,y,1+i%2,1+i%2);}
  for(let i=0;i<3;i++){const x=(i*631+phase*(i+1)*W)%W;ctx.globalAlpha=.045;ctx.fillStyle="#e8e9df";ctx.fillRect(x,0,1,H);}
  const leak=ctx.createRadialGradient(W*.02,H*.08,0,W*.02,H*.08,W*.72),leakAlpha=.025+.018*(.5+.5*Math.sin(phase*Math.PI*2));
  leak.addColorStop(0,"rgba(211,151,101,"+leakAlpha+")");leak.addColorStop(1,"rgba(211,151,101,0)");
  ctx.globalAlpha=1;ctx.fillStyle=leak;ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation="source-over";
  for(let i=0;i<12;i++){const y=H*(.085+i*.075);ctx.globalAlpha=.17;ctx.fillStyle="#080a08";ctx.fillRect(W*.012,y-8,W*.012,16);ctx.fillRect(W*.976,y-8,W*.012,16);ctx.strokeStyle="rgba(220,222,210,.22)";ctx.lineWidth=1;ctx.strokeRect(W*.012,y-8,W*.012,16);ctx.strokeRect(W*.976,y-8,W*.012,16);}
  ctx.globalAlpha=.22;ctx.strokeStyle="rgba(221,224,212,.42)";ctx.lineWidth=1;
  for(let i=0;i<17;i++){const x=W*(.12+i*.047);ctx.beginPath();ctx.moveTo(x,H*.026);ctx.lineTo(x,H*(i%4===0?.041:.033));ctx.moveTo(x,H*.974);ctx.lineTo(x,H*(i%4===0?.959:.967));ctx.stroke();}
  ctx.globalAlpha=.12;ctx.fillStyle="#e6d5ad";ctx.fillRect(W*.035,H*(.12+.76*phase),W*.93,1);
  ctx.globalAlpha=.045+.035*(.5+.5*Math.sin(phase*Math.PI*2));ctx.fillStyle="#e6b66d";ctx.fillRect(0,0,W,H);
  ctx.restore();
}

export function renderTestHubTitleFrame(ctx,dimensions,options={}) {
  const input=validate(ctx,dimensions,options),{width:W,height:H,timeSeconds,durationSeconds,presetId,preset,paletteId,titleMotion,svgMotion,svgScale}=input;
  const theme=TEST_HUB_TITLE_PALETTES[paletteId],sec=timeSeconds%durationSeconds,phase=sec/durationSeconds;
  const title=String(options.titleText??""),subtitle=String(options.subtitleText??""),year=String(options.yearText??"");
  const date=formatReiwaDate(options.dateIso??"");
  const layout=preset.layout,centered=layout==="center",artwork=options.artwork??null;
  const hasArtwork=Boolean(artwork&&(artwork.naturalWidth??artwork.width??0)>0&&(artwork.naturalHeight??artwork.height??0)>0);
  const effects=options.effects??[],effectContext={backend:"canvas2d",width:W,height:H,phase:sec,progress:phase,seed:options.seed??0,palette:{accent:theme.accent},sourceId:"test-hub-title"};
  const applyStage=(stage)=>{if(effects.length)renderEffectStack({surface:ctx,effects,context:effectContext,registry:options.effectRegistry??registry,stage,resources:options.resources??{}});};
  ctx.save();ctx.translate(Math.sin(phase*Math.PI*2)*1.2,Math.cos(phase*Math.PI*2)*.75);applyStage("pre-composition");
  if (!options.transparentBackground) background(ctx,W,H,theme);
  layoutFrame(ctx,W,H,layout,theme);applyStage("underlay");
  const enter=out((sec-.05)/.7),leave=1-smooth((sec-(durationSeconds-.8))/.8),alpha=enter*leave;
  const titleX=centered?W*.5:W*.13,align=centered?"center":"left",maxWidth=centered?W*.84:W*.68,left=centered?W*.08:W*.13;
  const titleY=hasArtwork?H*(centered?.555:.57):H*(centered?.445:.47);
  const dateX=layout==="archive"?W*.86:centered?W*.5:W*.13,dateAlign=layout==="archive"?"right":align;
  const yearX=centered?W*.5:W*.86,yearAlign=centered?"center":"right";
  if(hasArtwork)drawArtwork(ctx,artwork,W,H,layout,sec,theme,svgScale,svgMotion);
  ctx.save();ctx.globalAlpha=.78*alpha;ctx.fillStyle=theme.accent;ctx.textAlign=dateAlign;ctx.textBaseline="middle";
  ctx.font="500 "+Math.min(W*.014,H*.024)+"px "+(options.dateFontFamily??'"Noto Sans JP","Yu Gothic",sans-serif');
  ctx.fillText(date,dateX,H*.135);ctx.restore();
  const ru=title||" ",ruSize=fitText(ctx,ru,Math.min(W*.061,H*.122),maxWidth,options.titleFontFamily??'"Space Grotesk","Noto Sans",Arial,sans-serif',"600");
  ctx.save();ctx.textAlign=align;ctx.textBaseline="middle";ctx.font="600 "+ruSize+"px "+(options.titleFontFamily??'"Space Grotesk","Noto Sans",Arial,sans-serif');
  if(titleMotion==="trace"){
    ctx.save();ctx.globalAlpha=.8*alpha*(1-smooth((sec-1.7)/.4));ctx.strokeStyle=theme.accent;ctx.lineWidth=2;const width=ctx.measureText(ru).width;ctx.setLineDash([width,width]);ctx.lineDashOffset=width*(1-out((sec-.1)/1.5));ctx.strokeText(ru,titleX,titleY,maxWidth);ctx.restore();
    ctx.save();ctx.globalAlpha=alpha*smooth((sec-1.35)/.45);ctx.fillStyle=theme.paper;ctx.fillText(ru,titleX,titleY,maxWidth);ctx.restore();
  } else if(titleMotion==="raster"){
    const scan=smooth((sec-.08)/1.65);ctx.save();ctx.globalAlpha=alpha;ctx.beginPath();ctx.rect(left,titleY-H*.08,maxWidth,H*.16*scan);ctx.clip();ctx.fillStyle=theme.paper;ctx.fillText(ru,titleX,titleY,maxWidth);ctx.restore();
    if(scan<1){ctx.fillStyle=theme.accent;ctx.globalAlpha=.8;ctx.fillRect(left,titleY-H*.08+H*.16*scan,maxWidth,2);}
  } else if(titleMotion==="orbit"){
    const reveal=smooth((sec-.16)/1.15);ctx.save();ctx.globalAlpha=alpha*reveal;ctx.translate(titleX,titleY);ctx.rotate((1-reveal)*-.04);ctx.fillStyle=theme.paper;ctx.fillText(ru,0,0,maxWidth);ctx.restore();
  } else {
    ctx.save();ctx.globalAlpha=alpha;ctx.beginPath();ctx.rect(left,titleY-H*.075,maxWidth,H*.15*smooth((sec-.15)/.8));ctx.clip();ctx.fillStyle=theme.paper;ctx.fillText(ru,titleX,titleY,maxWidth);ctx.restore();
  }
  ctx.restore();
  const enIn=smooth((sec-.58)/.76),en=subtitle||" ";ctx.save();ctx.globalAlpha=.82*enIn*leave;ctx.fillStyle=theme.secondary;ctx.textAlign=align;ctx.textBaseline="middle";
  const enSize=fitText(ctx,en,Math.min(W*.023,H*.046),maxWidth,options.subtitleFontFamily??'"Space Grotesk",Arial,sans-serif',"400");
  ctx.font="400 "+enSize+"px "+(options.subtitleFontFamily??'"Space Grotesk",Arial,sans-serif');ctx.fillText(en,titleX,titleY+H*.105,maxWidth);ctx.restore();
  const line=smooth((sec-.48)/.9),lineStart=centered?W*.22:W*.13;ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=theme.accent;ctx.fillRect(lineStart,titleY+H*.17,W*.56*line,2);ctx.restore();
  const yearIn=out((sec-1)/.8);ctx.save();ctx.globalAlpha=yearIn*leave;ctx.fillStyle=theme.accent;ctx.textAlign=yearAlign;ctx.textBaseline="middle";ctx.font="500 "+Math.min(W*.054,H*.098)+"px "+(options.yearFontFamily??'"DM Mono",monospace');
  ctx.fillText(year||"2027",yearX,titleY+H*.265+(1-yearIn)*H*.025);ctx.restore();
  applyStage("post-composition");screenFinish(ctx,W,H,sec,durationSeconds,preset,options.filmPattern??null);applyStage("finish");ctx.restore();
  return Object.freeze({presetId,paletteId,titleMotion,svgMotion,phase,progress:phase,width:W,height:H,durationSeconds,hasArtwork});
}
