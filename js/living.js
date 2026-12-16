import {loadImage,SPRITES} from './assets.js';

const tau=Math.PI*2;
export function eyelid(time,charging) {
    return charging?1:Math.min(1,Math.abs(time%213-100)/7);
}
function eye(c,x,y,r,t,aim,color,charge){
    c.save();
    c.translate(x,y);
    const open=eyelid(t,charge);
    c.fillStyle='#200c22';
    c.beginPath(); c.arc(0,0,r,0,tau); c.fill();
    c.scale(1,.06+open*.94);
    c.fillStyle=charge?'#fffde7':color;
    c.beginPath(); c.arc(0,0,r*.92,0,tau); c.fill();
    if(r>=6){
        c.strokeStyle=charge?'#ff8555':'#ffefb5'; c.lineWidth=.7; c.beginPath();
        for(let i=0;i<20;i++){c.rotate(tau/20);c.moveTo(r*.62,0);c.lineTo(r*.91,0);}
        c.stroke();
    }
    c.translate(r*.33*Math.cos(aim),r*.33*Math.sin(aim));
    c.fillStyle='#16081c';
    c.beginPath(); c.ellipse(0,0,r*(charge?.12:.29),r*.59,0,0,tau); c.fill();
    c.fillStyle='white'; c.fillRect(-r*.4,-r*.54,r*.35,r*.35);
    c.restore();
}

// Split each limb at its joint. Coordinates are in the original sprite's pixel grid.
function joint(c,img,x,y,w,h,px,py,angle){
    c.save(); c.translate(px,py); c.rotate(angle);
    c.drawImage(img,x,y,w,h,x-px,y-py,w,h);
    c.restore();
}
export function creature(c,e,size) {
    if(e.mass){
        // The colony grows new nerve endings with each generation.
        c.save();c.scale(size/100,size/100);
        const count=Math.min(12,5+e.generation);
        c.fillStyle='#4a0b2e';c.strokeStyle='#ff864c';c.lineWidth=2;
        c.beginPath();c.arc(0,0,29,0,tau);c.fill();c.stroke();
        for(let i=0;i<count;i++){
            const angle=i*tau/count+e.age*.012;
            const y=39+5*Math.sin(e.age*.07+i*2)-(e.warning?8:0);
            c.save();c.rotate(angle);
            c.beginPath();c.moveTo(-7,23);c.quadraticCurveTo(-12,y,4,y+10);
            c.lineTo(7,23);c.fill();c.stroke();
            eye(c,0,y-5,5,e.age+i*13,e.gaze-e.rotation-angle,'#ff9059',e.warning);
            c.restore();
        }
        eye(c,0,0,19,e.age,e.gaze-e.rotation,'#ff5244',e.warning);
        c.restore();return true;
    }
    const asset=loadImage(e.isBoss?SPRITES.bosses[e.shape]:e.sprite);
    if(!asset?.ready) return false;
    const img=asset.image, n=img.width, t=e.age, charge=e.ritual||e.warning;
    const a=e.gaze-e.rotation, wave=Math.sin(t*.084), pull=charge?1:0;
    c.save(); c.imageSmoothingEnabled=false;
    c.scale(size/n,size/n); c.translate(-n/2,-n/2);
    const kind=e.isBoss?e.shape:e.type;
    if(kind==='hexagon'){
        // Radial cuts leave a solid central disc and six independently flexing claws.
        c.translate(56,48);
        for(let i=0;i<6;i++){
            const b=i*tau/6, x=29*Math.cos(b),y=29*Math.sin(b);
            c.save(); c.translate(x,y);
            c.rotate(.23*Math.sin(t*.066+i*1.7)+(i%2?1:-1)*pull*.49);
            c.translate(-x,-y);
            c.beginPath(); c.arc(0,0,90,b-.525,b+.525); c.arc(0,0,28,b+.525,b-.525,true);
            c.closePath(); c.clip(); c.drawImage(img,-56,-48); c.restore();
        }
        c.save(); c.beginPath(); c.arc(0,0,30,0,tau); c.clip(); c.drawImage(img,-56,-48); c.restore();
        for(let i=0;i<6;i++){
            const b=i*tau/6+Math.PI/2;
            eye(c,24*Math.cos(b),24*Math.sin(b),4,t+i*4,a,'#ff54b9',charge);
        }
    } else if(kind==='normal') {
        for(let i=0;i<2;i++) joint(c,img,i*24,0,24,22,11+i*26,21,(i?1:-1)*(.24*wave+.13));
        c.drawImage(img,0,21,48,27,0,21,48,27);
        eye(c,24,26,4,t,a,'#ff8976',charge);
    } else if(['elite','triangle','shrine','tank','crystal'].includes(kind)){
        const w=Math.floor(n*.29), hinge=n*.56;
        const bend=kind==='shrine'||kind==='tank' ? .035*wave+.24*pull : .105*wave-.22*pull;
        joint(c,img,0,0,w,n,w,hinge,bend);
        joint(c,img,n-w,0,w,n,n-w,hinge,-bend);
        c.drawImage(img,w-1,0,n-w*2+2,n,w-1,0,n-w*2+2,n);
        if(kind==='triangle') eye(c,56,25,6,t,a,'#ff8251',charge);
        if(kind==='tank') eye(c,24,26,4,t,a,'#84eaff',charge);
        if(kind==='elite') eye(c,24,21,4,t,a,'#ff92de',charge);
    } else {
        c.drawImage(img,0,0);
        if(kind==='square') eye(c,56,43,6,t,a,'#75eaff',charge);
        if(kind==='circle') eye(c,56,51,13,t,a,'#ff982a',charge);
        if(kind==='ranged') eye(c,24,29,4,t,a,'#efaaff',charge);
        if(kind==='fast') eye(c,24,27,3,t,a,'#ffef8d',charge);
    }
    c.restore();
    return true;
}

export const bosses={
    square:['Basílica Oca','Cruz de vidro','A primeira capela da Grade ainda recebe pedidos de socorro. Responde com quatro raios.'],
    circle:['Íris de Sal','Coro partido','A Corrupção fundiu as lentes dos observatórios. Uma delas continua cega. Atravesse a falha no anel.'],
    triangle:['Véu Rubro','Rasante','Uma vela de resgate aprendeu a caçar os náufragos. Saia da rota quando as asas fecharem.'],
    hexagon:['Seis Viúvas','Estigma','Seis pilotos partilham agora o mesmo ventre. A marca fica onde você estava. Saia dela antes que se abra.']
};
export const archive={
    amalgam:['Amálgama','Quatro sinais presos no mesmo corpo. Rompa os vínculos alaranjados eliminando um deles antes da fusão. A colônia pode voltar a crescer.'],
    normal:['Garra','Os braços das docas arrancavam destroços dos cascos. Agora procuram a cabine pelos flancos.'],
    fast:['Ferrão','Um mensageiro com a última ordem presa no crânio. Desvie depois que ele alinhar a rota.'],
    ranged:['Oráculo','A lente de navegação ainda prevê encontros. Mude de direção quando o olho abrir.'],
    tank:['Couraça','Um abrigo que se fechou com todos dentro. As placas absorvem 65% do dano enquanto erguidas.'],
    elite:['Serafim','O coro de emergência se dividiu em oito vozes. Passe entre os disparos.']
};

export function ritual(e,p,dt,shots,Projectile) {
    e.flash=Math.max(0,(e.flash||0)-dt);
    if(e.hp<=0 || !e.inView(p)){e.ritual=0;return;}
    if(!e.ritual){
        if(e.cooldown>0||e.dash) return;
        e.ritual=65;
        e.mark={x:p.x,y:p.y};
        e.aim=e.gaze;
        return;
    }
    e.ritual=Math.max(0,e.ritual-dt);
    if(e.ritual) return;
    e.cooldown=e.hp<e.maxHp*.4?72:109;
    e.flash=17;
    const dx=p.x-e.x,dy=p.y-e.y;
    if(e.shape==='square'){
        const u=Math.cos(e.aim),v=Math.sin(e.aim);
        if(Math.min(Math.abs(dx*u+dy*v),Math.abs(dx*v-dy*u))<25) p.takeDamage(19);
    } else if(e.shape==='hexagon'){
        if(Math.hypot(p.x-e.mark.x,p.y-e.mark.y)<104) p.takeDamage(25);
    } else if(e.shape==='triangle') e.dash=34;
    else for(let i=1;i<16;i++){
        const a=e.aim+i*tau/16;
        shots.push(new Projectile(e.x,e.y,e.x+Math.cos(a),e.y+Math.sin(a),e.color,14,true,e.shape));
    }
    return true;
}
export function omen(c,e){
    if(!e.ritual&&!e.flash) return;
    const mark=e.shape==='hexagon'?e.mark:e;
    c.save(); c.translate(mark.x,mark.y); c.rotate(e.aim);
    c.strokeStyle=e.color; c.fillStyle=e.color;
    c.globalAlpha=e.ritual?1-e.ritual/110:e.flash/17;
    c.lineWidth=e.ritual?2:14;
    if(e.ritual)c.setLineDash([9,5]);
    c.beginPath();
    if(mark!==e){
        c.arc(0,0,104,0,tau); if(e.flash)c.fill();
        c.moveTo(e.ritual*1.6,0); c.arc(0,0,e.ritual*1.6,0,tau);
    } else if(e.shape==='triangle'){
        if(e.ritual)c.rect(0,-e.size/2,374,e.size);
    } else {
        const n=e.shape==='square'?4:16;
        for(let i=0;i<n;i++){
            if(n===4||i){c.moveTo(30,0); c.lineTo(n===4?2200:260,0);}
            c.rotate(tau/n);
        }
    }
    c.stroke(); c.restore();
}
