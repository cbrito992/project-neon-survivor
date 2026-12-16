// Keep distances in game units, independent of device pixel ratio.
export function playfield(width,height) {
    if (!(width>0 && height>0)) return {width:1280,height:720};
    const scale=Math.min(720/Math.min(width,height),1920/Math.max(width,height));
    return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};
}

export function fitCanvas(canvas,config) {
    const size=playfield(canvas.clientWidth,canvas.clientHeight);
    if(canvas.width===size.width && canvas.height===size.height) return false;
    config.canvasWidth=canvas.width=size.width;
    config.canvasHeight=canvas.height=size.height;
    canvas.getContext('2d').imageSmoothingEnabled=false;
    return true;
}
