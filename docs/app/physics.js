/* SKYFORGE solid-object physics.
 * A deliberately small, dependency-free rigid-body layer for the classic
 * Three.js scene. It uses bounding volumes rather than expensive triangle
 * meshes: boxes, spheres and capped cylinders cover the solid architecture,
 * vehicles, drones and loose props without making particles/rings collide.
 */
(function (global) {
  'use strict';

  const EPS = 1e-7;
  const MAX_BODY_RADIUS = 120;
  let nextBodyId = 1;

  function vector(value, fallback) {
    if (value && value.isVector3) return value.clone();
    if (value && Number.isFinite(value.x) && Number.isFinite(value.y) && Number.isFinite(value.z)) {
      return new THREE.Vector3(value.x, value.y, value.z);
    }
    return fallback ? fallback.clone() : new THREE.Vector3();
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function materialsOf(object) {
    if (!object || !object.material) return [];
    return Array.isArray(object.material) ? object.material : [object.material];
  }

  function isDecorative(object, options) {
    if (options.solid === true) return false;
    const u = object.userData || {};
    if (u.physics === 'none' || u.noPhysics || u._beacon || u._godRay) return true;
    if (object.isSprite || object.isPoints || object.isLine || object.isLineSegments) return true;
    const type = object.geometry && object.geometry.type;
    if (type === 'PlaneGeometry' || type === 'CircleGeometry' || type === 'RingGeometry' || type === 'TorusGeometry') return true;
    const materials = materialsOf(object);
    // Transparent surfaces are effects, glass or water unless explicitly
    // marked as solid. Basic materials are used by lights and holograms.
    if (materials.some((m) => m.transparent || m.isMeshBasicMaterial)) return true;
    return false;
  }

  function objectBounds(object) {
    object.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(object);
    if (bounds.isEmpty()) return null;
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    return { bounds, center, size };
  }

  function explicitShape(options) {
    if (!options.shape) return null;
    const type = options.shape;
    if (type === 'sphere') {
      const radius = Math.max(0.01, Number(options.radius) || 0.5);
      return { type, radius, offset: vector(options.offset), fixedQuaternion: false };
    }
    if (type === 'cylinder') {
      return {
        type,
        radius: Math.max(0.01, Number(options.radius) || 0.5),
        halfHeight: Math.max(0.01, Number(options.halfHeight) || 0.5),
        offset: vector(options.offset),
        fixedQuaternion: false
      };
    }
    if (type === 'box') {
      return {
        type,
        halfExtents: vector(options.halfExtents, new THREE.Vector3(0.5, 0.5, 0.5)),
        offset: vector(options.offset),
        fixedQuaternion: false
      };
    }
    if (type === 'torus') {
      const radius = Math.max(0.01, Number(options.radius) || 1);
      const tube = Math.max(0.005, Number(options.tube) || 0.1);
      return {
        type,
        radius,
        tube,
        halfExtents: new THREE.Vector3(radius + tube, radius + tube, tube),
        offset: vector(options.offset),
        fixedQuaternion: false
      };
    }
    return null;
  }

  function shapeFromObject(object, options) {
    options = options || {};
    const explicit = explicitShape(options);
    if (explicit) return explicit;
    if (!object || isDecorative(object, options)) return null;

    const u = object.userData || {};
    if (u.physics === 'none' || u.noPhysics) return null;

    if (object.isGroup) {
      const info = objectBounds(object);
      if (!info) return null;
      const radius = info.size.length() * 0.5;
      if (radius < 0.08 || radius > MAX_BODY_RADIUS) return null;
      // A group bounds box is kept in world axes. This is intentional: a
      // car/train group has several parts and a single conservative body is
      // much more useful than colliders for every bolt and window.
      return {
        type: 'box',
        halfExtents: info.size.multiplyScalar(0.5),
        offset: info.center.sub(object.position),
        fixedQuaternion: true
      };
    }

    if (!object.isMesh || !object.geometry) return null;
    const geometry = object.geometry;
    const p = geometry.parameters || {};
    const scale = object.scale || new THREE.Vector3(1, 1, 1);
    const sx = Math.abs(scale.x), sy = Math.abs(scale.y), sz = Math.abs(scale.z);
    const maxScale = Math.max(sx, sy, sz);
    const type = geometry.type;
    let shape = null;

    if (type === 'BoxGeometry') {
      const half = new THREE.Vector3(
        Math.max(0.005, (Number(p.width) || 1) * sx * 0.5),
        Math.max(0.005, (Number(p.height) || 1) * sy * 0.5),
        Math.max(0.005, (Number(p.depth) || 1) * sz * 0.5)
      );
      if (half.length() < 0.08) return null;
      shape = { type: 'box', halfExtents: half, offset: new THREE.Vector3(), fixedQuaternion: false };
    } else if (type === 'SphereGeometry') {
      const radius = Math.max(0.005, (Number(p.radius) || 1) * maxScale);
      if (radius < 0.08 || radius > MAX_BODY_RADIUS) return null;
      const materials = materialsOf(object);
      if (options.solid !== true && radius < 2 && materials.some((m) => m.emissiveIntensity > 1.5)) return null;
      shape = { type: 'sphere', radius, offset: new THREE.Vector3(), fixedQuaternion: false };
    } else if (type === 'CylinderGeometry' || type === 'ConeGeometry') {
      const top = Number(p.radiusTop !== undefined ? p.radiusTop : (p.radius || 0));
      const bottom = Number(p.radiusBottom !== undefined ? p.radiusBottom : (p.radius || top));
      const radius = Math.max(0.005, Math.max(top, bottom) * Math.max(sx, sz));
      const halfHeight = Math.max(0.005, (Number(p.height) || 1) * sy * 0.5);
      if (radius < 0.08 || halfHeight < 0.04 || Math.sqrt(radius * radius + halfHeight * halfHeight) > MAX_BODY_RADIUS) return null;
      shape = { type: 'cylinder', radius, halfHeight, offset: new THREE.Vector3(), fixedQuaternion: false };
    } else if (type === 'DodecahedronGeometry' || type === 'OctahedronGeometry' || type === 'IcosahedronGeometry') {
      if (!geometry.boundingSphere) geometry.computeBoundingSphere();
      const radius = geometry.boundingSphere ? geometry.boundingSphere.radius * maxScale : 0;
      if (radius < 0.08 || radius > MAX_BODY_RADIUS) return null;
      shape = { type: 'sphere', radius, offset: new THREE.Vector3(), fixedQuaternion: false };
    } else if (type === 'TorusGeometry') {
      const radius = Math.max(0.01, (Number(p.radius) || 1) * maxScale);
      const tube = Math.max(0.005, (Number(p.tube) || 0.1) * maxScale);
      if (radius + tube > MAX_BODY_RADIUS) return null;
      shape = {
        type: 'torus', radius, tube,
        halfExtents: new THREE.Vector3(radius + tube, radius + tube, tube),
        offset: new THREE.Vector3(), fixedQuaternion: false
      };
    } else {
      // Unknown solid mesh: use its world bounds as a safe fallback. Planes
      // and other decorative geometry were filtered above.
      const info = objectBounds(object);
      if (!info) return null;
      const radius = info.size.length() * 0.5;
      if (radius < 0.08 || radius > MAX_BODY_RADIUS) return null;
      shape = {
        type: 'box',
        halfExtents: info.size.multiplyScalar(0.5),
        offset: info.center.sub(object.position),
        fixedQuaternion: true
      };
    }

    if (shape.type === 'box' && shape.halfExtents.length() > MAX_BODY_RADIUS) return null;
    return shape;
  }

  function createBody(object, options) {
    options = options || {};
    const mode = object && object.userData ? object.userData.physics : null;
    const opts = Object.assign({}, object && object.userData ? object.userData.physicsOptions || {} : {}, options);
    const shape = shapeFromObject(object, opts) || explicitShape(opts);
    if (!shape) return null;
    if (mode === 'dynamic') opts.dynamic = true;
    if (mode === 'kinematic') opts.kinematic = true;
    const position = opts.position ? vector(opts.position) : (object ? object.position.clone() : new THREE.Vector3());
    const quaternion = shape.fixedQuaternion ? new THREE.Quaternion() : (object ? object.quaternion.clone() : new THREE.Quaternion());
    const mass = Math.max(0, Number(opts.mass) || (opts.dynamic ? 1 : 0));
    const isStatic = opts.isStatic !== undefined ? !!opts.isStatic : !(opts.dynamic || opts.kinematic);
    const kinematic = !!opts.kinematic;
    const body = {
      id: nextBodyId++,
      object: object || null,
      type: opts.type || (object && object.userData && object.userData.physicsType) || 'solid',
      shape: shape.type,
      position,
      quaternion,
      offset: vector(shape.offset),
      halfExtents: shape.halfExtents ? vector(shape.halfExtents) : null,
      radius: shape.radius || 0,
      tube: shape.tube || 0,
      halfHeight: shape.halfHeight || 0,
      fixedQuaternion: !!shape.fixedQuaternion,
      velocity: vector(opts.velocity),
      angularVelocity: vector(opts.angularVelocity),
      mass,
      isStatic,
      kinematic,
      manualMotion: !!opts.manualMotion,
      syncObject: opts.syncObject !== false,
      gravityScale: opts.gravityScale === undefined ? 1 : Number(opts.gravityScale),
      lockY: opts.lockY === undefined || opts.lockY === null ? null : Number(opts.lockY),
      avoidStatics: !!opts.avoidStatics,
      avoidNormal: new THREE.Vector3(),
      linearDamping: opts.linearDamping === undefined ? 0.08 : Math.max(0, Number(opts.linearDamping)),
      angularDamping: opts.angularDamping === undefined ? 0.35 : Math.max(0, Number(opts.angularDamping)),
      restitution: opts.restitution === undefined ? 0.18 : clamp(Number(opts.restitution), 0, 1),
      friction: opts.friction === undefined ? 0.55 : clamp(Number(opts.friction), 0, 1),
      sensor: !!opts.sensor,
      groundEnabled: opts.groundEnabled !== false,
      enabled: opts.enabled !== false,
      invMass: 0,
      invInertia: 0,
      boundingRadius: 0
    };
    if (body.shape === 'sphere') body.boundingRadius = body.radius;
    else if (body.shape === 'cylinder') body.boundingRadius = Math.sqrt(body.radius * body.radius + body.halfHeight * body.halfHeight);
    else if (body.shape === 'torus') body.boundingRadius = body.radius + body.tube;
    else body.boundingRadius = body.halfExtents.length();
    if (!isStatic && !kinematic && mass > 0) {
      body.invMass = 1 / mass;
      body.invInertia = 1 / Math.max(0.001, mass * body.boundingRadius * body.boundingRadius);
    }
    body.lastPosition = body.position.clone();
    if (object) object.userData.physicsBody = body;
    return body;
  }

  function bodyCenter(body, target) {
    target = target || new THREE.Vector3();
    target.copy(body.position);
    if (body.offset && body.offset.lengthSq() > 0) {
      target.add(body.offset.clone().applyQuaternion(body.quaternion));
    }
    return target;
  }

  function bodyAABB(body, target) {
    target = target || new THREE.Box3();
    const center = bodyCenter(body);
    let x, y, z;
    if (body.shape === 'sphere') {
      x = y = z = body.radius;
    } else if (body.shape === 'torus') {
      const e = new THREE.Matrix4().makeRotationFromQuaternion(body.quaternion).elements;
      const extent = body.radius + body.tube;
      x = Math.abs(e[0]) * extent + Math.abs(e[4]) * extent + Math.abs(e[8]) * extent;
      y = Math.abs(e[1]) * extent + Math.abs(e[5]) * extent + Math.abs(e[9]) * extent;
      z = Math.abs(e[2]) * extent + Math.abs(e[6]) * extent + Math.abs(e[10]) * extent;
    } else if (body.shape === 'box') {
      const e = new THREE.Matrix4().makeRotationFromQuaternion(body.quaternion).elements;
      const h = body.halfExtents;
      x = Math.abs(e[0]) * h.x + Math.abs(e[4]) * h.y + Math.abs(e[8]) * h.z;
      y = Math.abs(e[1]) * h.x + Math.abs(e[5]) * h.y + Math.abs(e[9]) * h.z;
      z = Math.abs(e[2]) * h.x + Math.abs(e[6]) * h.y + Math.abs(e[10]) * h.z;
    } else {
      const axis = new THREE.Vector3(0, 1, 0).applyQuaternion(body.quaternion);
      const r = body.radius, h = body.halfHeight;
      x = Math.abs(axis.x) * h + r * Math.sqrt(Math.max(0, 1 - axis.x * axis.x));
      y = Math.abs(axis.y) * h + r * Math.sqrt(Math.max(0, 1 - axis.y * axis.y));
      z = Math.abs(axis.z) * h + r * Math.sqrt(Math.max(0, 1 - axis.z * axis.z));
    }
    return target.setFromCenterAndSize(center, new THREE.Vector3(x * 2, y * 2, z * 2));
  }

  function inverseQuaternion(body) {
    return body.quaternion.clone().inverse();
  }

  // Normal points from the other body towards the sphere. Penetration is the
  // distance needed to move the sphere completely out of the other body.
  function sphereBodyContact(center, radius, body) {
    const c = bodyCenter(body);
    const delta = center.clone().sub(c);
    if (body.shape === 'sphere') {
      const distance = delta.length();
      const penetration = radius + body.radius - distance;
      if (penetration <= 0) return null;
      const normal = distance > EPS ? delta.multiplyScalar(1 / distance) : new THREE.Vector3(0, 1, 0);
      return { normal, penetration };
    }

    const local = delta.applyQuaternion(inverseQuaternion(body));
    let normalLocal, penetration;
    if (body.shape === 'torus') {
      const radial = Math.sqrt(local.x * local.x + local.y * local.y);
      const q = radial - body.radius;
      const distance = Math.sqrt(q * q + local.z * local.z);
      penetration = body.tube + radius - distance;
      if (penetration <= 0) return null;
      if (distance > EPS) {
        const nx = radial > EPS ? q * local.x / radial : 0;
        const ny = radial > EPS ? q * local.y / radial : 0;
        normalLocal = new THREE.Vector3(nx, ny, local.z).normalize();
      } else {
        normalLocal = radial > EPS ? new THREE.Vector3(local.x / radial, local.y / radial, 0) : new THREE.Vector3(0, 0, 1);
      }
    } else if (body.shape === 'box') {
      const h = body.halfExtents;
      const closest = new THREE.Vector3(clamp(local.x, -h.x, h.x), clamp(local.y, -h.y, h.y), clamp(local.z, -h.z, h.z));
      const diff = local.clone().sub(closest);
      const distance = diff.length();
      if (distance > EPS) {
        if (distance >= radius) return null;
        normalLocal = diff.multiplyScalar(1 / distance);
        penetration = radius - distance;
      } else {
        const dx = h.x - Math.abs(local.x), dy = h.y - Math.abs(local.y), dz = h.z - Math.abs(local.z);
        const minimum = Math.min(dx, dy, dz);
        if (dx <= dy && dx <= dz) normalLocal = new THREE.Vector3(local.x < 0 ? -1 : 1, 0, 0);
        else if (dy <= dz) normalLocal = new THREE.Vector3(0, local.y < 0 ? -1 : 1, 0);
        else normalLocal = new THREE.Vector3(0, 0, local.z < 0 ? -1 : 1);
        penetration = radius + Math.max(0, minimum);
      }
    } else if (body.shape === 'cylinder') {
      const radial = Math.sqrt(local.x * local.x + local.z * local.z);
      const r = body.radius, h = body.halfHeight;
      const closestRadial = Math.min(radial, r);
      const closestY = clamp(local.y, -h, h);
      const closest = radial > EPS ? new THREE.Vector3(local.x / radial * closestRadial, closestY, local.z / radial * closestRadial) : new THREE.Vector3(0, closestY, 0);
      const diff = local.clone().sub(closest);
      const distance = diff.length();
      if (distance > EPS) {
        if (distance >= radius) return null;
        normalLocal = diff.multiplyScalar(1 / distance);
        penetration = radius - distance;
      } else {
        const side = Math.max(0, r - radial), cap = Math.max(0, h - Math.abs(local.y));
        if (side < cap) {
          normalLocal = radial > EPS ? new THREE.Vector3(local.x / radial, 0, local.z / radial) : new THREE.Vector3(1, 0, 0);
          penetration = radius + side;
        } else {
          normalLocal = new THREE.Vector3(0, local.y < 0 ? -1 : 1, 0);
          penetration = radius + cap;
        }
      }
    } else {
      const distance = delta.length();
      const penetration = radius + body.boundingRadius - distance;
      if (penetration <= 0) return null;
      normalLocal = distance > EPS ? delta.multiplyScalar(1 / distance) : new THREE.Vector3(0, 1, 0);
      return { normal: normalLocal, penetration };
    }
    if (penetration <= 0) return null;
    return { normal: normalLocal.applyQuaternion(body.quaternion).normalize(), penetration };
  }

  function aabbContact(a, b) {
    const aa = bodyAABB(a), bb = bodyAABB(b);
    const ox = Math.min(aa.max.x, bb.max.x) - Math.max(aa.min.x, bb.min.x);
    const oy = Math.min(aa.max.y, bb.max.y) - Math.max(aa.min.y, bb.min.y);
    const oz = Math.min(aa.max.z, bb.max.z) - Math.max(aa.min.z, bb.min.z);
    if (ox <= 0 || oy <= 0 || oz <= 0) return null;
    const ca = bodyCenter(a), cb = bodyCenter(b);
    let normal, penetration;
    if (ox <= oy && ox <= oz) {
      normal = new THREE.Vector3(ca.x < cb.x ? -1 : 1, 0, 0); penetration = ox;
    } else if (oy <= oz) {
      normal = new THREE.Vector3(0, ca.y < cb.y ? -1 : 1, 0); penetration = oy;
    } else {
      normal = new THREE.Vector3(0, 0, ca.z < cb.z ? -1 : 1); penetration = oz;
    }
    return { normal, penetration };
  }

  function bodyBodyContact(a, b) {
    if (a.shape === 'sphere') return sphereBodyContact(bodyCenter(a), a.radius, b);
    if (b.shape === 'sphere') {
      const contact = sphereBodyContact(bodyCenter(b), b.radius, a);
      if (contact) contact.normal.negate();
      return contact;
    }
    if (a.shape === 'box' || b.shape === 'box' || a.shape === 'cylinder' || b.shape === 'cylinder' || a.shape === 'torus' || b.shape === 'torus') {
      return aabbContact(a, b);
    }
    const delta = bodyCenter(a).sub(bodyCenter(b));
    const distance = delta.length();
    const penetration = a.boundingRadius + b.boundingRadius - distance;
    if (penetration <= 0) return null;
    return { normal: distance > EPS ? delta.multiplyScalar(1 / distance) : new THREE.Vector3(0, 1, 0), penetration };
  }

  function resolveContact(a, b, contact) {
    const invA = a.isStatic || a.kinematic ? 0 : a.invMass;
    const invB = b.isStatic || b.kinematic ? 0 : b.invMass;
    const invSum = invA + invB;
    if (invSum <= 0) return contact;
    const normal = contact.normal;
    if (a.avoidStatics && b.isStatic && !b.kinematic) a.avoidNormal.copy(normal);
    if (b.avoidStatics && a.isStatic && !a.kinematic) b.avoidNormal.copy(normal).negate();
    const correction = Math.max(0, contact.penetration - 0.0005) * 0.86 / invSum;
    a.position.addScaledVector(normal, correction * invA);
    b.position.addScaledVector(normal, -correction * invB);

    const relative = a.velocity.clone().sub(b.velocity);
    const normalSpeed = relative.dot(normal);
    let normalImpulse = 0;
    if (normalSpeed < 0) {
      const restitution = Math.min(a.restitution, b.restitution);
      normalImpulse = -(1 + restitution) * normalSpeed / invSum;
      const impulse = normal.clone().multiplyScalar(normalImpulse);
      a.velocity.addScaledVector(impulse, invA);
      b.velocity.addScaledVector(impulse, -invB);

      const tangent = relative.clone().addScaledVector(normal, -normalSpeed);
      const tangentLength = tangent.length();
      if (tangentLength > EPS) {
        const friction = Math.sqrt(a.friction * b.friction);
        const tangentImpulse = Math.min(tangentLength / invSum, Math.abs(normalImpulse) * friction);
        const frictionVector = tangent.multiplyScalar(-tangentImpulse / tangentLength);
        a.velocity.addScaledVector(frictionVector, invA);
        b.velocity.addScaledVector(frictionVector, -invB);
      }

      // A small angular impulse makes loose props tumble instead of sliding
      // like weightless boxes. The drone receives the same response.
      if (invA > 0) {
        const ca = bodyCenter(a), ra = ca.clone().addScaledVector(normal, -a.boundingRadius * 0.45).sub(ca);
        a.angularVelocity.add(ra.cross(normal.clone().multiplyScalar(normalImpulse)).multiplyScalar(a.invInertia));
      }
      if (invB > 0) {
        const cb = bodyCenter(b), rb = cb.clone().addScaledVector(normal, b.boundingRadius * 0.45).sub(cb);
        b.angularVelocity.add(rb.cross(normal.clone().multiplyScalar(-normalImpulse)).multiplyScalar(b.invInertia));
      }
      contact.impact = Math.max(contact.impact || 0, -normalSpeed);
    }
    if (a.angularVelocity.length() > 20) a.angularVelocity.setLength(20);
    if (b.angularVelocity.length() > 20) b.angularVelocity.setLength(20);
    return contact;
  }

  function integrateRotation(body, dt) {
    const speed = body.angularVelocity.length();
    if (speed < EPS) return;
    const axis = body.angularVelocity.clone().multiplyScalar(1 / speed);
    const rotation = new THREE.Quaternion().setFromAxisAngle(axis, speed * dt);
    body.quaternion.premultiply(rotation).normalize();
  }

  function sweepBody(start, end, radius, body) {
    const center = bodyCenter(body);
    const inverse = inverseQuaternion(body);
    const s = start.clone().sub(center).applyQuaternion(inverse);
    const e = end.clone().sub(center).applyQuaternion(inverse);
    const direction = e.clone().sub(s);
    const length = direction.length();
    if (length < EPS) return null;
    const localRadius = radius;

    if (body.shape === 'sphere') {
      const r = body.radius + localRadius;
      const c = s.lengthSq() - r * r;
      if (c <= 0) return null; // initial overlap is handled by penetration resolution
      const a = direction.lengthSq();
      const b = 2 * s.dot(direction);
      const discriminant = b * b - 4 * a * c;
      if (discriminant < 0) return null;
      const t = (-b - Math.sqrt(discriminant)) / (2 * a);
      if (t < 0 || t > 1) return null;
      const hit = s.clone().addScaledVector(direction, t);
      return {
        body, t,
        point: start.clone().lerp(end, t),
        normal: hit.normalize().applyQuaternion(body.quaternion).normalize()
      };
    }

    if (body.shape === 'torus') {
      const distanceAt = (point) => {
        const radial = Math.sqrt(point.x * point.x + point.y * point.y);
        const q = radial - body.radius;
        return Math.sqrt(q * q + point.z * point.z) - body.tube;
      };
      if (distanceAt(s) < localRadius) return null;
      const steps = clamp(Math.ceil(length / Math.max(0.05, Math.min(0.2, body.tube * 0.5))), 8, 256);
      let previousT = 0;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const point = s.clone().addScaledVector(direction, t);
        if (distanceAt(point) >= localRadius) { previousT = t; continue; }
        let lo = previousT, hi = t;
        for (let k = 0; k < 10; k++) {
          const mid = (lo + hi) * 0.5;
          const midPoint = s.clone().addScaledVector(direction, mid);
          if (distanceAt(midPoint) < localRadius) hi = mid; else lo = mid;
        }
        const hitT = (lo + hi) * 0.5;
        const hit = s.clone().addScaledVector(direction, hitT);
        const radial = Math.sqrt(hit.x * hit.x + hit.y * hit.y);
        const q = radial - body.radius;
        const normal = radial > EPS ? new THREE.Vector3(q * hit.x / radial, q * hit.y / radial, hit.z).normalize() : new THREE.Vector3(0, 0, 1);
        return {
          body, t: hitT,
          point: start.clone().lerp(end, hitT),
          normal: normal.applyQuaternion(body.quaternion).normalize()
        };
      }
      return null;
    }

    let half;
    if (body.shape === 'box') {
      half = body.halfExtents.clone().add(new THREE.Vector3(localRadius, localRadius, localRadius));
    } else if (body.shape === 'cylinder') {
      // Swept cylinder against a slightly expanded box is conservative and
      // avoids tunnelling through thin poles/walls at high drone speed.
      half = new THREE.Vector3(body.radius + localRadius, body.halfHeight + localRadius, body.radius + localRadius);
    } else {
      half = new THREE.Vector3(body.boundingRadius + localRadius, body.boundingRadius + localRadius, body.boundingRadius + localRadius);
    }
    const box = new THREE.Box3(half.clone().negate(), half.clone());
    if (box.containsPoint(s)) return null;
    const ray = new THREE.Ray(s, direction.clone().multiplyScalar(1 / length));
    const hit = ray.intersectBox(box, new THREE.Vector3());
    if (!hit) return null;
    const t = s.distanceTo(hit) / length;
    if (t < 0 || t > 1) return null;
    const dx = half.x - Math.abs(hit.x), dy = half.y - Math.abs(hit.y), dz = half.z - Math.abs(hit.z);
    let normal;
    if (dx <= dy && dx <= dz) normal = new THREE.Vector3(hit.x < 0 ? -1 : 1, 0, 0);
    else if (dy <= dz) normal = new THREE.Vector3(0, hit.y < 0 ? -1 : 1, 0);
    else normal = new THREE.Vector3(0, 0, hit.z < 0 ? -1 : 1);
    return {
      body, t,
      point: start.clone().lerp(end, t),
      normal: normal.applyQuaternion(body.quaternion).normalize()
    };
  }

  class World {
    constructor() {
      this.bodies = [];
      this.gravity = new THREE.Vector3(0, -9.81, 0);
      this.groundY = 0;
      this.cellSize = 16;
      this.grid = new Map();
      this.time = 0;
    }

    clear() {
      this.bodies.length = 0;
      this.grid.clear();
      this.time = 0;
    }

    addObject(object, options) {
      const body = createBody(object, options);
      if (body) this.bodies.push(body);
      return body;
    }

    removeObject(object) {
      const body = object && object.userData ? object.userData.physicsBody : null;
      if (!body) return;
      this.bodies = this.bodies.filter((item) => item !== body);
      if (object.userData) delete object.userData.physicsBody;
      this.rebuildGrid();
    }

    addFallbackObstacle(o) {
      const height = Math.max(0.1, Number(o.h) || 1);
      const baseY = o.type === 'island' ? Math.max(0, height - 15) : (Number(o.baseY) || 0);
      return this.addObject(null, {
        shape: 'cylinder',
        position: new THREE.Vector3(o.x, baseY + height * 0.5, o.z),
        radius: Math.max(0.08, Number(o.r) || 0.5),
        halfHeight: height * 0.5,
        isStatic: true,
        type: o.type || 'generic'
      });
    }

    rebuildGrid() {
      this.grid.clear();
      for (const body of this.bodies) {
        if (!body.enabled || !body.isStatic || body.kinematic) continue;
        const bounds = bodyAABB(body);
        const minX = Math.floor(bounds.min.x / this.cellSize), maxX = Math.floor(bounds.max.x / this.cellSize);
        const minZ = Math.floor(bounds.min.z / this.cellSize), maxZ = Math.floor(bounds.max.z / this.cellSize);
        for (let x = minX; x <= maxX; x++) for (let z = minZ; z <= maxZ; z++) {
          const key = x + ',' + z;
          let cell = this.grid.get(key);
          if (!cell) { cell = []; this.grid.set(key, cell); }
          cell.push(body);
        }
      }
    }

    queryNear(point, radius, includeDynamic) {
      const found = [], seen = new Set();
      const minX = Math.floor((point.x - radius) / this.cellSize), maxX = Math.floor((point.x + radius) / this.cellSize);
      const minZ = Math.floor((point.z - radius) / this.cellSize), maxZ = Math.floor((point.z + radius) / this.cellSize);
      for (let x = minX; x <= maxX; x++) for (let z = minZ; z <= maxZ; z++) {
        const cell = this.grid.get(x + ',' + z);
        if (!cell) continue;
        for (const body of cell) {
          if (seen.has(body) || !body.enabled) continue;
          seen.add(body); found.push(body);
        }
      }
      if (includeDynamic !== false) {
        for (const body of this.bodies) {
          if (seen.has(body) || !body.enabled || (body.isStatic && !body.kinematic)) continue;
          const center = bodyCenter(body);
          if (center.distanceTo(point) <= body.boundingRadius + radius + 1) {
            seen.add(body); found.push(body);
          }
        }
      }
      return found;
    }

    querySegment(start, end, radius, includeDynamic) {
      const found = [], seen = new Set();
      const minX = Math.floor((Math.min(start.x, end.x) - radius) / this.cellSize), maxX = Math.floor((Math.max(start.x, end.x) + radius) / this.cellSize);
      const minZ = Math.floor((Math.min(start.z, end.z) - radius) / this.cellSize), maxZ = Math.floor((Math.max(start.z, end.z) + radius) / this.cellSize);
      for (let x = minX; x <= maxX; x++) for (let z = minZ; z <= maxZ; z++) {
        const cell = this.grid.get(x + ',' + z);
        if (!cell) continue;
        for (const body of cell) {
          if (seen.has(body) || !body.enabled) continue;
          seen.add(body); found.push(body);
        }
      }
      if (includeDynamic !== false) {
        for (const body of this.bodies) {
          if (seen.has(body) || !body.enabled || (body.isStatic && !body.kinematic)) continue;
          seen.add(body); found.push(body);
        }
      }
      return found.filter((body) => {
        const center = bodyCenter(body);
        const segment = end.clone().sub(start);
        const lengthSq = segment.lengthSq();
        const t = lengthSq > EPS ? clamp(center.clone().sub(start).dot(segment) / lengthSq, 0, 1) : 0;
        const closest = start.clone().addScaledVector(segment, t);
        return center.distanceTo(closest) <= body.boundingRadius + radius + 0.5;
      });
    }

    sweepSphere(start, end, radius, includeDynamic, staticOnly) {
      let best = null;
      const candidates = this.querySegment(start, end, radius, includeDynamic);
      for (const body of candidates) {
        if (!body.enabled || body.sensor) continue;
        if (staticOnly && (!body.isStatic || body.kinematic)) continue;
        const hit = sweepBody(start, end, radius, body);
        if (hit && (!best || hit.t < best.t)) best = hit;
      }
      return best;
    }

    groundContact(body, dt) {
      if (body.isStatic || body.kinematic || body.groundEnabled === false) return 0;
      const bounds = bodyAABB(body);
      if (bounds.min.y >= this.groundY) return 0;
      body.position.y += this.groundY - bounds.min.y;
      const impact = Math.max(0, -body.velocity.y);
      if (body.velocity.y < 0) body.velocity.y = impact > 0.8 ? impact * body.restitution : 0;
      const friction = Math.exp(-Math.max(0, dt || 1 / 60) * 5);
      body.velocity.x *= friction; body.velocity.z *= friction;
      body.angularVelocity.multiplyScalar(0.92);
      return impact;
    }

    resolveBody(body, iterations, includeDynamic, dt) {
      let impact = 0;
      for (let iteration = 0; iteration < (iterations || 2); iteration++) {
        this.groundContact(body, dt);
        const center = bodyCenter(body);
        const nearby = this.queryNear(center, body.boundingRadius + 1, includeDynamic !== false);
        for (const other of nearby) {
          if (other === body || !other.enabled || other.sensor) continue;
          if (other.isStatic && body.isStatic) continue;
          const contact = bodyBodyContact(body, other);
          if (!contact) continue;
          resolveContact(body, other, contact);
          impact = Math.max(impact, contact.impact || 0);
        }
      }
      return impact;
    }

    resolveSphere(body, iterations, dt) {
      return { impact: this.resolveBody(body, iterations || 3, true, dt) };
    }

    _syncFromObjects() {
      for (const body of this.bodies) {
        if (!body.object || !body.syncObject) continue;
        const old = body.position.clone();
        body.position.copy(body.object.position);
        if (!body.fixedQuaternion) body.quaternion.copy(body.object.quaternion);
        if (body.manualMotion && old.distanceToSquared(body.position) > EPS) {
          body.velocity.copy(body.position).sub(old).multiplyScalar(1 / Math.max(1 / 240, this._lastDt || 1 / 60));
        }
      }
    }

    _step(dt) {
      for (const body of this.bodies) {
        if (!body.enabled || body.isStatic || body.manualMotion) continue;
        if (body.kinematic) {
          if (!body.manualMotion) {
            body.position.addScaledVector(body.velocity, dt);
            integrateRotation(body, dt);
          }
          continue;
        }
        body.velocity.addScaledVector(this.gravity, dt * body.gravityScale);
        body.velocity.multiplyScalar(Math.exp(-body.linearDamping * dt));
        body.angularVelocity.multiplyScalar(Math.exp(-body.angularDamping * dt));
        body.position.addScaledVector(body.velocity, dt);
        integrateRotation(body, dt);
      }

      for (let iteration = 0; iteration < 3; iteration++) {
        for (const body of this.bodies) {
          if (!body.enabled || body.isStatic || body.kinematic) continue;
          this.resolveBody(body, 1, false, dt);
        }
        for (let i = 0; i < this.bodies.length; i++) {
          const a = this.bodies[i];
          if (!a.enabled || a.isStatic) continue;
          for (let j = i + 1; j < this.bodies.length; j++) {
            const b = this.bodies[j];
            if (!b.enabled || b.isStatic || a.sensor || b.sensor) continue;
            if ((a.isStatic || a.kinematic ? 0 : a.invMass) + (b.isStatic || b.kinematic ? 0 : b.invMass) <= 0) continue;
            const contact = bodyBodyContact(a, b);
            if (contact) resolveContact(a, b, contact);
          }
        }
      }
      for (const body of this.bodies) {
        if (body.lockY !== null && body.lockY !== undefined) {
          body.position.y = body.lockY;
          body.velocity.y = 0;
        }
      }
    }

    syncObjects() {
      for (const body of this.bodies) {
        if (!body.object || body.isStatic || !body.syncObject) continue;
        body.object.position.copy(body.position);
        if (!body.fixedQuaternion) body.object.quaternion.copy(body.quaternion);
      }
    }

    step(dt) {
      if (!Number.isFinite(dt) || dt <= 0) return;
      dt = Math.min(dt, 0.05);
      this._lastDt = dt;
      this._syncFromObjects();
      const substeps = Math.max(1, Math.min(3, Math.ceil(dt * 30)));
      for (let i = 0; i < substeps; i++) this._step(dt / substeps);
      this.time += dt;
      this.syncObjects();
    }
  }

  global.SkyforgePhysics = {
    World,
    createBody,
    shapeFromObject,
    bodyCenter,
    bodyAABB,
    bodyBodyContact,
    sphereBodyContact,
    resolveContact,
    sweepBody
  };
})(window);
