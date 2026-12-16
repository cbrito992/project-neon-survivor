export const keys = {};
export const joystick = { x: 0, y: 0, active: false };

let moveFinger=null;
let touchStartX = 0;
let touchStartY = 0;

// Captura de Teclado (PC)
window.addEventListener('keydown', e => {
    if (e.target.type === 'range' && e.key.startsWith('Arrow')) return;
    keys[e.key.toLowerCase()] = true;
});
window.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);

// Captura de Toque e Arraste (Mobile)
window.addEventListener('touchstart', e => {
    if (!['gameCanvas','field'].includes(e.target.id)) return;
    if(joystick.active)return;
    const finger=e.changedTouches[0];
    moveFinger=finger.identifier;
    touchStartX = finger.clientX;
    touchStartY = finger.clientY;
    joystick.active = true;
}, { passive: false });

window.addEventListener('touchmove', e => {
    if (!joystick.active) return;
    const finger=Array.from(e.touches).find(t=>t.identifier===moveFinger);
    if(!finger)return;
    let dx = finger.clientX - touchStartX;
    let dy = finger.clientY - touchStartY;

    let dist = Math.hypot(dx, dy);
    let maxDist = 50;
    if (dist > maxDist) {
        dx = (dx / dist) * maxDist;
        dy = (dy / dist) * maxDist;
    }

    joystick.x = dx / maxDist;
    joystick.y = dy / maxDist;
}, { passive: false });

window.addEventListener('touchend', e => {
    if(!Array.from(e.changedTouches).some(t=>t.identifier===moveFinger))return;
    joystick.active = false;
    joystick.x = 0;
    joystick.y = 0;
});

export function isPressed(key) {
    return !!keys[key.toLowerCase()];
}
function clearInput() {
    for (const key of Object.keys(keys)) delete keys[key];
    Object.assign(joystick, {active:false,x:0,y:0});
}
window.addEventListener('blur',clearInput);
window.addEventListener('touchcancel',clearInput);
