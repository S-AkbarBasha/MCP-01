import bcrypt from "bcryptjs";
import { randomUUID } from "crypto";
import { mutateStore, readStore } from "./jsonStore.js";

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function getValueByPath(record, dottedPath) {
  return dottedPath.split(".").reduce((value, key) => {
    if (value === null || value === undefined) {
      return undefined;
    }

    return value[key];
  }, record);
}

function matchesFilter(record, filter = {}) {
  return Object.entries(filter).every(([key, expected]) => {
    const actual = getValueByPath(record, key);

    if (isObject(expected)) {
      if (Object.prototype.hasOwnProperty.call(expected, "$ne")) {
        // Treat undefined and null as equivalent for $ne comparisons
        const actualNorm = actual === undefined ? null : actual;
        const expectedNorm = expected.$ne === undefined ? null : expected.$ne;
        return actualNorm !== expectedNorm;
      }

      if (Object.prototype.hasOwnProperty.call(expected, "$in")) {
        return expected.$in.some((item) => item === actual);
      }

      if (Object.prototype.hasOwnProperty.call(expected, "$gt")) {
        return actual !== undefined && actual !== null && actual > expected.$gt;
      }

      if (Object.prototype.hasOwnProperty.call(expected, "$gte")) {
        return actual !== undefined && actual !== null && actual >= expected.$gte;
      }

      if (Object.prototype.hasOwnProperty.call(expected, "$lt")) {
        return actual !== undefined && actual !== null && actual < expected.$lt;
      }

      if (Object.prototype.hasOwnProperty.call(expected, "$lte")) {
        return actual !== undefined && actual !== null && actual <= expected.$lte;
      }
    }

    return actual === expected;
  });
}

function normalizeSelectSpec(selectSpec) {
  if (!selectSpec) {
    return null;
  }

  if (typeof selectSpec === "string") {
    // Only return bare field names (no +/- prefix) as an explicit positive pick-list
    const bare = selectSpec
      .split(/\s+/)
      .map((field) => field.trim())
      .filter((field) => field && !field.startsWith("-") && !field.startsWith("+"));
    return bare.length > 0 ? bare : null;
  }

  if (isObject(selectSpec)) {
    return Object.entries(selectSpec)
      .filter(([, value]) => value === 1 || value === true)
      .map(([field]) => field);
  }

  return null;
}

function normalizeOmitSpec(selectSpec) {
  if (!selectSpec) {
    return [];
  }

  if (typeof selectSpec === "string") {
    return selectSpec
      .split(/\s+/)
      .map((field) => field.trim())
      .filter((field) => field.startsWith("-"))
      .map((field) => field.slice(1));
  }

  if (isObject(selectSpec)) {
    return Object.entries(selectSpec)
      .filter(([, value]) => value === 0 || value === false)
      .map(([field]) => field);
  }

  return [];
}

function normalizePlusSpec(selectSpec) {
  if (!selectSpec || typeof selectSpec !== "string") {
    return [];
  }

  return selectSpec
    .split(/\s+/)
    .map((field) => field.trim())
    .filter((field) => field.startsWith("+"))
    .map((field) => field.slice(1));
}

function pickFields(record, fields) {
  const output = {};

  if (Object.prototype.hasOwnProperty.call(record, "_id")) {
    output._id = record._id;
  }

  for (const field of fields) {
    if (field === "_id") {
      continue;
    }

    if (Object.prototype.hasOwnProperty.call(record, field)) {
      output[field] = clone(record[field]);
    }
  }

  return output;
}

function omitFieldsFromRecord(record, fields) {
  const output = clone(record);
  for (const field of fields) {
    delete output[field];
  }
  return output;
}

function applySelect(record, selectSpec, defaultSelectSpec) {
  const positiveFields = normalizeSelectSpec(selectSpec);
  const omitFields = normalizeOmitSpec(selectSpec);
  const plusFields = normalizePlusSpec(selectSpec);
  const defaultPositiveFields = normalizeSelectSpec(defaultSelectSpec);
  const defaultOmitFields = normalizeOmitSpec(defaultSelectSpec);

  let output = clone(record);

  if (defaultPositiveFields && defaultPositiveFields.length > 0) {
    output = pickFields(output, defaultPositiveFields);
  } else if (defaultOmitFields.length > 0) {
    output = omitFieldsFromRecord(output, defaultOmitFields);
  }

  if (positiveFields && positiveFields.length > 0) {
    output = pickFields(record, positiveFields);
  } else if (omitFields.length > 0) {
    output = omitFieldsFromRecord(output, omitFields);
  }

  for (const field of plusFields) {
    if (Object.prototype.hasOwnProperty.call(record, field)) {
      output[field] = clone(record[field]);
    }
  }

  return output;
}

function compareValues(left, right) {
  if (left === right) {
    return 0;
  }

  if (left === null || left === undefined) {
    return -1;
  }

  if (right === null || right === undefined) {
    return 1;
  }

  const leftDate = Date.parse(left);
  const rightDate = Date.parse(right);
  if (!Number.isNaN(leftDate) && !Number.isNaN(rightDate)) {
    return leftDate - rightDate;
  }

  if (typeof left === "number" && typeof right === "number") {
    return left - right;
  }

  return String(left).localeCompare(String(right));
}

function applySort(records, sortSpec) {
  if (!sortSpec) {
    return records;
  }

  const entries = Object.entries(sortSpec);
  return [...records].sort((left, right) => {
    for (const [field, direction] of entries) {
      const delta = compareValues(getValueByPath(left, field), getValueByPath(right, field));
      if (delta !== 0) {
        return direction < 0 ? -delta : delta;
      }
    }

    return 0;
  });
}

function attachMethods(repository, record) {
  const doc = record;

  Object.defineProperty(doc, "save", {
    enumerable: false,
    value: async function save() {
      return repository.saveDocument(doc);
    },
  });

  if (repository.collectionName === "users") {
    Object.defineProperty(doc, "comparePassword", {
      enumerable: false,
      value: async function comparePassword(password) {
        return bcrypt.compare(password, doc.password);
      },
    });
  }

  return doc;
}

class JsonQuery {
  constructor(repository, filter = {}, projection = null, single = false) {
    this.repository = repository;
    this.filter = filter;
    this.projection = projection;
    this.single = single;
    this.explicitSelect = null;
    this.populates = [];
    this.sortSpec = null;
    this.skipCount = 0;
    this.limitCount = null;
    this.leanMode = false;
  }

  select(selectSpec) {
    this.explicitSelect = selectSpec;
    return this;
  }

  populate(field, selectSpec) {
    this.populates.push({ field, selectSpec });
    return this;
  }

  sort(sortSpec) {
    this.sortSpec = sortSpec;
    return this;
  }

  skip(count) {
    this.skipCount = Number(count) || 0;
    return this;
  }

  limit(count) {
    this.limitCount = Number(count);
    return this;
  }

  lean() {
    this.leanMode = true;
    return this;
  }

  async exec() {
    const records = await this.repository.readRecords();
    let filtered = records.filter((record) => matchesFilter(record, this.filter));

    filtered = applySort(filtered, this.sortSpec);

    if (this.skipCount > 0) {
      filtered = filtered.slice(this.skipCount);
    }

    if (this.limitCount !== null && !Number.isNaN(this.limitCount)) {
      filtered = filtered.slice(0, this.limitCount);
    }

    const selectSpec = this.explicitSelect ?? this.projection ?? this.repository.defaultSelect;
    let output = filtered.map((record) => applySelect(record, selectSpec, this.repository.defaultSelect));

    for (const populate of this.populates) {
      output = await Promise.all(
        output.map(async (record) => this.repository.populateRecord(record, populate.field, populate.selectSpec))
      );
    }

    if (this.leanMode) {
      return this.single ? output[0] || null : output;
    }

    const hydrated = output.map((record) => attachMethods(this.repository, record));
    return this.single ? hydrated[0] || null : hydrated;
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }
}

export function createJsonRepository({
  collectionName,
  defaultSelect = null,
  defaults = null,
  beforeSave = null,
  populateResolvers = {},
  aggregate = null,
}) {
  const repository = {
    collectionName,
    defaultSelect,

    async readRecords() {
      const store = await readStore();
      return store[collectionName].map((record) => clone(record));
    },

    async saveDocument(document) {
      return mutateStore(async (store) => {
        const collection = store[collectionName];
        const now = new Date().toISOString();
        const record = clone(document);

        if (!record._id) {
          record._id = randomUUID();
        }

        if (defaults) {
          Object.assign(record, defaults(record));
        }

        if (beforeSave) {
          Object.assign(record, await beforeSave(record));
        }

        const existingIndex = collection.findIndex((item) => item._id === record._id);
        if (existingIndex === -1) {
          record.createdAt = record.createdAt || now;
          record.updatedAt = record.updatedAt || now;
          collection.push(clone(record));
        } else {
          const existing = collection[existingIndex];
          record.createdAt = existing.createdAt || record.createdAt || now;
          record.updatedAt = now;
          collection[existingIndex] = {
            ...existing,
            ...clone(record),
          };
        }

        Object.assign(document, clone(record));
        return attachMethods(repository, clone(record));
      });
    },

    async create(data) {
      const document = { ...clone(data) };
      if (!document._id) {
        document._id = randomUUID();
      }

      if (defaults) {
        Object.assign(document, defaults(document));
      }

      if (beforeSave) {
        Object.assign(document, await beforeSave(document));
      }

      const now = new Date().toISOString();
      document.createdAt = document.createdAt || now;
      document.updatedAt = document.updatedAt || now;

      return mutateStore(async (store) => {
        store[collectionName].push(clone(document));
        return attachMethods(repository, clone(document));
      });
    },

    find(filter = {}, projection = null) {
      return new JsonQuery(repository, filter, projection, false);
    },

    findOne(filter = {}, projection = null) {
      return new JsonQuery(repository, filter, projection, true);
    },

    findById(id, projection = null) {
      return new JsonQuery(repository, { _id: id }, projection, true);
    },

    async countDocuments(filter = {}) {
      const records = await this.readRecords();
      return records.filter((record) => matchesFilter(record, filter)).length;
    },

    async populateRecord(record, field, selectSpec) {
      const resolver = populateResolvers[field];
      if (!resolver) {
        return record;
      }

      const populated = await resolver(record[field], selectSpec, record);
      return {
        ...record,
        [field]: populated,
      };
    },

    async aggregate() {
      if (!aggregate) {
        return [];
      }

      return aggregate();
    },
  };

  return repository;
}
