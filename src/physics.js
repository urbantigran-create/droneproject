const G = 9.81;
const AIR_DENSITY = 1.225;
const DRAG_AREA = 0.18;
const DRAG_COEFFICIENT = 0.8;
const DRAG_K = 0.5 * AIR_DENSITY * DRAG_COEFFICIENT * DRAG_AREA;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const length2 = (vector) => Math.hypot(vector.x, vector.z);

/**
 * A deliberately small, stabilised quadcopter model.
 * The pilot commands an acceleration; gravity, drag and thrust are kept
 * separate so the telemetry panel can show what is really happening.
 */
export class FlightModel {
  constructor(options = {}) {
    this.mass = 1.2;
    this.gravity = G;
    this.wind = { x: 0.12, z: -0.06 };
    this.reset({ altitude: options.altitude ?? 2, keepWind: true });
  }

  reset({ altitude = 0, keepWind = true } = {}) {
    if (!keepWind) this.wind = { x: 0, z: 0 };
    this.altitude = Math.max(0, altitude);
    this.position = { x: 0, z: 0 };
    this.velocity = { x: 0, y: 0, z: 0 };
    this.acceleration = { x: 0, y: 0, z: 0 };
    this.yaw = 0;
    this.pitch = 0;
    this.roll = 0;
    this.battery = 100;
    this.flightTime = 0;
    this.distance = 0;
    this.maxAltitude = this.altitude;
    this.hoverTime = 0;
    this.tracking = false;
    this.hasFlown = this.altitude > 0.5;
    this.landingDetected = false;
    this.throttle = 0.5;
    this.thrust = this.mass * this.gravity;
    this.lift = this.mass * this.gravity;
    this.weight = this.mass * this.gravity;
    this.drag = 0;
    this.lastPosition = { x: 0, z: 0 };
  }

  startTracking() {
    this.tracking = true;
  }

  setMass(mass) {
    this.mass = clamp(Number(mass) || 1.2, 0.4, 4);
    this.weight = this.mass * this.gravity;
  }

  setWind(x, z) {
    this.wind = { x, z };
  }

  update(dt, input = {}, wind = this.wind) {
    dt = clamp(dt, 0, 0.05);
    if (dt === 0) return this.getTelemetry();

    this.wind = { x: wind.x || 0, z: wind.z || 0 };
    const forward = clamp(input.forward || 0, -1, 1);
    const side = clamp(input.side || 0, -1, 1);
    const vertical = clamp(input.vertical || 0, -1, 1);
    const yawInput = clamp(input.yaw || 0, -1, 1);

    this.yaw += yawInput * dt * 1.25;
    if (this.yaw > Math.PI * 2) this.yaw -= Math.PI * 2;
    if (this.yaw < 0) this.yaw += Math.PI * 2;

    // Forward is -Z in the scene. Yaw rotates the whole aircraft around Y.
    const sinYaw = Math.sin(this.yaw);
    const cosYaw = Math.cos(this.yaw);
    const forwardX = sinYaw;
    const forwardZ = -cosYaw;
    const sideX = cosYaw;
    const sideZ = sinYaw;
    const controlAcceleration = 2.35;
    const verticalAcceleration = 1.85;

    const control = {
      x: (forwardX * forward + sideX * side) * controlAcceleration,
      y: vertical * verticalAcceleration,
      z: (forwardZ * forward + sideZ * side) * controlAcceleration,
    };

    // Drag acts on airspeed, not ground speed. This is what makes wind visible.
    const relative = {
      x: this.velocity.x - this.wind.x,
      y: this.velocity.y,
      z: this.velocity.z - this.wind.z,
    };
    const relativeSpeed = Math.hypot(relative.x, relative.y, relative.z);
    const dragForce = {
      x: -DRAG_K * relativeSpeed * relative.x,
      y: -DRAG_K * relativeSpeed * relative.y,
      z: -DRAG_K * relativeSpeed * relative.z,
    };
    const dragAcceleration = {
      x: dragForce.x / this.mass,
      y: dragForce.y / this.mass,
      z: dragForce.z / this.mass,
    };

    // Thrust counteracts gravity and supplies the pilot's commanded acceleration.
    const onSupport = this.altitude <= 0 && vertical <= 0 && this.velocity.y <= 0;
    const thrustAcceleration = {
      x: control.x,
      y: onSupport ? 0 : this.gravity + control.y,
      z: control.z,
    };
    this.acceleration = {
      x: thrustAcceleration.x + dragAcceleration.x,
      y: thrustAcceleration.y - this.gravity + dragAcceleration.y,
      z: thrustAcceleration.z + dragAcceleration.z,
    };

    this.velocity.x += this.acceleration.x * dt;
    this.velocity.y += this.acceleration.y * dt;
    this.velocity.z += this.acceleration.z * dt;

    // A tiny stabilisation damping keeps the learning model forgiving.
    const damping = Math.exp(-0.32 * dt);
    this.velocity.x *= damping;
    this.velocity.z *= damping;
    this.velocity.y *= Math.exp(-0.5 * dt);

    const oldX = this.velocity.x * dt;
    const oldZ = this.velocity.z * dt;
    this.altitude += this.velocity.y * dt;
    if (this.altitude <= 0) {
      if (this.velocity.y < 0 && this.hasFlown) this.landingDetected = true;
      this.altitude = 0;
      this.velocity.y = 0;
    }

    // Horizontal position is kept in the model as well as in the 3D scene.
    this.position = this.position || { x: 0, z: 0 };
    this.position.x = (this.position.x || 0) + oldX;
    this.position.z = (this.position.z || 0) + oldZ;
    this.distance += Math.hypot(oldX, oldZ);
    this.maxAltitude = Math.max(this.maxAltitude, this.altitude);
    if (this.altitude > 0.5) this.hasFlown = true;

    const horizontalSpeed = length2(this.velocity);
    const inHoverWindow = this.altitude >= 1.5 && this.altitude <= 2.5 && horizontalSpeed < 0.28 && Math.abs(this.velocity.y) < 0.28;
    if (this.tracking) {
      this.flightTime += dt;
      this.hoverTime = inHoverWindow ? this.hoverTime + dt : 0;
      const powerUse = 0.009 + Math.abs(vertical) * 0.014 + horizontalSpeed * 0.003;
      this.battery = Math.max(0, this.battery - powerUse * dt);
    }

    this.throttle = clamp(0.5 + control.y / (this.gravity * 2) + horizontalSpeed * 0.018, 0.25, 1);
    this.weight = this.mass * this.gravity;
    this.lift = this.mass * thrustAcceleration.y;
    this.thrust = this.mass * Math.hypot(thrustAcceleration.x, thrustAcceleration.y, thrustAcceleration.z);
    this.drag = Math.hypot(dragForce.x, dragForce.y, dragForce.z);

    // Visual attitude follows the commanded thrust vector, not the velocity.
    const targetPitch = clamp((forward * 0.19 - side * 0.025), -0.22, 0.22);
    const targetRoll = clamp(-side * 0.19, -0.22, 0.22);
    const attitudeEase = 1 - Math.exp(-7 * dt);
    this.pitch += (targetPitch - this.pitch) * attitudeEase;
    this.roll += (targetRoll - this.roll) * attitudeEase;

    return this.getTelemetry();
  }

  getTelemetry() {
    return {
      altitude: this.altitude,
      verticalSpeed: this.velocity.y,
      speed: length2(this.velocity),
      velocity: { ...this.velocity },
      acceleration: { ...this.acceleration },
      heading: ((this.yaw * 180 / Math.PI) % 360 + 360) % 360,
      yaw: this.yaw,
      pitch: this.pitch,
      roll: this.roll,
      battery: this.battery,
      flightTime: this.flightTime,
      distance: this.distance,
      maxAltitude: this.maxAltitude,
      hoverTime: this.hoverTime,
      tracking: this.tracking,
      thrust: this.thrust,
      lift: this.lift,
      weight: this.weight,
      drag: this.drag,
      throttle: this.throttle,
      mass: this.mass,
      wind: { ...this.wind },
      onGround: this.altitude <= 0.02,
      hasFlown: this.hasFlown,
      landingDetected: this.landingDetected,
      position: { ...(this.position || { x: 0, z: 0 }) },
    };
  }
}
