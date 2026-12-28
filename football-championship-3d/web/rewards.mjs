const KEY='footballBallReward.v1',KIT_KEY='footballKitReward.v1';
export function isGoldCode(value){return String(value??'').trim()==='6767';}
export function isKitCode(value){return String(value??'').trim()==='1212';}
export function loadBallSkin(storage){try{storage??=globalThis.localStorage;return storage?.getItem(KEY)==='gold'?'gold':'classic';}catch{return 'classic';}}
export function redeemBallCode(value,storage){if(!isGoldCode(value))return false;try{storage??=globalThis.localStorage;storage?.setItem(KEY,'gold');}catch{}return true;}
export function loadKitSkin(storage){try{storage??=globalThis.localStorage;return loadBallSkin(storage)==='gold'&&storage?.getItem(KIT_KEY)==='gold'?'gold':'classic';}catch{return 'classic';}}
export function redeemKitCode(value,ballUnlocked,storage){if(!isKitCode(value))return 'wrong';if(!ballUnlocked)return 'locked';try{storage??=globalThis.localStorage;storage?.setItem(KIT_KEY,'gold');}catch{}return 'gold';}
export function ballFaceColor(color,skin){if(skin!=='gold')return color;return color[0]<.2?[.64,.33,.045]:[1,.79,.23];}
export function goldTeamKit(team,darker=false){
 return {...team,goldUniform:true,color:darker?'#c58c24':'#ffda54',accent:darker?'#efb659':'#fff5a0',shirt:darker?[.78,.46,.10]:[1,.79,.23],shorts:darker?[.64,.37,.10]:[.94,.69,.15],sock:darker?[.73,.43,.12]:[.96,.72,.18]};
}
export function visualTeams(base,own,hasGold,peerGold=false){
 if(!hasGold&&!peerGold)return base;
 return base.map((t,i)=>{const gold=i===own?hasGold:peerGold;return gold?goldTeamKit(t,i===1&&hasGold&&peerGold):t;});
}
