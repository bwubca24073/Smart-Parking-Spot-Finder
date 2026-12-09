const AuditLog = require("../models/AuditLog");

/** fire-and-forget security/audit trail; must never break the request */
function audit(req, action, { target, meta, actor, actorEmail } = {}) {
  AuditLog.create({
    action,
    target,
    meta,
    actor: actor ?? req?.user?.id,
    actorEmail: actorEmail ?? req?.user?.email,
    ip: req?.ip,
  }).catch((e) => console.error("audit failed:", e.message));
}

module.exports = { audit };
