// icons.js — service icons, drawn in a 24 x 24 box around (0,0) with the current stroke/fill colour
const ICON_CUT = '#18202f';   // colour of the little cut-outs (matches the dark button background)
function person(c, x, y, s) {
  c.beginPath(); c.arc(x, y - 7 * s, 2.5 * s, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(x, y - 3.6 * s); c.lineTo(x, y + 2.4 * s);
  c.moveTo(x - 4 * s, y - 0.8 * s); c.lineTo(x, y - 2.4 * s); c.lineTo(x + 4 * s, y - 0.8 * s);
  c.moveTo(x, y + 2.4 * s); c.lineTo(x - 3 * s, y + 9 * s); c.moveTo(x, y + 2.4 * s); c.lineTo(x + 3 * s, y + 9 * s); c.stroke();
}
// Slim side-view plane for the landing / take-off pictograms (nose to the right, flat on the x axis): a thin fuselage,
// one swept wing seen in perspective and a small tail fin. The caller tilts it. Thin on purpose: the original is light.
const PLANE_TILT = 0.36, PLANE_DY = -1.0, PLANE_BAR = 1.7, PLANE_BAR_Y = 5.65;
function slimPlane(c, lean = 0) {                                // lean: tips of the wing and the fin stand more upright
  const L = 8.8, h = 0.8, wing = 2.8, fin = 2.1;                // half length, half thickness, wing / fin height
  c.save(); c.lineWidth = 0.5;
  c.beginPath();
  c.moveTo(-L, -h * 0.85);                                      // fuselage: tapered tail, rounded nose
  c.lineTo(-L * 0.35, -h); c.lineTo(L * 0.72, -h);
  c.bezierCurveTo(L * 0.9, -h, L, -h * 0.5, L, 0);
  c.bezierCurveTo(L, h * 0.5, L * 0.9, h, L * 0.72, h);
  c.lineTo(-L * 0.25, h * 0.9); c.lineTo(-L, h * 0.45); c.closePath();
  c.moveTo(L * 0.32, -h); c.lineTo(L * (lean * 0.6 - 0.12), -h - wing); c.lineTo(L * (lean * 0.6 - 0.36), -h - wing); c.lineTo(-L * 0.18, -h); c.closePath();   // wing
  c.moveTo(-L * 0.55, -h); c.lineTo(L * (lean - 0.9), -h - fin); c.lineTo(L * (lean - 1.04), -h - fin); c.lineTo(-L, -h * 0.8); c.closePath();      // tail fin
  c.fill(); c.stroke(); c.restore();
}
const ICONS = {
  deboard(c) {
    c.beginPath(); c.moveTo(-8, -9); c.lineTo(-8, 7); c.moveTo(-12.4, 2.6); c.lineTo(-8, 7.2); c.lineTo(-3.6, 2.6); c.stroke();
    person(c, 6, 0, 1.0);
  },
  board(c) {
    c.beginPath(); c.moveTo(-8, 9); c.lineTo(-8, -7); c.moveTo(-12.4, -2.6); c.lineTo(-8, -7.2); c.lineTo(-3.6, -2.6); c.stroke();
    person(c, 6, 0, 1.0);
  },
  baggage(c) {
    c.beginPath(); rr(c, -9, -5.5, 18, 14.5, 3); c.fill();
    c.beginPath(); c.moveTo(-3.6, -5.5); c.lineTo(-3.6, -9); c.lineTo(3.6, -9); c.lineTo(3.6, -5.5); c.stroke();
    c.save(); c.strokeStyle = ICON_CUT; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(-4, -3); c.lineTo(-4, 6.5); c.moveTo(4, -3); c.lineTo(4, 6.5); c.stroke(); c.restore();
  },
  fuel(c) {
    c.beginPath(); rr(c, -8, -10, 11, 19.5, 2.2); c.fill();
    c.save(); c.fillStyle = ICON_CUT; c.beginPath(); rr(c, -5.6, -7.6, 6.2, 5.4, 1); c.fill(); c.restore();
    c.beginPath(); c.moveTo(3, -5.5); c.lineTo(6.2, -5.5); c.quadraticCurveTo(8.6, -5.5, 8.6, -2.6); c.lineTo(8.6, 4.4); c.quadraticCurveTo(8.6, 7.4, 6, 7.4); c.stroke();
    c.beginPath(); c.moveTo(-10.5, 9.8); c.lineTo(5.5, 9.8); c.stroke();
  },
  catering(c) {
    c.beginPath(); c.arc(0, 0, 5.4, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, 2.2, 0, TAU); c.stroke();      // plate
    c.beginPath(); c.moveTo(-12.2, -9); c.lineTo(-12.2, -3.6); c.quadraticCurveTo(-12.2, -1.4, -10.2, -1.4);         // fork
    c.quadraticCurveTo(-8.2, -1.4, -8.2, -3.6); c.lineTo(-8.2, -9); c.moveTo(-10.2, -9); c.lineTo(-10.2, 9.4); c.stroke();
    c.beginPath(); c.moveTo(11.6, 9.4); c.lineTo(11.6, -9); c.quadraticCurveTo(8.8, -7, 8.9, -0.6); c.lineTo(11.6, -0.6); c.stroke();   // knife
  },
  takeoff(c) {                       // plane climbing away from the runway
    c.translate(0.7, -0.9); c.save(); c.translate(0, PLANE_DY); c.rotate(-PLANE_TILT); slimPlane(c, 0.2); c.restore();
    c.lineWidth = PLANE_BAR; c.beginPath(); c.moveTo(-8.6, PLANE_BAR_Y); c.lineTo(2.2, PLANE_BAR_Y); c.stroke();
  },
  landing(c) {                       // plane coming down to the runway (warning before a landing)
    c.translate(-0.4, 0.35); c.save(); c.translate(0, PLANE_DY); c.rotate(PLANE_TILT); slimPlane(c); c.restore();
    c.lineWidth = PLANE_BAR; c.beginPath(); c.moveTo(-2.2, PLANE_BAR_Y); c.lineTo(8.6, PLANE_BAR_Y); c.stroke();
  },
};
function drawIcon(c, name, size, color, lw = 2.1) {
  c.save(); c.scale(size / 24, size / 24);
  c.fillStyle = color; c.strokeStyle = color; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round';
  ICONS[name](c); c.restore();
}
