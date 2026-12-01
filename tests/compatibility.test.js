import assert from "node:assert/strict";
import test from "node:test";
import {
  getComponentPrice,
  normalizeCategory,
  validateBuild
} from "../src/domain/compatibility.js";

const compatibleParts = {
  cpu: { socket: "AM5", tdpWatts: 65 },
  motherboard: {
    socket: "AM5",
    memoryType: "DDR5",
    pcieSlots: ["PCIe 4.0 x16"],
    supportedStorageInterfaces: ["NVMe", "SATA"],
    maxMemoryGb: 128
  },
  ram: { memoryType: "DDR5", capacityGb: 32 },
  gpu: {
    pcieInterface: "PCIe 4.0 x16",
    powerDrawWatts: 200,
    recommendedPsuWatts: 650
  },
  storage: { storageInterface: "NVMe", capacityGb: 1000 },
  psu: { wattage: 750 }
};

test("accepts a build whose provided specifications are compatible", () => {
  const result = validateBuild(compatibleParts);

  assert.equal(result.isCompatible, true);
  assert.equal(result.isVerified, true);
  assert.deepEqual(result.issues, []);
});

test("reports CPU socket and RAM generation mismatches", () => {
  const result = validateBuild({
    ...compatibleParts,
    cpu: { ...compatibleParts.cpu, socket: "AM4" },
    ram: { ...compatibleParts.ram, memoryType: "DDR4" }
  });

  assert.equal(result.errors.length, 2);
  assert.match(result.errors[0].message, /socket AM4 does not match/);
  assert.match(result.errors[1].message, /RAM type DDR4 is not supported/);
});

test("warns when compatibility specifications are missing", () => {
  const result = validateBuild({
    ...compatibleParts,
    motherboard: { socket: "AM5" }
  });

  assert.equal(result.isCompatible, true);
  assert.equal(result.isVerified, false);
  assert.ok(result.warnings.length > 0);
});

test("does not claim M.2 SATA compatibility without a specific board interface", () => {
  const result = validateBuild({
    ...compatibleParts,
    motherboard: {
      ...compatibleParts.motherboard,
      supportedStorageInterfaces: ["M.2"]
    },
    storage: { storageInterface: "SATA" }
  });

  assert.equal(result.errors.length, 0);
  assert.ok(result.warnings.some(({ message }) => message.includes("M.2 storage support")));
});

test("uses a GPU manufacturer PSU recommendation when GPU draw is unavailable", () => {
  const result = validateBuild({
    ...compatibleParts,
    gpu: { ...compatibleParts.gpu, powerDrawWatts: undefined },
    psu: { wattage: 500 }
  });

  assert.ok(result.warnings.some(({ message }) => message.includes("650 W is recommended")));
});

test("normalizes catalog categories and parses valid prices", () => {
  assert.equal(normalizeCategory("Power Supply Unit (PSU)"), "psu");
  assert.equal(getComponentPrice({ price: "KSh 1,250" }), 1250);
  assert.equal(getComponentPrice({ price: "not listed" }), null);
});
