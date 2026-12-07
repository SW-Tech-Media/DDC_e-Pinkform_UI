// สร้างเอกสาร API Specification (OpenAPI 3.0) ของ B-24 จาก Log การเรียก API + Scope + วิธียืนยันตัวตน (E18)
// ชั่วคราวจนกว่าจะมี API: backend เป็นเจ้าของเอกสารฉบับจริง (docs/api/openapi.yaml) — เมื่อมีแล้วให้ปุ่มดาวน์โหลดไฟล์จาก backend แทน
//   ไฟล์นี้รวม Endpoint ที่ไม่ซ้ำ (method + path) จาก Log แล้วแทนเลขที่ใน path ด้วยพารามิเตอร์ เช่น /requests/{requestNo}/status
import { apiMonitorText } from "@/content/api-monitor.js";

const t = apiMonitorText.spec;

// path จริงใน Log → path แบบมีพารามิเตอร์ (เลขที่ใบรับรองฯ มี "/" อยู่ในเลขจึงจับทั้งส่วนท้าย)
const templates = [
  [/^\/api\/v1\/certificates\/.+$/, "/api/v1/certificates/{certificateNo}"],
  [/^\/api\/v1\/receipts\/.+$/, "/api/v1/receipts/{receiptNo}"],
  [/^\/api\/v1\/requests\/[^/]+\/(.+)$/, "/api/v1/requests/{requestNo}/$1"],
];
export const toTemplatePath = (endpoint) => {
  for (const [re, to] of templates) if (re.test(endpoint)) return endpoint.replace(re, to);
  return endpoint;
};

// Scope ที่ Endpoint ต้องการ — ตามรายการ apiScopes ใน mocks/api-monitor.js
const scopeOf = (method, path) => {
  const resource = path.split("/")[3];
  if (resource === "requests") return method === "GET" ? "requests:read" : "requests:write";
  if (resource === "payments") return "payments:notify";
  if (resource === "outbreak-areas") return "outbreak:read";
  return `${resource}:read`;
};

// JSON Schema อย่างง่ายจากค่าใน Request body ของ Log
const schemaOf = (value) => {
  if (Array.isArray(value)) return { type: "array", items: value.length ? schemaOf(value[0]) : {} };
  if (value && typeof value === "object")
    return { type: "object", properties: Object.fromEntries(Object.entries(value).map(([k, v]) => [k, schemaOf(v)])) };
  if (typeof value === "number") return { type: Number.isInteger(value) ? "integer" : "number" };
  if (typeof value === "boolean") return { type: "boolean" };
  return { type: "string" };
};

const errorRef = { $ref: "#/components/schemas/Error" };
const successSchema = {
  type: "object",
  properties: {
    success: { type: "boolean" },
    data: { type: "object", properties: { reference: { type: "string" }, status: { type: "string" } } },
    timestamp: { type: "string", format: "date-time" },
  },
};

/**
 * @param {Array} logs apiLogs (method, endpoint, status, body?)
 * @param {string[]} scopes apiScopes
 * @returns {object} เอกสาร OpenAPI 3.0.3
 */
export function buildOpenApiSpec(logs, scopes) {
  const paths = {};
  logs.forEach((l) => {
    const path = toTemplatePath(l.endpoint);
    const method = l.method.toLowerCase();
    paths[path] ??= {};
    const parameters = [...path.matchAll(/\{(\w+)\}/g)].map(([, name]) => ({
      name,
      in: "path",
      required: true,
      description: t.params[name] ?? name,
      schema: { type: "string" },
    }));
    const op = (paths[path][method] ??= {
      summary: t.summaries[`${l.method} ${path}`] ?? `${l.method} ${path}`,
      security: [{ ApiKeyAuth: [] }, { OAuth2: [scopeOf(l.method, path)] }],
      ...(parameters.length && { parameters }),
      responses: {},
    });
    if (l.body && !op.requestBody) op.requestBody = { required: true, content: { "application/json": { schema: schemaOf(l.body) } } };
    // สถานะที่พบใน Log ของ Endpoint นี้ + 200 / 401 ที่ทุก Endpoint มี
    [l.status, 200, 401].forEach((code) => {
      op.responses[code] ??= {
        description: t.statuses[code] ?? String(code),
        content: { "application/json": { schema: code < 400 ? successSchema : errorRef } },
      };
    });
  });

  return {
    openapi: "3.0.3",
    info: { title: t.title, description: t.description, version: t.version },
    servers: [{ url: t.serverUrl }],
    paths,
    components: {
      securitySchemes: {
        ApiKeyAuth: { type: "apiKey", in: "header", name: "X-API-Key", description: t.apiKeyDescription },
        OAuth2: {
          type: "oauth2",
          description: t.oauthDescription,
          flows: {
            clientCredentials: {
              tokenUrl: apiMonitorText.keyDialog.tokenUrlValue,
              scopes: Object.fromEntries(scopes.map((s) => [s, s])),
            },
          },
        },
      },
      schemas: {
        Error: {
          type: "object",
          description: t.errorDescription,
          properties: {
            success: { type: "boolean" },
            error: { type: "object", properties: { code: { type: "string" }, message: { type: "string" } } },
            timestamp: { type: "string", format: "date-time" },
          },
        },
      },
    },
  };
}
