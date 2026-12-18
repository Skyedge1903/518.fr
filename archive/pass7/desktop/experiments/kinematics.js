// Coxa points toward the foot. The femur and tibia lie in its vertical plane.
const Arachnide = (() => {
  const lengths = [0.41, 0.94, 1.35];
  function solve(base, foot, [coxa, femur, tibia] = lengths) {
    const [x, y, z] = base,
      dx = foot[0] - x,
      dz = foot[2] - z,
      dy = foot[1] - y;
    const radius = Math.hypot(dx, dz),
      reach = radius - coxa,
      d = Math.hypot(reach, dy);
    if (
      !Number.isFinite(d) ||
      reach <= 0 ||
      d > femur + tibia ||
      d < Math.abs(femur - tibia)
    )
      throw RangeError("Unreachable target");
    const yaw = Math.atan2(dz, dx);
    const clamp = (v) => Math.max(-1, Math.min(1, v));
    const pitch =
      Math.atan2(dy, reach) +
      Math.acos(
        clamp((femur * femur + d * d - tibia * tibia) / (2 * femur * d)),
      );
    const bend = Math.acos(
      clamp((d * d - femur * femur - tibia * tibia) / (2 * femur * tibia)),
    );
    const point = (r, h) => [
      x + (r * dx) / radius,
      y + h,
      z + (r * dz) / radius,
    ];
    const joint = point(
      coxa + femur * Math.cos(pitch),
      femur * Math.sin(pitch),
    );
    return {
      angles: [yaw, pitch, bend],
      points: [base, point(coxa, 0), joint, foot],
    };
  }
  function gait(t, side, i) {
    const phase = t * 5 + i * Math.PI + (side === 1 ? Math.PI : 0),
      z = i - 1.5;
    const lift = Math.max(0, Math.sin(phase)),
      swing = 0.32 * Math.cos(phase);
    const bob = 0.045 * Math.cos(10 * t);
    return solve(
      [side * 0.32, 0.01 + bob, z * 0.32],
      [
        side * (2.27 - Math.abs(z) * 0.48),
        -0.64 + lift * 0.35,
        z * 1.27 + swing,
      ],
    );
  }
  return { lengths, solve, gait };
})();
if (typeof module !== "undefined") module.exports = Arachnide;
