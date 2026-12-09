const { z, ZodError } = require("zod");

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

/**
 * validate({ body, query, params }) -> parsed values land in req.valid.*
 * (Express 5 makes req.query read-only, so we never overwrite it.)
 * Zod rejects unexpected types, which also blocks NoSQL-injection payloads
 * such as {"email": {"$ne": null}}.
 */
const validate = (schemas) => (req, _res, next) => {
  req.valid = req.valid || {};
  for (const key of ["params", "query", "body"]) {
    if (schemas[key]) req.valid[key] = schemas[key].parse(req[key] ?? {});
  }
  next();
};

module.exports = { validate, objectId, z, ZodError };
