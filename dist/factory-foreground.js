// Retired assembly/debris interfaces retained for old callers; the warehouse is one painted scene.
export function preloadFactoryCanopy(){return Promise.resolve(null);}
export function factoryCanopyVisible(){return false;}
export function productionRobotSize(im,elite=false){const h=elite?64:54;return {w:h*im.naturalWidth/im.naturalHeight,h};}
export function drawFactoryCanopy(){}
export function drawFactoryDebris(){}
