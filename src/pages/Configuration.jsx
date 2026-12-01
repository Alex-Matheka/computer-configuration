import { useEffect, useMemo, useState } from "react";
import { logoutUser } from "../firebase/auth";
import { getComponents } from "../firebase/componentService";
import {
  BUILD_CATEGORIES,
  getComponentPrice,
  getComponentSpec,
  normalizeCategory,
  validateBuild
} from "../domain/compatibility";

const emptySelection = Object.fromEntries(
  BUILD_CATEGORIES.map((category) => [category.id, ""])
);

const formatPrice = (amount) =>
  `KSh ${amount.toLocaleString("en-KE", { maximumFractionDigits: 2 })}`;

const componentName = (component) => component.name || component.model || "Unnamed component";

const getComponentDetails = (component, categoryId) => {
  const details = {
    cpu: [
      ["Socket", ["socket", "cpuSocket", "socketType"]],
      ["TDP", ["tdpWatts", "tdp"]]
    ],
    motherboard: [
      ["Socket", ["socket", "cpuSocket", "socketType"]],
      ["Memory", ["memoryType", "ramType", "supportedMemoryType"]]
    ],
    ram: [
      ["Type", ["memoryType", "ramType", "memoryGeneration"]],
      ["Capacity", ["capacityGb", "memoryCapacityGb", "capacity"]]
    ],
    gpu: [
      ["Interface", ["pcieInterface", "busInterface", "interface"]],
      ["Power", ["powerDrawWatts", "tdpWatts"]]
    ],
    storage: [
      ["Interface", ["storageInterface", "connectionType", "interface"]],
      ["Capacity", ["capacityGb", "storageCapacityGb", "capacity"]]
    ],
    psu: [
      ["Wattage", ["wattage", "powerCapacityWatts", "capacityWatts"]]
    ]
  }[categoryId];

  return details
    .map(([label, keys]) => {
      const value = getComponentSpec(component, keys);
      return value === undefined ? null : `${label}: ${value}${label === "TDP" || label === "Power" || label === "Wattage" ? " W" : ""}`;
    })
    .filter(Boolean)
    .join(" · ");
};

function Configuration({ user }) {
  const [components, setComponents] = useState([]);
  const [selectedIds, setSelectedIds] = useState(emptySelection);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [signOutError, setSignOutError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadComponents = async () => {
      try {
        const data = await getComponents();
        if (isMounted) {
          setComponents(data);
        }
      } catch (error) {
        console.error("Error loading components:", error);
        if (isMounted) {
          setLoadError("We couldn't load the component catalog. Please refresh and try again.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadComponents();
    return () => {
      isMounted = false;
    };
  }, []);

  const componentsByCategory = useMemo(() => {
    return components.reduce((grouped, component) => {
      const category = normalizeCategory(component.category || component.type);
      if (category) {
        grouped[category].push(component);
      }
      return grouped;
    }, Object.fromEntries(BUILD_CATEGORIES.map(({ id }) => [id, []])));
  }, [components]);

  const selectedParts = useMemo(() => {
    return Object.fromEntries(
      BUILD_CATEGORIES.map(({ id }) => {
        const selected = componentsByCategory[id].find(
          (component) => String(component.id) === selectedIds[id]
        );
        return [id, selected];
      })
    );
  }, [componentsByCategory, selectedIds]);

  const validation = useMemo(() => validateBuild(selectedParts), [selectedParts]);
  const selectedComponents = Object.values(selectedParts).filter(Boolean);
  const totalPrice = selectedComponents.reduce(
    (total, component) => total + (getComponentPrice(component) ?? 0),
    0
  );
  const missingPrices = selectedComponents.filter(
    (component) => getComponentPrice(component) === null
  ).length;
  const selectedCount = selectedComponents.length;
  const allComponentsSelected = selectedCount === BUILD_CATEGORIES.length;
  const isComplete = allComponentsSelected && missingPrices === 0;
  const compatibilityLabel = !allComponentsSelected
    ? "Build in progress"
    : missingPrices > 0
      ? "Price data missing"
    : validation.errors.length > 0
      ? "Compatibility issues found"
      : validation.warnings.length > 0
        ? "Review specifications"
        : "Compatible build";

  const handleSelectionChange = (categoryId, componentId) => {
    setSelectedIds((current) => ({ ...current, [categoryId]: componentId }));
  };

  const handleReset = () => {
    setSelectedIds(emptySelection);
  };

  const handleSignOut = async () => {
    setSignOutError("");
    try {
      await logoutUser();
    } catch (error) {
      console.error("Couldn't sign out:", error);
      setSignOutError("We couldn't sign you out. Please try again.");
    }
  };

  return (
    <main className="configuration-page">
      <header className="configuration-header">
        <a className="brand brand-dark" href="/" aria-label="Computer Configuration home">
          <span className="brand-mark" aria-hidden="true">C</span>
          <span>Computer Configuration</span>
        </a>
        <div className="account-controls">
          <span className="account-email">{user.displayName || user.email}</span>
          <button className="sign-out-button" onClick={handleSignOut} type="button">
            Sign out
          </button>
        </div>
      </header>

      <section className="configuration-content">
        <div className="builder-heading">
          <div>
            <span className="eyebrow">CONFIGURATION MODULE</span>
            <h1>Build your computer</h1>
            <p className="configuration-intro">
              Choose your components to check compatibility and calculate the build cost.
            </p>
          </div>
          <div className="selection-progress" aria-live="polite">
            <span>{selectedCount} of {BUILD_CATEGORIES.length}</span>
            <span>components selected</span>
          </div>
        </div>

        {signOutError && (
          <p className="form-message form-error" role="alert">{signOutError}</p>
        )}

        {isLoading ? (
          <div className="component-state" aria-live="polite">
            <span className="loading-spinner" aria-hidden="true" />
            <p>Loading component catalog...</p>
          </div>
        ) : loadError ? (
          <p className="form-message form-error" role="alert">{loadError}</p>
        ) : components.length === 0 ? (
          <div className="empty-catalog">
            <h2>No components in the catalog yet</h2>
            <p>Add component records to the Firestore <code>components</code> collection to start configuring a build.</p>
          </div>
        ) : (
          <div className="builder-layout">
            <section className="selector-grid" aria-label="Choose computer components">
              {BUILD_CATEGORIES.map((category, index) => {
                const categoryComponents = componentsByCategory[category.id];
                const selected = selectedParts[category.id];
                const labelId = `component-label-${category.id}`;

                return (
                  <article className={`selector-card${selected ? " is-selected" : ""}`} key={category.id}>
                    <div className="selector-card-heading">
                      <span className="selector-number">{String(index + 1).padStart(2, "0")}</span>
                      <div>
                        <h2>{category.label}</h2>
                        <p>{categoryComponents.length} available</p>
                      </div>
                    </div>

                    <label className="component-select-label" htmlFor={`component-${category.id}`} id={labelId}>
                      Select {category.label}
                    </label>
                    <select
                      aria-labelledby={labelId}
                      disabled={categoryComponents.length === 0}
                      id={`component-${category.id}`}
                      onChange={(event) => handleSelectionChange(category.id, event.target.value)}
                      value={selectedIds[category.id]}
                    >
                      <option value="">
                        {categoryComponents.length === 0
                          ? `No ${category.label} in catalog`
                          : `Choose ${category.label}`}
                      </option>
                      {categoryComponents.map((component) => {
                        const price = getComponentPrice(component);
                        return (
                          <option key={component.id} value={String(component.id)}>
                            {componentName(component)}{price === null ? "" : ` · ${formatPrice(price)}`}
                          </option>
                        );
                      })}
                    </select>

                    {selected ? (
                      <div className="selected-component">
                        <div>
                          <strong>{componentName(selected)}</strong>
                          <span>{selected.brand || "Brand not listed"}</span>
                        </div>
                        <p>{getComponentDetails(selected, category.id) || "Specifications not listed yet."}</p>
                        <b>
                          {getComponentPrice(selected) === null
                            ? "Price unavailable"
                            : formatPrice(getComponentPrice(selected))}
                        </b>
                      </div>
                    ) : (
                      <p className="selector-hint">
                        {categoryComponents.length === 0
                          ? "This category needs catalog items before it can be selected."
                          : "Choose a catalog item to add it to your build."}
                      </p>
                    )}
                  </article>
                );
              })}
            </section>

            <aside className="build-summary" aria-live="polite">
              <div className="summary-title">
                <div>
                  <span className="eyebrow">BUILD SUMMARY</span>
                  <h2>Your configuration</h2>
                </div>
                <button className="text-button" onClick={handleReset} type="button">
                  Clear all
                </button>
              </div>

              <div className={`compatibility-status${!allComponentsSelected ? " is-incomplete" : ""}${allComponentsSelected && validation.errors.length > 0 ? " has-errors" : ""}${allComponentsSelected && (validation.warnings.length > 0 || missingPrices > 0) && validation.errors.length === 0 ? " has-warnings" : ""}`}>
                <span className="status-indicator" aria-hidden="true" />
                <div>
                  <strong>{compatibilityLabel}</strong>
                  <span>
                    {!allComponentsSelected
                      ? "Select all six component types to finish your build."
                      : missingPrices > 0
                        ? "Add a valid price to every selected catalog item for a complete total."
                      : validation.errors.length > 0
                        ? "Resolve the listed mismatches before ordering."
                        : validation.warnings.length > 0
                          ? "Some specifications are missing, so compatibility is not fully verified."
                          : "All selected compatibility checks passed."}
                  </span>
                </div>
              </div>

              <div className="summary-parts">
                {BUILD_CATEGORIES.map((category) => (
                  <div className="summary-part" key={category.id}>
                    <span>{category.label}</span>
                    <strong>
                      {selectedParts[category.id]
                        ? componentName(selectedParts[category.id])
                        : "Not selected"}
                    </strong>
                  </div>
                ))}
              </div>

              <div className="summary-total">
                <span>Estimated total</span>
                <strong>{formatPrice(totalPrice)}</strong>
              </div>
              {missingPrices > 0 && (
                <p className="summary-note">
                  {missingPrices} selected {missingPrices === 1 ? "component has" : "components have"} no valid price and is excluded from the total.
                </p>
              )}
              {isComplete && validation.isVerified && (
                <p className="summary-complete">All six components are selected, priced, and validated.</p>
              )}

              <div className="validation-list">
                {validation.issues.length === 0 ? (
                  <p className="validation-empty">
                    Compatibility results will appear here as you select components.
                  </p>
                ) : (
                  <ul>
                    {validation.issues.map((issue, index) => (
                      <li className={`validation-issue ${issue.severity}`} key={`${issue.message}-${index}`}>
                        <span aria-hidden="true">{issue.severity === "error" ? "!" : "i"}</span>
                        {issue.message}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </aside>
          </div>
        )}
      </section>
    </main>
  );
}

export default Configuration;
