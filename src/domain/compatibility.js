export const BUILD_CATEGORIES = [
  { id: "cpu", label: "CPU", required: true },
  { id: "motherboard", label: "Motherboard", required: true },
  { id: "ram", label: "RAM", required: true },
  { id: "gpu", label: "GPU", required: true },
  { id: "storage", label: "Storage", required: true },
  { id: "psu", label: "Power supply (PSU)", required: true }
];

const categoryAliases = {
  cpu: ["cpu", "processor", "central processor", "cpu central processing unit"],
  motherboard: ["motherboard", "mainboard", "system board"],
  ram: ["ram", "memory", "memory kit", "system memory", "random access memory", "ram memory"],
  gpu: ["gpu", "graphics card", "video card", "graphics processing unit", "graphics processing unit gpu"],
  storage: ["storage", "ssd", "hdd", "hard drive", "solid state drive", "ssd storage", "hdd storage"],
  psu: ["psu", "power supply", "power supply unit", "power supply unit psu"]
};

const normalizeKey = (value) => String(value).toLowerCase().replace(/[^a-z0-9]/g, "");

export function normalizeCategory(value) {
  const key = normalizeKey(value ?? "");

  for (const [category, aliases] of Object.entries(categoryAliases)) {
    if (aliases.some((alias) => normalizeKey(alias) === key)) {
      return category;
    }
  }

  return null;
}

export function getComponentSpec(component, aliases) {
  if (!component) {
    return undefined;
  }

  const wantedKeys = new Set(aliases.map(normalizeKey));
  const sources = [
    component,
    component.specs,
    component.specifications,
    component.details
  ];

  for (const source of sources) {
    if (!source || typeof source !== "object" || Array.isArray(source)) {
      continue;
    }

    for (const [key, value] of Object.entries(source)) {
      if (wantedKeys.has(normalizeKey(key)) && value !== undefined && value !== null && value !== "") {
        return value;
      }
    }
  }

  return undefined;
}

export function getComponentPrice(component) {
  const value = getComponentSpec(component, ["price", "unitPrice", "sellingPrice"]);
  if (value === undefined) {
    return null;
  }

  const numericValue = String(value).trim().replace(/,/g, "").replace(/[^\d.-]/g, "");
  if (!numericValue) {
    return null;
  }

  const price = Number(numericValue);
  return Number.isFinite(price) && price >= 0 ? price : null;
}

const getNumber = (component, aliases) => {
  const value = getComponentSpec(component, aliases);
  if (value === undefined) {
    return null;
  }

  const numericValue = String(value).trim().replace(/[^\d.]/g, "");
  if (!numericValue) {
    return null;
  }

  const number = Number(numericValue);
  return Number.isFinite(number) ? number : null;
};

const getValues = (value) => {
  if (Array.isArray(value)) {
    return value.flatMap(getValues);
  }

  return String(value ?? "")
    .split(/[,;/|]/)
    .map((part) => part.trim())
    .filter(Boolean);
};

const normalizeMemoryType = (value) => {
  const match = String(value ?? "").toUpperCase().match(/DDR\s*([3-6])/);
  return match ? `DDR${match[1]}` : normalizeKey(value);
};

const normalizeStorageInterface = (value) => {
  const normalized = normalizeKey(value);
  if (normalized.includes("nvme")) return "nvme";
  if (normalized.includes("sata")) return "sata";
  if (normalized === "m2" || normalized === "m2slot") return "m2";
  return normalized;
};

const addWarning = (issues, message) => {
  issues.push({ severity: "warning", message });
};

export function validateBuild(parts) {
  const issues = [];

  for (const category of BUILD_CATEGORIES) {
    if (category.required && !parts[category.id]) {
      issues.push({
        severity: "error",
        message: `Select a ${category.label}.`
      });
    }
  }

  const { cpu, motherboard, ram, gpu, storage, psu } = parts;

  if (cpu && motherboard) {
    const cpuSocket = getComponentSpec(cpu, ["socket", "cpuSocket", "socketType"]);
    const boardSocket = getComponentSpec(motherboard, ["socket", "cpuSocket", "socketType"]);

    if (cpuSocket === undefined || boardSocket === undefined) {
      addWarning(issues, "CPU socket compatibility could not be verified; add the socket to both catalog items.");
    } else if (normalizeKey(cpuSocket) !== normalizeKey(boardSocket)) {
      issues.push({
        severity: "error",
        message: `CPU socket ${cpuSocket} does not match motherboard socket ${boardSocket}.`
      });
    }
  }

  if (ram && motherboard) {
    const ramType = getComponentSpec(ram, ["memoryType", "ramType", "memoryGeneration", "memoryStandard"]);
    const boardMemoryType = getComponentSpec(motherboard, [
      "memoryType",
      "ramType",
      "supportedMemoryType",
      "supportedMemoryTypes"
    ]);

    if (ramType === undefined || boardMemoryType === undefined) {
      addWarning(issues, "RAM compatibility could not be verified; add memory type specifications to the RAM and motherboard.");
    } else {
      const boardTypes = getValues(boardMemoryType).map(normalizeMemoryType);
      if (!boardTypes.includes(normalizeMemoryType(ramType))) {
        issues.push({
          severity: "error",
          message: `RAM type ${ramType} is not supported by the motherboard (${getValues(boardMemoryType).join(", ")}).`
        });
      }
    }

    const ramCapacity = getNumber(ram, ["capacityGb", "memoryCapacityGb", "capacity"]);
    const boardMaxMemory = getNumber(motherboard, ["maxMemoryGb", "maximumMemoryGb", "maxRamGb"]);
    if (ramCapacity === null || boardMaxMemory === null) {
      addWarning(issues, "RAM capacity limits could not be verified; add the kit capacity and motherboard maximum memory.");
    } else if (ramCapacity > boardMaxMemory) {
      issues.push({
        severity: "error",
        message: `RAM capacity (${ramCapacity} GB) exceeds the motherboard limit (${boardMaxMemory} GB).`
      });
    }
  }

  if (gpu && motherboard) {
    const gpuInterface = getComponentSpec(gpu, ["pcieInterface", "busInterface", "interface"]);
    const boardSlots = getValues(
      getComponentSpec(motherboard, ["pcieSlots", "pcieSlot", "expansionSlots"])
    );

    if (gpuInterface === undefined || boardSlots.length === 0) {
      addWarning(issues, "GPU slot compatibility could not be verified; add PCIe interface and motherboard slot specifications.");
    } else {
      const gpuIsPcie = normalizeKey(gpuInterface).includes("pcie");
      const boardHasPcie = boardSlots.some((slot) => normalizeKey(slot).includes("pcie"));
      const boardHasPcieX16 = boardSlots.some((slot) => {
        const normalized = normalizeKey(slot);
        return normalized.includes("pcie") && (normalized.includes("x16") || normalized.includes("x8"));
      });

      if (gpuIsPcie && !boardHasPcie) {
        addWarning(issues, "The motherboard's PCIe slot format could not be recognized automatically.");
      } else if (gpuIsPcie && !boardHasPcieX16) {
        issues.push({
          severity: "error",
          message: `The motherboard does not list a suitable PCIe slot for this GPU (${gpuInterface}).`
        });
      } else if (!gpuIsPcie) {
        addWarning(issues, `GPU interface "${gpuInterface}" is not recognized for automatic slot validation.`);
      }
    }
  }

  if (storage && motherboard) {
    const driveInterface = getComponentSpec(storage, ["storageInterface", "connectionType", "interface"]);
    const boardInterfaces = getValues(
      getComponentSpec(motherboard, ["supportedStorageInterfaces", "storageInterfaces"])
    );

    if (driveInterface === undefined || boardInterfaces.length === 0) {
      addWarning(issues, "Storage compatibility could not be verified; add the drive interface and motherboard-supported interfaces.");
    } else {
      const driveType = normalizeStorageInterface(driveInterface);
      const isSupported = boardInterfaces.some((boardInterface) => {
        const supportedType = normalizeStorageInterface(boardInterface);
        return supportedType === driveType || (supportedType === "m2" && driveType === "nvme");
      });
      const m2SataNeedsDetail =
        driveType === "sata" &&
        boardInterfaces.some((boardInterface) => normalizeStorageInterface(boardInterface) === "m2");

      if (!isSupported && m2SataNeedsDetail) {
        addWarning(issues, "The motherboard lists M.2 storage support, but its SATA support for this drive is unclear.");
      } else if (!isSupported) {
        issues.push({
          severity: "error",
          message: `The motherboard does not list support for ${driveInterface} storage.`
        });
      }
    }
  }

  if (cpu && psu) {
    const psuCapacity = getNumber(psu, ["wattage", "powerCapacityWatts", "capacityWatts"]);
    const cpuPower = getNumber(cpu, ["tdpWatts", "tdp", "powerDrawWatts"]);
    const gpuPower = gpu ? getNumber(gpu, ["powerDrawWatts", "tdpWatts", "tdp"]) : 0;
    const gpuRecommendedPsu = gpu ? getNumber(gpu, ["recommendedPsuWatts", "minimumPsuWatts"]) : 0;

    if (psuCapacity === null) {
      addWarning(issues, "PSU capacity could not be verified; add the power supply wattage.");
    } else {
      const recommendations = [gpuRecommendedPsu].filter((value) => value !== null);
      if (cpuPower !== null && (!gpu || gpuPower !== null)) {
        recommendations.push(
          Math.ceil(((cpuPower + (gpuPower ?? 0) + 100) * 1.25) / 50) * 50
        );
      } else {
        addWarning(issues, "System power headroom could not be fully estimated; add CPU and GPU power specifications.");
      }

      const minimumCapacity = recommendations.length > 0 ? Math.max(...recommendations) : null;
      if (minimumCapacity !== null && psuCapacity < minimumCapacity) {
        addWarning(
          issues,
          `Power headroom may be insufficient: ${minimumCapacity} W is recommended, but the selected PSU is ${psuCapacity} W.`
        );
      }
    }
  }

  const errors = issues.filter((issue) => issue.severity === "error");
  const warnings = issues.filter((issue) => issue.severity === "warning");

  return {
    issues,
    errors,
    warnings,
    isCompatible: errors.length === 0,
    isVerified: issues.length === 0
  };
}
